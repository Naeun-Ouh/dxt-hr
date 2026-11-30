import {readFileSync} from 'node:fs';
import {monthlyExpenseDatabase} from './expense-monthly-fixture';
import {personId} from './domain-fixture';
export const legacyMigration='supabase/migrations/20261129121938_legacy_expense_archive.sql';
export const legacyBatch='11111111-1111-4111-8111-111111114601';
export const legacyRecord={employee_id:personId,month:'2026-02-01',amount:'1234',original_amount:'1234',usage_date:null,date_precision:'MONTH',original_date:'2026.02',expense_type:'OTHER',merchant:'TEST 과거 경비',description:'TEST 업무 비용',account_category:'기타',original_account:'기타',project_id:null,notes:'TEST 익명',source_key:'a'.repeat(64),source_file:'TEST-source.xlsx',source_sheet:'경비 Raw',source_row:2,reasons:['EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED'],vehicles:[]};
export async function legacyExpenseDatabase(){const db=await monthlyExpenseDatabase();await db.exec(readFileSync(legacyMigration,'utf8'));await db.exec(readFileSync('supabase/migrations/20261130013859_legacy_expense_batches.sql','utf8')); return db;}
