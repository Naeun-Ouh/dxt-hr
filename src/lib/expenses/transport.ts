/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** Leave headroom below hosted 4.5 MB request limits for multipart/action metadata. */
export const EXPENSE_UPLOAD_LIMIT=4*1024*1024;
/** checkExpenseUpload: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function checkExpenseUpload(form:FormData){
 const bytes=[...form.values()].reduce((sum,value)=>sum+(typeof value==='string'?0:value.size),0);
 if(bytes>EXPENSE_UPLOAD_LIMIT)throw new Error('한 요청의 파일 합계는 4 MiB 이하입니다. 월별 Grid에서 Excel과 증빙을 나누어 업로드해 주세요.');
}
