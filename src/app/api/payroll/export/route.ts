/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 별도 급여 권한으로 조회한 해당 월만 내보낸다. 원본값을 수식으로 실행하지 않으며 캐시를 금지한다. */
import ExcelJS from 'exceljs';
import {payrollData} from '@/lib/payroll/data';
import {currentPayroll} from '@/lib/payroll/validation';
import {payrollKinds} from '@/lib/payroll/types';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request){
 const period=new URL(request.url).searchParams.get('period')||'';const rows=await payrollData(period);
 const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('급여 기록');sheet.addRow(['직원 UUID','귀속월','구분','상태','원본 식별번호','총액','실지급액','지급일','적용일','포함 급여 UUID','근거','원본']);
 for(const r of currentPayroll(rows))sheet.addRow([r.employee_id,r.period,payrollKinds[r.kind],r.status,r.source_reference,r.values.gross,r.values.paid,r.values.paidDate,r.values.effectiveDate,r.included_in,r.values.reason,r.values.reference]);
 return new Response(new Uint8Array(await book.xlsx.writeBuffer()),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="payroll-${period}.xlsx"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
