/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 원화 입력/표시 공통 규칙 (#67 정정). 문자열 소수 원본을 Number로 바꾸지 않으며 빈 값과 0을 구분한다.
 * 권한·금액 상한·10원 정책은 각 업무 서버/DB가 검증한다. M/M·날짜·코드에는 사용하지 않는다. */
export const MONEY_EXCEL_FORMAT='#,##0.################';
/** moneyValue: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function moneyValue(text:string,{decimal=false,negative=false}:{decimal?:boolean;negative?:boolean}={}):string|null {
 const s=text.trim();if(s==='')return '';
 const sign=negative?'-?':'';const fraction=decimal?'(?:\\.\\d*)?':'';
 if(!new RegExp(`^${sign}(?:\\d+|\\d{1,3}(?:,\\d{3})+)${fraction}$`).test(s))return null;
 return s.replaceAll(',','');
}
/** 표시만 바꾸고 소수 자릿수·원본 부호는 보존한다. 미확정 값은 지정한 안내로 표시한다. */
/** formatMoney: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function formatMoney(value:string|number|null|undefined,empty='미확정'):string {
 if(value===null||value===undefined||value===''||typeof value==='number'&&!Number.isFinite(value))return empty;
 const raw=String(value),checked=moneyValue(raw,{decimal:true,negative:true});
 if(checked===null)return raw;
 const [whole,fraction]=checked.split('.');return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction===undefined?'':'.'+fraction);
}
