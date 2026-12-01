/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @electric-sql/pglite, node:fs, ./e2e/fixtures, ../src/lib/employees/encryption.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: personId, departmentId, testKeys, ring, domainDatabase, asUser의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { cases, idFor } from './e2e/fixtures';
import { encryptValue, parseKeyring } from '../src/lib/employees/encryption';
export const personId = '10000000-0000-4000-8000-000000000001';
export const departmentId = '20000000-0000-4000-8000-000000000001';
export const testKeys = JSON.stringify({ test: Buffer.alloc(32, 7).toString('base64') });
export const ring = parseKeyring(testKeys, 'test');
/** domainDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function domainDatabase() {
 const db = new PGlite();
 await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
 for (const path of ['202609300001_foundation.sql','202609300002_employees.sql']) await db.exec(readFileSync('supabase/migrations/'+path,'utf8'));
 for (const [name, data] of Object.entries(cases)) {
  await db.query('insert into auth.users values ($1)',[idFor(name)]);
  if (name !== 'unprovisioned') await db.query("insert into app_memberships(user_id,display_name,status,roles,capabilities) values($1,'테스트 사용자',$2,$3,$4)",[idFor(name),data.status || 'ACTIVE',data.roles,data.capabilities || []]);
 }
 await db.query("insert into organization(id,name) values($1,'개발팀')",[departmentId]);
 await db.query("insert into employee(id,name,company_email,title,hire_date,department_id,phone,work_location) values($1,'김테스트','kim@example.test','개발자','2025-01-02',$2,'010-0000-0000','서울')",[personId,departmentId]);
 await db.exec(readFileSync('supabase/migrations/202609300003_employee_roles.sql','utf8'));
 await db.query('insert into employee_birth_detail values($1,$2)',[personId,encryptValue('1990-01-02',`${personId}:birth`,ring)]);
 await db.query('insert into employee_private_hr(employee_id,encrypted_payload) values($1,$2)',[personId,encryptValue(JSON.stringify({resident_registration_number:'900102-1234567',address:'테스트 전용 주소',bank_name:'테스트은행',bank_account:'000-test-123',salary:'50000000',emergency_contact:'테스트 연락처'}),`${personId}:private`,ring)]);
 return db;
}
/** asUser: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function asUser<T>(db: PGlite,name: string, fn: (tx: Transaction)=>Promise<T>) {
 return db.transaction(async tx=>{await tx.exec('set local role authenticated'); await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[idFor(name)]); return fn(tx);});
}
