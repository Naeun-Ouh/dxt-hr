/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** #67: Set 귀속과 실제 투입을 분리한다. 공개 ID/명칭·본인 투입기간만 입력으로 사용한다. */
export type ExpenseProject={id:string;name:string;periods?:{start:string;end:string}[]};
/** assignmentStatus: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function assignmentStatus(project:ExpenseProject|undefined,date:string){return !project||project.periods===undefined?'UNKNOWN':project.periods?.some(p=>p.start<=date&&p.end>=date)?'ASSIGNED':'OUTSIDE';}
/** 유류비에는 전기차 충전비를 포함한다. 통행비/다른 영수증에는 10원 정책을 적용하지 않는다. */
/** vehicleAmount: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function vehicleAmount(type:string,oneWay:number,count:number){// 정수 곱셈 후 10원 미만 절사. 허용 범위를 벗어난 값은 정상 금액으로 취급하지 않는다.
 if(!Number.isSafeInteger(oneWay)||!Number.isSafeInteger(count)||oneWay<0||count<0||oneWay>100000000||count>1000)return NaN;
 const raw=BigInt(oneWay)*BigInt(count);return Number(type==='FUEL'?raw/10n*10n:raw);}
