/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 %PDF-1.4 own, %PDF-1.4 other.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PAYROLL_COLUMNS} from '../../src/lib/payroll/types';
import {CAREER_FIELDS,PROFILE_FIELDS} from '../../src/lib/career/types';
import {CONTRACT_COLUMNS as PROJECT_CONTRACT_COLUMNS,MONTH_COLUMNS as PROJECT_MONTH_COLUMNS,DOCUMENT_COLUMNS as PROJECT_DOCUMENT_COLUMNS} from '../../src/lib/projects/commercial';
import {controlMetrics,measureRequest,measureTransaction} from '../performance/metrics';
import {seedPerformance} from '../performance/seed';
import {confirmSyntheticLeaveValidity} from '../leave-validity-fixture';
import {CASE_COLUMNS as CARRYOVER_COLUMNS,EVIDENCE_COLUMNS as CARRYOVER_EVIDENCE,REVIEW_COLUMNS as CARRYOVER_REVIEW} from '../../src/lib/carryover/types';
import {CERTIFICATE_COLUMNS} from '../../src/lib/certificates/types';
import {DOCUMENT_COLUMNS as HR_DOCUMENT_COLUMNS} from '../../src/lib/hr-documents/types';
import { readFileSync } from 'node:fs';
import {assetTransferDatabase} from '../asset-transfer-fixture';
import {SEAL_COLUMNS,CONTRACT_COLUMNS,VERSION_COLUMNS as CONTRACT_VERSION_COLUMNS,SIGNATURE_COLUMNS,EVENT_COLUMNS as CONTRACT_EVENT_COLUMNS,TEMPLATE_COLUMNS as CONTRACT_TEMPLATE_COLUMNS} from '../../src/lib/contracts/types';
import {REQUEST_COLUMNS as LEAVE_REQUEST_COLUMNS,LEDGER_COLUMNS as LEAVE_LEDGER_COLUMNS,HISTORY_COLUMNS as LEAVE_HISTORY_COLUMNS} from '../../src/lib/leave/types';
import type { Transaction } from '@electric-sql/pglite';
import { asService,offboardingId,documentId,letter } from '../operations-fixture';
import { OPERATION_COLUMNS,TASK_COLUMNS,HISTORY_COLUMNS,ANNOUNCEMENT_COLUMNS,REGISTRATION_COLUMNS,POST_COLUMNS,TEMPLATE_COLUMNS,DOCUMENT_COLUMNS } from '../../src/lib/operations/types';
import { ASSET_COLUMNS,TRANSFER_COLUMNS,VAULT_COLUMNS,ASSIGNMENT_COLUMNS as ASSET_ASSIGNMENT_COLUMNS,EVENT_COLUMNS } from '../../src/lib/assets/types';
// Test-only external Auth/PostgREST double. There is no auth bypass in application code.
import { createServer } from "node:http";
import { cases, tokenFor, idFor } from "./fixtures";
import { asUser } from '../domain-fixture';
import { claimId, otherClaimId, receiptId, otherReceiptId } from '../expense-fixture';
import { CARD_COLUMNS, CLAIM_COLUMNS, ITEM_COLUMNS, ATTACHMENT_COLUMNS, VEHICLE_COLUMNS } from '../../src/lib/expenses/types';
import { PROJECT_COLUMNS, ASSIGNMENT_COLUMNS, EXTENSION_COLUMNS } from '../../src/lib/projects/types';
/** main: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function main() {
const db = await assetTransferDatabase();
await db.exec(readFileSync('supabase/migrations/20261120124228_expense_grid_workspace.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261120135814_restore_expense_payment_edit_window.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261123141334_expense_monthly_attachments.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261124125833_expense_payment_cards.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261126024427_expense_route_presets.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261124134708_employee_hr_documents.sql','utf8'));await db.exec(readFileSync('supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261124220945_employment_certificates.sql','utf8'));


await db.exec(readFileSync('supabase/migrations/20261124221310_leave_holiday_calendar.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261125132957_leave_sources_and_birthday.sql','utf8'));

await db.exec(readFileSync('supabase/migrations/20261125133312_carryover_review.sql','utf8'));


await db.exec(readFileSync('supabase/migrations/20261125133519_weekend_work_evidence.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261125235641_leave_validity_review.sql','utf8'));
await confirmSyntheticLeaveValidity(db);
await db.exec(readFileSync('supabase/migrations/20261126045159_leave_benefit_review_apply.sql','utf8'));

// Synthetic elapsed-payment fixture exercises read-only attachment controls through HTTP.
await db.exec(`insert into public.expense_claim(id,employee_id,usage_month,status,payment_date)
 values('61000000-0000-4000-8000-000000000026','10000000-0000-4000-8000-000000000001',date_trunc('month',public.expense_today()-interval '4 months'),'SUBMITTED',public.expense_today()-1);
 insert into public.expense_attachment(id,claim_id,storage_path,filename,mime_type,byte_size,ready)
 values('81000000-0000-4000-8000-000000000026','61000000-0000-4000-8000-000000000026','61000000-0000-4000-8000-000000000026/81000000-0000-4000-8000-000000000026','elapsed.pdf','application/pdf',20,true);`);
await seedPerformance(db);
await db.exec(readFileSync('supabase/migrations/20261129121938_legacy_expense_archive.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130013859_legacy_expense_batches.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130023630_project_career_access.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130023712_independent_career_profiles.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130023814_project_commercial_workspace.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130024251_carryover_private_project_projection.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261130031901_project_document_verified_finalize.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/202612010001_master_review_crud.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261201131129_payroll_records.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261201131138_retirement_certificates.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261202031854_expense_set_project_money.sql','utf8'));
await db.exec(readFileSync('supabase/migrations/20261202100419_owner_policy_completion.sql','utf8'));
await db.exec(`begin;insert into employee(id,name,company_email,title,hire_date,employment_status) values('10000000-0000-4000-8000-000000000067','TEST 퇴사 직원','retired67@example.test','TEST','2025-01-01','INACTIVE');
 insert into operation_case(id,kind,employee_id,resignation_date) values('67000000-0000-4000-8000-000000000067','offboarding','10000000-0000-4000-8000-000000000067','2026-01-31');insert into employee_role(employee_id,role) values('10000000-0000-4000-8000-000000000067','EMPLOYEE');commit;`);

await db.query("update app_memberships set capabilities=array['PAYROLL_READ','PAYROLL_MANAGE'] where user_id=$1",[idFor('payrollAdmin')]);
await db.query("update app_memberships set capabilities=array['PAYROLL_READ'] where user_id=$1",[idFor('payrollReader')]);
await db.query("update app_memberships set capabilities=array['CAREER_PROFILE_READ','CAREER_PROFILE_EXPORT','CAREER_PROFILE_MANAGE'] where user_id=$1",[idFor('careerAdmin')]);
const files=new Map<string,Buffer>([[`${claimId}/${receiptId}`,Buffer.from('%PDF-1.4 own')],[`${otherClaimId}/${otherReceiptId}`,Buffer.from('%PDF-1.4 other')]]);
files.set(`${offboardingId}/${documentId}`,Buffer.from(letter));

const {legacyRecord,legacyBatch}=await import('../legacy-expense-fixture');
// Keep the fixed performance dataset unchanged; legacy integration has its own full-browser fixture.
if(process.env.DXT_PERF_HARNESS!=='1')await db.query('select apply_expense_migration($1,$2,$3,$4,$5)',[legacyBatch,'c'.repeat(64),'d'.repeat(64),'TEST disposable fixture',JSON.stringify([legacyRecord,{...legacyRecord,source_key:'e'.repeat(64),source_row:4,amount:'0',original_amount:'0'},{...legacyRecord,source_key:'f'.repeat(64),source_row:5,amount:'1235',original_amount:'1234.500000000000000001',rounding_policy:'HALF_UP'},{...legacyRecord,employee_id:'10000000-0000-4000-8000-000000000002',source_key:'b'.repeat(64),source_row:3}])]);
const tables: Record<string,string[]> = {
 expense_migration_project_event:'id,batch_id,source_key,item_id,project_id,previous_project_id,actor_id,reason,recorded_at,operator_name'.split(','),
 expense_migration_batch:'id,source_hash,plan_hash,reason,applied_at,rolled_back_at,manifest,target_snapshot'.split(','),
 leave_carryover_case:CARRYOVER_COLUMNS.split(','),leave_carryover_evidence:CARRYOVER_EVIDENCE.split(','),leave_carryover_review_event:CARRYOVER_REVIEW.split(','),
 employee_hr_document:[...HR_DOCUMENT_COLUMNS.split(','),'storage_path','ready'],
 payroll_record:PAYROLL_COLUMNS.split(','),hr_certificate:CERTIFICATE_COLUMNS.split(','),hr_certificate_setting:['singleton','address','registration_number'],


 weekend_work:'id,employee_id,work_date,start_minute,end_minute,break_minutes,net_minutes,indicative_days,project_id,reason,status,version,created_at,decided_at,decided_by'.split(','),
 leave_benefit_operation:'id,employee_id,kind,work_id,case_id,from_source,to_source,days,plan,reason,actor_id,occurred_at'.split(','),
 leave_benefit_reversal:'operation_id,reason,actor_id,occurred_at'.split(','),
 weekend_work_void:'work_id,reason,actor_id,occurred_at'.split(','),
 weekend_work_event:['id','work_id','action','actor_id','occurred_at'],
 holiday_year:['year','version','source','source_version','verified_at'],holiday_calendar:['id','day','name','kind','active','version','year'],
 company_seal:SEAL_COLUMNS.split(','),
 employment_contract_reason:['contract_id','action','encrypted_reason','actor_id','created_at'],
 employment_contract:CONTRACT_COLUMNS.split(','),employment_contract_version:CONTRACT_VERSION_COLUMNS.split(','),employment_contract_signature:SIGNATURE_COLUMNS.split(','),employment_contract_event:CONTRACT_EVENT_COLUMNS.split(','),employment_contract_template:CONTRACT_TEMPLATE_COLUMNS.split(','),
 leave_source:'id,employee_id,year,bucket,valid_from,valid_until,legacy,note,created_by,created_at'.split(','),
 leave_request:LEAVE_REQUEST_COLUMNS.split(','),leave_ledger:LEAVE_LEDGER_COLUMNS.split(','),leave_history:LEAVE_HISTORY_COLUMNS.split(','),leave_account:['employee_id','year','bucket','version'],
 operation_case:OPERATION_COLUMNS.split(','),operation_task:TASK_COLUMNS.split(','),operation_task_owner:['task_id','employee_id'],operation_history:HISTORY_COLUMNS.split(','),resignation_private:['case_id','version'],resignation_document:DOCUMENT_COLUMNS.split(','),announcement:ANNOUNCEMENT_COLUMNS.split(','),family_registration:REGISTRATION_COLUMNS.split(','),family_post:POST_COLUMNS.split(','),birthday_template:TEMPLATE_COLUMNS.split(','),
 asset_transfer:TRANSFER_COLUMNS.split(','),asset:ASSET_COLUMNS.split(','),vault_entry:VAULT_COLUMNS.split(','),asset_assignment:ASSET_ASSIGNMENT_COLUMNS.split(','),asset_event:EVENT_COLUMNS.split(','),
 expense_route_preset:['id','employee_id','origin','destination','alias','fuel_amount','toll_amount','active','version'],expense_payment_card:CARD_COLUMNS.split(','),expense_account_category:['name','position'],expense_claim:CLAIM_COLUMNS.split(','),expense_item:ITEM_COLUMNS.split(','),expense_attachment:ATTACHMENT_COLUMNS.split(','),expense_attendee:['item_id','employee_id','allocated_amount'],vehicle_travel_detail:VEHICLE_COLUMNS.split(','),
 project: PROJECT_COLUMNS.split(','), project_assignment: ASSIGNMENT_COLUMNS.split(','), career: CAREER_FIELDS.split(','), project_extension: EXTENSION_COLUMNS.split(','),
 career_profile:PROFILE_FIELDS.split(','),
 project_commercial_revision:['id','project_id','entity_id','kind','version','snapshot','actor_id','created_at'],
 project_contract:PROJECT_CONTRACT_COLUMNS.split(','),assignment_month:PROJECT_MONTH_COLUMNS.split(','),project_contract_document:[...PROJECT_DOCUMENT_COLUMNS.split(','),'storage_path','sha256'],project_commercial_event:['id','project_id','entity_id','action','actor_id','occurred_at'],
 employee: ['id','name','english_name','company_email','phone','department_id','title','hire_date','employment_status','work_location','version'],
 employee_role: ['employee_id','role'],
 organization: ['id','name','parent_id','type','version','responsible_employee_id','responsible_since'],
 employee_private_hr: ['employee_id','encrypted_payload','version'], employee_birth_detail: ['employee_id','birth_date_encrypted'],
};
const server = createServer(async (request, response) => {
  const url = new URL(request.url!, "http://localhost:54329");
  const service=request.headers.authorization==='Bearer test-operations-service';
  const name = Object.keys(cases).find(key => request.headers.authorization === `Bearer ${tokenFor(key)}`);
  response.setHeader("Content-Type", "application/json");
  if(controlMetrics(request,response,url.pathname))return;
  measureRequest(request,response,url.pathname);
  if (url.pathname === "/health") return response.end('{}');
  if (url.pathname === "/auth/v1/authorize") {
    const callback = new URL(url.searchParams.get("redirect_to")!);
    if (callback.origin !== "http://localhost:3100" || !url.searchParams.get("code_challenge")) { response.writeHead(400); return response.end('{}'); }
    callback.searchParams.set("code", "fixture-code");
    response.writeHead(302, { Location: callback.toString() }); return response.end();
  }
  if (url.pathname === "/auth/v1/token" && request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const input = JSON.parse(body);
    if (input.auth_code !== "fixture-code" || !input.code_verifier) { response.writeHead(400); return response.end(JSON.stringify({ error: "invalid_grant" })); }
    return response.end(JSON.stringify({ access_token: tokenFor("employee"), refresh_token: "refresh-employee", token_type: "bearer", expires_in: 3600,
      user: { id: idFor("employee"), aud: "authenticated", email: "employee@example.test", app_metadata: {}, user_metadata: {} } }));
  }
  if (!name && !service) { response.writeHead(401); return response.end(JSON.stringify({ message: "Invalid token" })); }
  if (url.pathname === "/auth/v1/user") return response.end(JSON.stringify({ id: idFor(name!), aud: "authenticated", email: `${name}@example.test`, app_metadata: {}, user_metadata: { roles: ["CEO"] } }));
  if (url.pathname === "/rest/v1/app_memberships") {
    if (url.searchParams.get("user_id") !== `eq.${idFor(name!)}`) { response.writeHead(403); return response.end('{}'); }
    const fixture = cases[name!];
    return response.end(JSON.stringify(name === "unprovisioned" ? [] : [{ display_name: "테스트 사용자", status: fixture.status || "ACTIVE", roles: fixture.roles, capabilities: name==='payrollAdmin'?['PAYROLL_READ','PAYROLL_MANAGE']:name==='payrollReader'?['PAYROLL_READ']:name==='careerAdmin'?['CAREER_PROFILE_READ','CAREER_PROFILE_EXPORT','CAREER_PROFILE_MANAGE']:fixture.capabilities || [] }]));
  }
  if (url.pathname === "/auth/v1/logout") { response.writeHead(204); return response.end(); }
  if(url.pathname.startsWith('/storage/v1/object/')) {
   try {
    const match=/^\/storage\/v1\/object\/(?:authenticated\/)?(expense-evidence|resignation-letters|employment-contracts|company-seals|employee-hr-documents|hr-certificates|project-contract-documents)\/(.+)$/.exec(url.pathname);if(!match)throw new Error('Unknown bucket');const bucket=match[1],path=decodeURIComponent(match[2]);
    if(request.method==='POST') {
     const chunks:Buffer[]=[];for await(const chunk of request)chunks.push(Buffer.from(chunk));const body=Buffer.concat(chunks);
     await (service?asService(db,tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values($3,$1,$2)",[path,JSON.stringify({size:body.length,mimetype:request.headers['content-type']}),bucket])):asUser(db,name!,tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values($3,$1,$2)",[path,JSON.stringify({size:body.length,mimetype:request.headers['content-type']}),bucket])));
     files.set(path,body);return response.end(JSON.stringify({Key:bucket+'/'+path}));
    }
    const rows=service?await db.transaction(async tx=>{await tx.exec('set local role service_role');return tx.query('select name from storage.objects where bucket_id=$1 and name=$2',[bucket,path]);}):await asUser(db,name!,tx=>tx.query('select name from storage.objects where bucket_id=$1 and name=$2',[bucket,path]));
    if(!rows.rows.length||!files.has(path))throw new Error('Denied');
    response.setHeader('Content-Type','application/pdf');return response.end(files.get(path));
   }catch{response.writeHead(403);return response.end(JSON.stringify({message:'Denied'}));}
  }
  if (url.pathname.startsWith('/rest/v1/')) {
   try {
    let body=''; for await(const chunk of request) body+=chunk;
    const input=body?JSON.parse(body):{};
    const execute=async(rawTx:Transaction)=>{
     const tx=measureTransaction(rawTx);
     const rpc=url.pathname.split('/rpc/')[1];
     if(rpc) {
      const args: Record<string,string[]>= {update_employee_placement:['p_id','p_version','p_title','p_department'],archive_own_career:['p_id','p_version'],has_payroll_capability:['requested'],record_payroll:['p_id','p_employee','p_period','p_kind','p_reference','p_status','p_included','p_previous','p_ciphertext'],request_retirement_certificate:['p_id','p_employee','p_purpose','p_note'],set_project_catalog_visibility:['p_id','p_version','p_visible'],review_legacy_expense_project:['p_item','p_project','p_expected','p_reason'],save_project_commercial:['p_project','p_contracts','p_months'],archive_project:['p_id','p_version','p_archived'],reserve_project_document:['p_id','p_contract','p_filename','p_mime','p_size','p_sha256'],finish_project_document:['p_id','p_sha256','p_size','p_mime'],access_project_document:['p_id'],save_career_workspace:['p_profile','p_profile_version','p_rows'],save_career_batch:['p_rows'],save_career_profile:['p_values','p_expected_version'],request_career_update:['p_employee'],confirm_career_profile:['p_expected_version'],carryover_cases:['p_manage'],carryover_evidence:[],carryover_reviews:[],leave_benefit_operations:[],project_catalog:[],own_project_catalog:[],expense_project_options:[],expense_assignment_status:['p_claim'],save_expense_set:['p_claim','p_month','p_version','p_items','p_deleted','p_reason','p_related','p_project'],preview_leave_benefit:['p_kind','p_reference','p_source'],apply_leave_benefit:['p_id','p_plan','p_reason','p_reconciled'],reverse_leave_benefit:['p_operation','p_version','p_reason'],cancel_approved_weekend_work:['p_work','p_version','p_account_version','p_reason'],set_contract_due_date:['p_id','p_version','p_due_version','p_due'],transition_contract_with_reason:['p_id','p_version','p_action','p_reason'],submit_weekend_work:['p_id','p_day','p_start','p_end','p_break','p_project','p_reason'],decide_weekend_work:['p_id','p_version','p_action'],weekend_work_reviewer:['p_employee'],capture_carryover_evidence:['p_employee','p_year','p_mode','p_source','p_end','p_version','p_verified'],review_carryover_candidate:['p_id','p_version','p_state','p_note'],confirm_leave_validity:['p_source','p_year','p_from','p_until','p_reason','p_version'],submit_leave_benefit_v2:['p_id','p_start','p_end','p_unit','p_reason','p_past_reason','p_calendar_version','p_kind','p_exception','p_project'],leave_sources:['p_employee','p_year'],grant_leave_source:['p_id','p_employee','p_year','p_bucket','p_days','p_reason','p_version'],correct_leave_source:['p_source','p_days','p_reason','p_version'],submit_leave_benefit:['p_id','p_start','p_end','p_unit','p_reason','p_past_reason','p_calendar_version','p_kind','p_exception'],save_company_holiday:['p_id','p_day','p_name','p_version','p_active'],submit_leave_checked:['p_id','p_start','p_end','p_unit','p_reason','p_past_reason','p_calendar_version'],request_hr_certificate:['p_id','p_purpose','p_note'],review_hr_certificate:['p_id','p_action','p_reason'],cancel_hr_certificate:['p_id'],finish_hr_certificate:['p_id','p_path','p_hash'],record_hr_certificate_download:['p_id'],save_hr_certificate_setting:['p_address','p_registration'],reserve_hr_document:['p_employee','p_type','p_filename','p_mime','p_size','p_hash','p_issued','p_expires'],finish_hr_document:['p_id'],archive_hr_document:['p_id'],access_hr_document:['p_id','p_action'],save_expense_route_preset:['p_id','p_version','p_values'],save_expense_payment_card:['p_id','p_version','p_values'],request_asset_transfer:['p_id','p_asset','p_assignment','p_recipient','p_date','p_memo'],resolve_asset_transfer:['p_id','p_action','p_force'],reserve_company_seal:['p_id','p_company','p_representative','p_hash'],activate_company_seal:['p_id','p_expected'],deactivate_company_seal:['p_expected'],create_contract_template:['p_id','p_name','p_body'],create_employment_contracts:['p_items','p_template'],revise_employment_contract:['p_id','p_version','p_body','p_hash'],transition_employment_contract:['p_id','p_version','p_action'],sign_employee_contract:['p_id','p_version','p_hash','p_consent'],sign_company_contract:['p_id','p_version','p_hash','p_consent'],complete_employment_contract:['p_id','p_version','p_path','p_hash'],leave_today:[],leave_summary:['p_employee','p_year'],leave_calendar:['p_month'],leave_reviewer:['p_employee'],submit_leave:['p_id','p_start','p_end','p_unit','p_reason','p_past_reason'],review_leave:['p_items','p_action','p_note'],adjust_leave:['p_employee','p_year','p_delta','p_reason','p_version'],enqueue_company_mail:['p_family_only','p_birthdays'],claim_company_mail:['p_family_only'],finish_company_mail:['p_id','p_token','p_message_id','p_uncertain'],start_operation:['p_id','p_kind','p_employee','p_date'],save_operation_task:['p_id','p_status','p_memo','p_owners','p_version'],save_operation_case:['p_id','p_date','p_leave','p_complete','p_version'],save_resignation_reason:['p_id','p_ciphertext','p_version'],reveal_resignation_reason:['p_id'],reserve_resignation_document:['p_id','p_filename','p_mime','p_size'],finish_resignation_document:['p_id'],record_resignation_download:['p_id'],save_announcement:['p_id','p_title','p_body','p_publish','p_version'],save_family_registration:['p_id','p_category','p_date','p_title','p_details','p_version'],publish_family_post:['p_id','p_title','p_body','p_publish','p_version'],family_notification_status:['p_id'],save_birthday_template:['p_year','p_subject','p_body','p_version'],save_employee_with_birthday:['p_id','p_profile','p_expected_version','p_birth_ciphertext','p_clear_birth','p_private_ciphertext','p_month','p_day'],save_asset:['p_id','p_values','p_expected_version'],delete_asset:['p_id','p_expected_version'],save_vault_entry:['p_id','p_kind','p_values','p_ciphertext','p_expected_version'],reveal_vault_entry:['p_id','p_kind'],delete_vault_entry:['p_id','p_kind','p_expected_version'],expense_dining_available:['p_month','p_items'],ensure_expense_claim:['p_month'],remove_expense_attachment:['p_claim','p_id'],reserve_expense_attachment:['p_claim','p_filename','p_mime','p_size'],finish_expense_attachment:['p_id'],save_expense_grid:['p_claim','p_month','p_version','p_items','p_deleted','p_reason'],save_expense_items:['p_claim','p_items','p_reason'],submit_expense_claim:['p_claim','p_version','p_reason'],manage_expense_claim:['p_claim','p_version','p_action'],can_read_career:['p_employee'],current_employee_id:[],save_project:['p_id','p_values','p_expected_version'],save_assignment:['p_id','p_values','p_expected_version'],save_career:['p_id','p_values','p_expected_version'],delete_project_record:['p_kind','p_id','p_expected_version'],has_app_capability:['requested'],save_employee_profile:['p_id','p_profile','p_expected_version','p_birth_ciphertext','p_clear_birth','p_private_ciphertext'],save_private_hr:['p_employee_id','p_ciphertext','p_expected_version'],record_private_hr_view:['p_employee_id'],record_birth_view:['p_employee_id']};
      if(!args[rpc]) throw new Error('Unsupported test RPC');
      if(Object.keys(input).some(key=>!args[rpc].includes(key)))throw new Error('Unknown RPC argument');
      const params=args[rpc].map(key=>['p_items','p_rows','p_profile','p_contracts','p_months'].includes(key)?JSON.stringify(input[key]):input[key] ?? null);
      if(['expense_project_options','expense_assignment_status','project_catalog','own_project_catalog','carryover_cases','carryover_evidence','carryover_reviews','leave_benefit_operations'].includes(rpc))return {data:(await tx.query(`select * from public.${rpc}(${params.map((_,i)=>'$'+(i+1)).join(',')})`,params)).rows};
      const r=await tx.query<{result: unknown}>(`select public.${rpc}(${params.map((_,i)=>'$'+(i+1)).join(',')}) as result`,params);
      const value=r.rows[0].result;
      return {data:rpc==='leave_today' && value instanceof Date ? value.toISOString().slice(0,10) : value};
     }
     const table=url.pathname.split('/').at(-1)!; const allowed=tables[table];
     if(!allowed) throw new Error('Unsupported test table');
     const columns=(url.searchParams.get('select') || '*').split(',');
     const roleRelation = table === 'employee' && columns.includes('employee_role(role)');
     if(columns.some(c=>!allowed.includes(c) && !(roleRelation && c === 'employee_role(role)'))) throw new Error('Unsupported test column');
     const params: unknown[]=[]; const bind=(v:unknown)=>{params.push(v);return '$'+params.length;};
     const where: string[]=[];
     for(const [key,value] of url.searchParams) {
      if(allowed.includes(key)) { if(value.startsWith('in.(')&&value.endsWith(')')){where.push(`${key} in (${value.slice(4,-1).split(',').map(v=>bind(v)).join(',')})`);}else{if(value==='is.null'){where.push(`${key} is null`);continue;}if(value.startsWith('lte.')||value.startsWith('gte.')){where.push(`${key}${value.startsWith('lte.')?'<=':'>='}${bind(value.slice(4))}`);continue;}if(value.startsWith('neq.')){where.push(`${key}<>${bind(value.slice(4))}`);continue;}if(!value.startsWith('eq.')) throw new Error('Unsupported test filter'); where.push(`${key}=${bind(value.slice(3))}`);} }
      if(key==='or') {
       const pieces=value.slice(1,-1).split(',').map(part=>{const match=/^(name|company_email)\.ilike\.\*(.*)\*$/.exec(part);if(!match)throw new Error('Unsupported test search');return `${match[1]} ilike ${bind('%'+match[2]+'%')}`;});
       where.push('('+pieces.join(' or ')+')');
      }
     }
     const condition=where.length?' where '+where.join(' and '):'';
     if(request.method==='GET') {
      const count=await tx.query<{n: number}>(`select count(*)::int as n from ${table}${condition}`,params);
      const order=(url.searchParams.get('order') || '').split(',').filter(Boolean).map(p=>{const [col,dir]=p.split('.');if(!allowed.includes(col)||!['asc','desc'].includes(dir)) throw new Error('Unsupported test order');return col+' '+dir;});
      const offset=Number(url.searchParams.get('offset') || 0),limit=Number(url.searchParams.get('limit') || 1000);
      const r=await tx.query(`select ${columns.map(c=>c === 'employee_role(role)' ? `(select coalesce(json_agg(json_build_object('role',er.role)),'[]'::json) from employee_role er where er.employee_id=employee.id) as employee_role` : c).join(',')} from ${table}${condition}${order.length?' order by '+order.join(','):''} limit ${bind(limit)} offset ${bind(offset)}`,params);
      const data=r.rows.map(row => { const value = row as Record<string,unknown>; for(const [key,v] of Object.entries(value)) if(v instanceof Date) value[key]=(key.endsWith('_date')||key==='responsible_since'||key==='period'||key==='usage_month'||key==='month'||key==='first_it_start'||key==='day'||key==='verified_at')?v.toISOString().slice(0,10):v.toISOString(); return value; });return {data:request.headers.accept?.includes('application/vnd.pgrst.object+json')?data[0]??null:data,count:Number(count.rows[0].n)};
     }
     if(table!=='organization'||!['POST','PATCH'].includes(request.method!)) throw new Error('Unsupported test mutation');
     const keys=Object.keys(input);if(keys.some(k=>!allowed.includes(k))) throw new Error('Unsupported test mutation column');
     const sql=request.method==='POST'?`insert into organization(${keys.join(',')}) values(${keys.map(k=>bind(input[k])).join(',')})`:`update organization set ${keys.map(k=>k+'='+bind(input[k])).join(',')}${condition}`;
     return {data:(await tx.query(sql+` returning ${columns.join(',')}`,params)).rows};
    };
    const result=service?await asService(db,execute):await asUser(db,name!,execute);
    if('count' in result) response.setHeader('Content-Range',`0-${Math.max(0,result.count!-1)}/${result.count}`);
    return response.end(JSON.stringify(result.data));
   } catch(error) {
    const code=error && typeof error==='object' && 'code' in error?String(error.code):'XX000';
    const message=error&&typeof error==='object'&&'message'in error?String(error.message):'';
    const birthdayErrors=['BIRTHDAY_PROJECT_REQUIRED','LEAVE_PERIOD_SPLIT_REQUIRED','BIRTHDAY_HALF_REQUIRED','BIRTHDAY_UNVERIFIED','BIRTHDAY_POLICY_REVIEW','BIRTHDAY_EXCEPTION_REQUIRED','BIRTHDAY_ALREADY_USED'];
    response.writeHead(400);return response.end(JSON.stringify({code,message:birthdayErrors.includes(message)?message:'Test database rejected request'}));
   }
  }
  response.writeHead(404); response.end('{}');
});
server.listen(54329, "localhost");

}
void main();
