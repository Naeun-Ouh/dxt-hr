/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {readFileSync} from 'node:fs';
import {monthlyExpenseDatabase} from './expense-monthly-fixture';
import {personId} from './domain-fixture';
export const legacyMigration='supabase/migrations/20261129121938_legacy_expense_archive.sql';
export const legacyBatch='11111111-1111-4111-8111-111111114601';
export const legacyRecord={employee_id:personId,month:'2026-02-01',amount:'1234',original_amount:'1234',usage_date:null,date_precision:'MONTH',original_date:'2026.02',expense_type:'OTHER',merchant:'TEST 과거 경비',description:'TEST 업무 비용',account_category:'기타',original_account:'기타',project_id:null,notes:'TEST 익명',source_key:'a'.repeat(64),source_file:'TEST-source.xlsx',source_sheet:'경비 Raw',source_row:2,reasons:['EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED'],vehicles:[]};
/** legacyExpenseDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function legacyExpenseDatabase(){const db=await monthlyExpenseDatabase();await db.exec(readFileSync(legacyMigration,'utf8'));await db.exec(readFileSync('supabase/migrations/20261130013859_legacy_expense_batches.sql','utf8')); return db;}
