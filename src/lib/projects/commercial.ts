/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ../employees/validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: VAT, VERIFICATION, ContractRow, MonthRow, ProjectDocument, CONTRACT_COLUMNS, MONTH_COLUMNS, DOCUMENT_COLUMNS의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {isUuid} from '../employees/validation';
export const VAT={UNKNOWN:'VAT 미확정',INCLUDED:'VAT 포함',EXCLUDED:'VAT 별도',EXEMPT:'면세'} as const;
export const VERIFICATION={UNKNOWN:'미확인',VERIFIED:'계약 확인',HISTORICAL:'과거 실적 참고'} as const;
export type ContractRow={start_date?:string|null;end_date?:string|null;id:string;project_id?:string;title:string;contract_date:string|null;amount:string|null;currency:string|null;vat:keyof typeof VAT;verification:keyof typeof VERIFICATION;reference:string|null;version:number};
export type MonthRow={id:string;assignment_id:string;month:string;mm:string|null;amount:string|null;currency:string|null;vat:keyof typeof VAT;reference:string|null;version:number};
export type ProjectDocument={id:string;contract_id:string;version:number;filename:string;mime_type:string;byte_size:number;ready:boolean;uploaded_at:string};
export const CONTRACT_COLUMNS='id,project_id,title,contract_date,amount,currency,vat,verification,reference,version,start_date,end_date';
export const MONTH_COLUMNS='id,assignment_id,month,mm,amount,currency,vat,reference,version';
export const DOCUMENT_COLUMNS='id,contract_id,version,filename,mime_type,byte_size,ready,uploaded_at';
const decimal=/^(0|[1-9]\d{0,11})(\.\d{1,2})?$/;
/** inputDecimal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function inputDecimal(value:unknown,mm=false):string|null{
 if(value==null||value==='')return null;
 if(typeof value!=='string'&&typeof value!=='number')throw new Error('숫자 형식을 확인해 주세요.');
 const s=String(value).trim();
 if(!(mm?/^(0|[1-9]\d{0,3})(\.\d{1,4})?$/:decimal).test(s))throw new Error(mm?'M/M은 소수 4자리까지 입력해 주세요.':'금액은 음수 없이 소수 2자리까지 입력해 주세요.');
 return s;
}
/** sumAmounts: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function sumAmounts(values:(string|null)[]):string{
 const total=values.reduce((sum,value)=>{if(value===null)return sum;if(!decimal.test(value))throw new Error('Invalid amount');const [i,d='']=value.split('.');return sum+BigInt(i)*100n+BigInt(d.padEnd(2,'0'));},0n);
 return `${total/100n}.${String(total%100n).padStart(2,'0')}`;
}
/** date: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function date(value:unknown,nullable=true):string|null{
 if(nullable&&(value==null||value===''))return null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||Number.isNaN(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)throw new Error('날짜를 확인해 주세요.');
 return value;
}
/** text: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function text(value:unknown,max:number,required=false):string|null{
 if(value==null||value===''){if(required)throw new Error('필수 내용을 입력해 주세요.');return null;}
 if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))throw new Error('입력 내용 길이를 확인해 주세요.');
 return value.trim()||null;
}
/** identity: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function identity(row:Record<string,unknown>){if(typeof row.id!=='string'||!isUuid(row.id)||!Number.isInteger(row.version)||Number(row.version)<0)throw new Error('행 식별 정보가 올바르지 않습니다.');return {id:row.id,version:Number(row.version)};}
/** monetary: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function monetary(row:Record<string,unknown>){const amount=inputDecimal(row.amount),currency=text(row.currency,3)?.toUpperCase()||null,vat=String(row.vat);if((currency&&!/^[A-Z]{3}$/.test(currency))||(amount!==null&&!currency)||!(vat in VAT))throw new Error('통화와 VAT 구분을 확인해 주세요.');return {amount,currency,vat:vat as keyof typeof VAT,reference:text(row.reference,1000)};}
/** validateCommercial: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function validateCommercial(contracts:unknown,months:unknown):{contracts:ContractRow[];months:MonthRow[]}{
 if(!Array.isArray(contracts)||contracts.length>200||!Array.isArray(months)||months.length>500)throw new Error('계약은 200행, 월별 투입은 500행 이하로 저장해 주세요.');
 const seen=new Set<string>(),keys=new Set<string>();
 const checkedContracts=contracts.map((r:Record<string,unknown>)=>{const ident=identity(r);if(seen.has(ident.id))throw new Error('중복 행입니다.');seen.add(ident.id);const money=monetary(r),verification=String(r.verification);if(!(verification in VERIFICATION)||verification==='VERIFIED'&&(money.amount===null||money.vat==='UNKNOWN'||!money.reference))throw new Error('계약 확인 상태에는 금액·VAT·근거가 필요합니다.');if(ident.version===0&&money.amount!==null&&(!/^(0|[1-9]\d{0,11})$/.test(money.amount)||money.currency!=='KRW'||money.vat==='UNKNOWN'))throw new Error('신규 계약금액은 원 단위 정수(KRW)로 입력하고 VAT를 확인해 주세요.');const start_date=date(r.start_date),end_date=date(r.end_date);if(start_date&&end_date&&end_date<start_date)throw new Error('계약 종료일은 시작일 이후여야 합니다.');return {...ident,...money,...('start_date' in r?{start_date}:{}),...('end_date' in r?{end_date}:{}),title:text(r.title,200,true)!,contract_date:date(r.contract_date),verification:verification as keyof typeof VERIFICATION};});
 const checkedMonths=months.map((r:Record<string,unknown>)=>{const ident=identity(r),month=date(r.month,false)!;if(typeof r.assignment_id!=='string'||!isUuid(r.assignment_id)||!month.endsWith('-01'))throw new Error('투입 직원과 귀속월을 확인해 주세요.');const key=`${r.assignment_id}:${month}`;if(seen.has(ident.id)||keys.has(key))throw new Error('같은 투입의 월별 행이 중복됩니다.');seen.add(ident.id);keys.add(key);return {...ident,...monetary(r),assignment_id:r.assignment_id,month,mm:inputDecimal(r.mm,true)};});
 return {contracts:checkedContracts,months:checkedMonths};
}
/** contractSummary: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function contractSummary(contracts:ContractRow[],year:string){
 const rows=contracts.filter(c=>c.contract_date?.slice(0,4)===year),groups=new Map<string,{currency:string;vat:string;verification:string;amounts:(string|null)[];count:number}>();
 for(const c of rows){const key=[c.currency||'미확정',c.vat,c.verification].join(':');const g=groups.get(key)||{currency:c.currency||'미확정',vat:c.vat,verification:c.verification,amounts:[],count:0};g.count++;g.amounts.push(c.amount);groups.set(key,g);}
 return {contractCount:rows.length,projectCount:new Set(rows.map(c=>c.project_id)).size,unknownDate:contracts.filter(c=>!c.contract_date).length,groups:[...groups.values()].map(g=>({...g,total:sumAmounts(g.amounts),unknownAmount:g.amounts.filter(a=>a===null).length}))};
}
