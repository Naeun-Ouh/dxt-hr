/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { expenseOptions, ownPaymentCards } from '@/lib/expenses/data';
import { requireCapability } from '@/lib/auth/access';
import { templateWorkbook } from '@/lib/expenses/workbook';
import { today } from '@/lib/expenses/validation';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request) {
 await requireCapability('EMPLOYEE_ACCESS');const value=new URL(request.url).searchParams.get('month');const month=value&&/^\d{4}-(0[1-9]|1[0-2])$/.test(value)?value:today().slice(0,7);
 return new Response(new Uint8Array(await templateWorkbook(month,await expenseOptions().then(o=>o.employees.find(e=>e.id===o.selfId)?.name||''),await ownPaymentCards())),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="DXT_Expense_Template.xlsx"','Cache-Control':'private, no-store'}});
}
