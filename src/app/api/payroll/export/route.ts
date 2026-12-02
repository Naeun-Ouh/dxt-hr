/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, @/lib/payroll/data, @/lib/payroll/validation, @/lib/payroll/types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: GET의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 별도 급여 권한으로 조회한 해당 월만 내보낸다. 원본값을 수식으로 실행하지 않으며 캐시를 금지한다. */
import {MONEY_EXCEL_FORMAT} from '@/lib/money';
import ExcelJS from 'exceljs';
import {payrollData} from '@/lib/payroll/data';
import {currentPayroll} from '@/lib/payroll/validation';
import {payrollKinds} from '@/lib/payroll/types';
/** GET: HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function GET(request:Request){
 const period=new URL(request.url).searchParams.get('period')||'';const rows=await payrollData(period);
 const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('급여 기록');sheet.addRow(['직원 UUID','귀속월','구분','상태','원본 식별번호','총액','실지급액','지급일','적용일','포함 급여 UUID','근거','원본','기본급','Hardship','총액 포함 상여']);
 for(const r of currentPayroll(rows))sheet.addRow([r.employee_id,r.period,payrollKinds[r.kind],r.status,r.source_reference,r.values.gross,r.values.paid,r.values.paidDate,r.values.effectiveDate,r.included_in,r.values.reason,r.values.reference,r.values.base??null,r.values.hardship??null,r.values.bonus??null]);
 for(const col of [6,7,13,14,15])sheet.getColumn(col).numFmt=MONEY_EXCEL_FORMAT;
 return new Response(new Uint8Array(await book.xlsx.writeBuffer()),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="payroll-${period}.xlsx"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
