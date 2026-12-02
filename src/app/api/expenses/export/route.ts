/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/lib/expenses/data, @/lib/expenses/workbook, @/lib/expenses/validation, @/lib/expenses/types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: GET의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {MONEY_EXCEL_FORMAT,formatMoney} from '@/lib/money';
import {employeeClient} from '@/lib/employees/data';
import { expenseData, expenseDetail, expenseOptions } from '@/lib/expenses/data';
import { exportWorkbook } from '@/lib/expenses/workbook';
import { itemProblems, localDate, claimProblems } from '@/lib/expenses/validation';
import { PURPOSES, STATUS } from '@/lib/expenses/types';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request) {
 const query=new URL(request.url).searchParams;
 const selected=query.get('claim')?await expenseDetail(query.get('claim')!,query.get('admin')==='1'):null;
 const [data,options]=await Promise.all([selected?Promise.resolve({claims:[selected.claim],items:selected.items,attachments:selected.attachments}):expenseData(true,{month:query.get('month')||undefined,employee:query.get('employee')||undefined,vehicles:true}),expenseOptions()]);
 const legacy=query.get('source')==='LEGACY_IMPORT';
 if(legacy){
  const ExcelJS=(await import('exceljs')).default,book=new ExcelJS.Workbook();
  const rows:Record<string,string|number>[]=[],vehicles:Record<string,string|number>[]=[];
  for(const c of data.claims.filter(c=>c.status==='LEGACY'&&(!query.get('month')||c.usage_month.slice(0,7)===query.get('month'))&&(!query.get('employee')||c.employee_id===query.get('employee')))){
   for(const i of data.items.filter(i=>i.claim_id===c.id&&(!query.get('type')||i.expense_type===query.get('type'))&&(!query.get('project')||i.project_id===query.get('project')))){
    const s=i.legacy_source;if(!s)continue;
    rows.push({'직원':options.employees.find(e=>e.id===c.employee_id)?.name||c.employee_id,'사용월':c.usage_month.slice(0,7),'실제 사용일':s.date_precision==='DAY'?i.usage_date||'':'','원본 사용일':s.original_date||'','날짜 정밀도':s.date_precision,'유형':PURPOSES[i.expense_type],'업체명':i.merchant,'품목':i.description,'원본 금액(정확값)':String(s.original_amount),'반영 금액':i.amount,'원 단위 처리':s.rounding_policy||'EXACT','0원 근거':i.amount===0?'지급 집계 제외':'','프로젝트 연결':i.project_id?'연결됨':'미연결 · 추후 검토','원본 계정과목':s.original_account,'결제수단':'미확인','원본 증빙 표기':s.original_evidence||'','원본 결제수단 표기':s.original_payment_method||'','증빙 확인':'미확인','지급 확인':'미확인','검토 상태':'검토 필요','검토 사유':s.reasons.join('; '),'프로젝트ID':i.project_id||'','출장명':i.trip_context,'비고':i.notes,'배치ID':s.batch_id,'원본 키':s.source_key,'원본 파일':s.source_file,'원본 시트':s.source_sheet,'원본 행':s.source_row});
    for(const v of s.vehicles||[])vehicles.push({'원본 키':s.source_key,'안내':'산출 근거만 해당 · 거래 합계에 추가 금지',...Object.fromEntries(Object.entries(v).map(([k,value])=>[k,value==null?'':typeof value==='object'?JSON.stringify(value):String(value)]))});
   }
  }
  for(const [name,records] of [['이관 검토용 (지급 아님)',rows],['차량 산출 근거',vehicles]] as const){const sheet=book.addWorksheet(name);const keys=[...new Set(records.flatMap(r=>Object.keys(r)))];sheet.columns=(keys.length?keys:['안내']).map(key=>({header:key,key,width:24,...(key==='반영 금액'?{style:{numFmt:MONEY_EXCEL_FORMAT}}:{})}));for(const row of records)sheet.addRow(row);if(!records.length)sheet.addRow({'안내':'조회 조건에 해당하는 이관 내역 없음'});sheet.views=[{state:'frozen',ySplit:1}];}
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="DXT_Legacy_Review.xlsx"','Cache-Control':'private, no-store'}});
 }
 const rows:Record<string,string|number>[]=[];
 for(const c of data.claims.filter(c=>c.status!=='LEGACY'&&(selected||c.status!=='DRAFT')&&(!query.get('month')||c.usage_month.slice(0,7)===query.get('month'))&&(!query.get('employee')||c.employee_id===query.get('employee')))) {
  const detail=selected||{items:data.items.filter(i=>i.claim_id===c.id),attachments:data.attachments.filter(a=>a.claim_id===c.id)},employee=options.employees.find(e=>e.id===c.employee_id);
  const {data:statuses,error}=await(await employeeClient()).rpc('expense_assignment_status',{p_claim:c.id});if(error)throw new Error('투입 판정을 확인할 수 없습니다.');
  for(const i of detail.items)rows.push({'직원':employee?.name||c.employee_id,'이메일':employee?.company_email||'','사용월':c.usage_month.slice(0,7),'사용일':i.usage_date,'제출 Set ID':c.id,'사용일 투입 판정':statuses?.find((s:{item_id:string})=>s.item_id===i.id)?.status||'UNKNOWN','절사 전 계산값':i.raw_amount??i.amount,'유형':PURPOSES[i.expense_type],'업체명':i.merchant,'품목':i.description,'계정과목':i.account_category,'금액':i.amount,'결제수단':i.payment_method==='PERSONAL_CARD'?'개인카드':'현금','결제카드':i.payment_card_label||(i.payment_method==='PERSONAL_CARD'?'개인카드(미지정)':''),'증빙종류':i.evidence_type,'증빙파일':detail.attachments.find(a=>a.id===i.attachment_id)?.filename||'','증빙참조':i.attachment_id?`/api/expenses/receipts/${i.attachment_id}`:'','프로젝트ID':i.project_id||'','출장명':i.trip_context,'출발지':i.vehicle?.origin||'','도착지':i.vehicle?.destination||'','편도금액':i.vehicle?.one_way_amount||'','횟수':i.vehicle?.trip_count||'','참석자/한도사용액':i.attendees.map(a=>`${options.employees.find(e=>e.id===a.employee_id)?.name||a.employee_id}: ${formatMoney(a.allocated_amount)}`).join('; '),'비고':i.notes,'소급사유':c.late_reason,'검증': [...itemProblems(i,detail.items,undefined,statuses?.find((s:{item_id:string})=>s.item_id===i.id)?.status==='ASSIGNED'),...claimProblems(c.usage_month,c.late_reason,c.submitted_at?localDate(c.submitted_at):undefined)].map(p=>`${p.severity}: ${p.message}`).join('\n'),'상태':STATUS[c.status],'제출일':c.submitted_at||'','지급예정일':c.payment_date||'','잠금일':c.locked_at||'','원본파일':i.import_filename||'','원본행':i.import_origin||'','가져온시각':i.imported_at||''});
 }
 return new Response(new Uint8Array(await exportWorkbook(rows,data.claims.filter(c=>c.status!=='LEGACY').map(c=>({'제출 Set ID':c.id,'귀속월':c.usage_month.slice(0,7),'프로젝트 관련':c.project_related?'예':'아니요','Set 프로젝트 ID':c.project_id||'','프로젝트명':options.projects.find(p=>p.id===c.project_id)?.name||'','집계 안내':'Set 참고 귀속이며 기존 행/혼합 프로젝트 원본을 대체하거나 공식 투입을 확정하지 않음'})))),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="DXT_Expenses.xlsx"','Cache-Control':'private, no-store'}});
}
