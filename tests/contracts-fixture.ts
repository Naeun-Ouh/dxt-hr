/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 근로계약·본인 서명·회사 직인.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs, node:crypto, ./leave-fixture, ./domain-fixture, ./project-fixture, ../src/lib/employees/encryption.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: contractId, contractBody, contractHash, contractItem, contractsDatabase의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { leaveDatabase } from './leave-fixture';
import { asUser,personId,ring } from './domain-fixture';
import { colleagueId } from './project-fixture';
import { encryptValue } from '../src/lib/employees/encryption';
export const contractId='c0000000-0000-4000-8000-000000000001',otherContractId='c0000000-0000-4000-8000-000000000002';
export const contractBody='근로계약서\n제1조 업무 및 근무장소\n개발 업무를 수행합니다.\n제2조 보수\n연봉 50,000,000원 (테스트 데이터)\n당사자는 위 내용을 확인하고 동의합니다.';
export const contractHash=createHash('sha256').update(contractBody).digest('hex');
/** contractItem: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function contractItem(id:string,employee_id=personId,version=1){return {id,employee_id,body:encryptValue(contractBody,`contract:${id}:${version}`,ring),hash:contractHash};}
/** contractsDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function contractsDatabase(options:{legacyEvidence?:boolean}={}){const db=await leaveDatabase();
 await db.exec("create table auth.identities(user_id uuid references auth.users(id),provider text); insert into auth.identities select id,'google' from auth.users;");
 await db.exec("create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz); insert into auth.sessions select id,id,null from auth.users;");
 await db.exec(`create function auth.jwt() returns jsonb language sql as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{"amr":[{"method":"oauth"}],"app_metadata":{"provider":"google"}}'::jsonb || jsonb_build_object('session_id',auth.uid()))$$;`);
 await db.exec(readFileSync('supabase/migrations/20261118114126_employment_contracts.sql','utf8'));
 if(!options.legacyEvidence){await db.exec(readFileSync('supabase/migrations/20261119104141_contract_signature_evidence.sql','utf8'));await db.exec(readFileSync('supabase/migrations/20261120030704_company_seals.sql','utf8'));}
 await db.exec(readFileSync('supabase/migrations/20261126030449_contract_due_dates_after_routes.sql','utf8'));
 await db.exec('grant insert on storage.objects to service_role');
 await asUser(db,'designated',tx=>tx.query('select create_employment_contracts($1,null)',[JSON.stringify([contractItem(contractId),contractItem(otherContractId,colleagueId)])]));
 for(const id of [contractId,otherContractId])for(const action of ['READY_TO_SEND','SENT'])await asUser(db,'designated',tx=>tx.query('select transition_employment_contract($1,1,$2)',[id,action]));
 return db;
}
