/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @electric-sql/pglite, ../domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: approvalId, seedPerformance의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {PGlite} from '@electric-sql/pglite';
import {asUser,personId} from '../domain-fixture';
/** approvalId: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const approvalId=(i:number)=>`bf000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`;
/** seedPerformance: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function seedPerformance(db:PGlite){
 if(process.env.DXT_PERF_HARNESS!=='1')return;
 // Fixed synthetic date makes October editable consistently on later benchmark runs.
 await db.exec("create or replace function public.expense_today() returns date language sql stable as $$select date '2026-11-26'$$");
 const id=(prefix:string,n:number)=>`${prefix}-0000-4000-8000-${String(n).padStart(12,'0')}`;
 for(let i=0;i<50;i++){
  const employee=i===0?personId:id('1f000000',i);
  if(i)await db.transaction(async tx=>{await tx.query("insert into employee(id,name,company_email,hire_date,department_id,title,employment_status,work_location) values($1,$2,$3,'2025-01-02','20000000-0000-4000-8000-000000000001','연구원','ACTIVE','서울')",[employee,`성능검증 ${String(i).padStart(2,'0')}`,`performance-${i}@example.test`]);await tx.query("insert into employee_role(employee_id,role) values($1,'EMPLOYEE')",[employee]);});
  for(const month of ['2026-01-01','2026-02-01','2026-03-01','2026-10-01']){
   const c=await db.query<{id:string}>("insert into expense_claim(id,employee_id,usage_month) values($1,$2,$3) on conflict(employee_id,usage_month) do update set employee_id=excluded.employee_id returning id",[id('6f000000',i*10+Number(month.slice(5,7))),employee,month]);
   await db.query("insert into expense_item(id,claim_id,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method) values(gen_random_uuid(),$1,$2,'OVERTIME','성능 합성 사용처','합성 식비','복리후생비',12000,'개인카드','PERSONAL_CARD')",[c.rows[0].id,month]);
  }
 }
 const version=await db.query<{version:number}>('select version from holiday_year where year=2026');
 const dates=['02','03','04','05','06','09','10','11','12','13','16'];
 for(let i=0;i<dates.length;i++)await asUser(db,'employee',tx=>tx.query("select submit_leave_benefit_v2($1,$2,$2,'AM_HALF','성능 합성 승인','',$3::integer,'ANNUAL','',null)",[approvalId(i),`2026-11-${dates[i]}`,version.rows[0].version]));
}
