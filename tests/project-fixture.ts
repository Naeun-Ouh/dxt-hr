/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs, ./domain-fixture, ./e2e/fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: projectId, secondProjectId, assignmentId, otherAssignmentId, colleagueId, outsideId, leaderId, careerId의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { readFileSync } from 'node:fs';
import { domainDatabase, departmentId, personId } from './domain-fixture';
import { idFor } from './e2e/fixtures';
export const projectId='30000000-0000-4000-8000-000000000001';
export const secondProjectId='30000000-0000-4000-8000-000000000002';
export const assignmentId='40000000-0000-4000-8000-000000000001';
export const otherAssignmentId='40000000-0000-4000-8000-000000000002';
export const colleagueId='10000000-0000-4000-8000-000000000002';
export const outsideId='10000000-0000-4000-8000-000000000003';
export const leaderId='10000000-0000-4000-8000-000000000004';
export const careerId='50000000-0000-4000-8000-000000000001';
export const projectValues={customer_name:'SK hynix',name:'LIMS 고도화',start_date:'2026-01-01',current_end_date:'2026-12-31',pm_employee_id:personId,work_location:'이천 / 원격',status:'ACTIVE'};
export const assignmentValues={project_id:projectId,employee_id:personId,start_date:'2026-01-01',end_date:'2026-06-30',role:'Business Analyst',status:'ACTIVE'};
export const careerValues={assignment_id:assignmentId,job_function:'IT Consultant',role:'Business Analyst',responsibilities:'실험 데이터 구조 설계와 사용자 요구사항 분석',skills:['LIMS','Data Governance']};
/** projectDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function projectDatabase() {
 const db=await domainDatabase();
 await db.exec(readFileSync('supabase/migrations/202609300004_projects.sql','utf8'));
 await db.exec(readFileSync('supabase/migrations/202609300005_team_career_read.sql','utf8'));
 await db.query('update employee set auth_user_id=$1 where id=$2',[idFor('employee'),personId]);
 await db.transaction(async tx=>{
  for(const [id,name,auth,dept] of [[colleagueId,'이동료','expense',departmentId],[outsideId,'박외부팀','it',null],[leaderId,'최팀장','leader',departmentId]]) {
   await tx.query("insert into employee(id,name,company_email,title,hire_date,auth_user_id,department_id) values($1,$2,$3,'컨설턴트','2025-01-01',$4,$5)",[id,name,`${auth}@example.test`,idFor(auth!),dept]);
   await tx.query("insert into employee_role(employee_id,role) values($1,'EMPLOYEE')",[id]);
  }
 });
 await db.query("insert into project(id,customer_name,name,start_date,current_end_date,pm_employee_id,work_location,status) values($1,$2,$3,$4,$5,$6,$7,$8)",[projectId,...Object.values(projectValues)]);
 await db.query("insert into project(id,customer_name,name,start_date,current_end_date,pm_employee_id,work_location,status) values($1,'다른 고객사','데이터 플랫폼','2026-04-01','2026-12-31',$2,'서울','ACTIVE')",[secondProjectId,personId]);
 await db.query("insert into project_assignment(id,project_id,employee_id,start_date,end_date,role,status) values($1,$2,$3,'2026-01-01','2026-06-30','Business Analyst','COMPLETED'),($4,$2,$5,'2026-02-01','2026-12-31','팀 동료 역할','ACTIVE'),('40000000-0000-4000-8000-000000000003',$6,$7,'2026-04-01','2026-12-31','외부팀 비공개 역할','ACTIVE'),('40000000-0000-4000-8000-000000000004',$6,$3,'2026-04-01','2026-12-31','Data Engineer','ACTIVE')",[assignmentId,projectId,personId,otherAssignmentId,colleagueId,secondProjectId,outsideId]);
 await db.query('insert into career(id,employee_id,assignment_id,job_function,role,responsibilities,skills) values($1,$2,$3,$4,$5,$6,$7)',[careerId,personId,...Object.values(careerValues)]);
 await db.query("insert into career(id,employee_id,assignment_id,job_function,role,responsibilities,skills) values('50000000-0000-4000-8000-000000000002',$1,$2,'컨설턴트','팀 동료 역할','동료 전용 경력 내용',array['SQL']),('50000000-0000-4000-8000-000000000003',$3,'40000000-0000-4000-8000-000000000003','엔지니어','외부팀 역할','외부팀 비공개 경력 내용',array['Python'])",[colleagueId,otherAssignmentId,outsideId]);
 return db;
}
