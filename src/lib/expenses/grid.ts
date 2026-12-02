import {moneyValue} from '../money';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types, ./validation.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: ACCOUNT_CATEGORIES, GRID_COLUMNS, blankRow, gridProblems, duplicateRow, importRows, parsePaste, pasteRows의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { ACCOUNTS, PURPOSES, type ItemInput, type Purpose } from './types';
import { itemProblems } from './validation';
export const ACCOUNT_CATEGORIES=['복리후생비','차량유지비','여비교통비','지급수수료','운반비','소모품비','통신비','카드접대비','교육훈련비','도서인쇄비','보험료','세금과공과','수도광열비','임차료','비품','기타'];
export const GRID_COLUMNS=['usage_date','expense_type','account_category','merchant','description','amount','trip_context'] as const;
/** blankRow: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function blankRow(month:string,id:string):ItemInput {return {id,version:0,usage_date:month+'-01',expense_type:'OTHER',account_category:'기타',merchant:'',description:'',amount:0,payment_method:'PERSONAL_CARD',evidence_type:'개인카드',project_id:null,trip_context:'',notes:'',attachment_id:'',attendees:[]};}
/** gridProblems: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function gridProblems(row:ItemInput,rows:ItemInput[],month:string,assigned=false) {
 const result=itemProblems(row,rows,undefined,assigned);
 if(row.payment_card_error)result.push({severity:"ERROR",code:"CARD",message:row.payment_card_error});
 if(['FUEL','TOLL'].includes(row.expense_type)&&row.legacy_summary&&!row.version)result.push({severity:'ERROR',code:'VEHICLE',message:'차량 합계만 있는 신규 행은 상세에서 편도 금액과 횟수를 입력해 주세요.'});
 if(row.usage_date.slice(0,7)!==month)result.push({severity:'ERROR',code:'DATE',message:'사용일은 선택한 귀속월이어야 합니다.'});
 if(!ACCOUNT_CATEGORIES.includes(row.account_category))result.push({severity:'ERROR',code:'ACCOUNT',message:'계정과목을 목록에서 선택해 주세요.'});
 return result;
}
/** duplicateRow: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function duplicateRow(row:ItemInput,id:string):ItemInput {return {...structuredClone(row),id,version:0,project_id:null};}
/** importRows: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function importRows(rows:ItemInput[],incoming:ItemInput[],mode:'append'|'replace'):ItemInput[]{return [...(mode==='append'?rows:rows.filter(r=>r.version>0)),...incoming];}
/** parsePaste: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function parsePaste(text:string):string[][] {
 if(text.length>250000||text.includes('\0'))throw new Error('붙여넣기는 500행, 250KB 이내의 일반 텍스트로 입력해 주세요.');
 const rows=text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map(r=>r.split('\t'));
 if(rows.length>500||rows.some(r=>r.length>GRID_COLUMNS.length))throw new Error('사용일부터 출장명까지 최대 7열, 500행을 붙여넣을 수 있습니다.');
 return rows;
}
// Paste may change only unsaved rows. Persisted target => append, never overwrite.
/** pasteRows: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function pasteRows(rows:ItemInput[],text:string,targetId:string,column:number,month:string,uuid:()=>string):ItemInput[]{
 const cells=parsePaste(text);if(cells.some(r=>r.length+column>GRID_COLUMNS.length))throw new Error('붙여넣을 열 범위를 확인해 주세요.');
 const next=structuredClone(rows);let start=next.findIndex(r=>r.id===targetId);if(start<0||next[start].version>0)start=next.length;
 for(let n=0;n<cells.length;n++){
  let index=start+n;if(next[index]?.version>0)throw new Error('저장된 행은 붙여넣기로 덮어쓸 수 없습니다. 빈 행에서 다시 시도해 주세요.');
  if(!next[index]){index=next.length;next.push(blankRow(month,uuid()));}
  cells[n].forEach((value,c)=>{const key=GRID_COLUMNS[column+c];let s=value.trim();
   if(key==='usage_date'){if(/^\d{1,2}-\d{1,2}$/.test(s))s=month.slice(0,4)+'-'+s.split('-').map(v=>v.padStart(2,'0')).join('-');if(/^\d{1,2}$/.test(s))s=month+'-'+s.padStart(2,'0');}
   if(key==='amount')next[index].amount=moneyValue(s)!==null&&s!==''?Number(moneyValue(s)):Number.NaN;
   else if(key==='expense_type')next[index].expense_type=(Object.entries(PURPOSES).find(([v,l])=>s===v||s===l)?.[0]||s) as Purpose;
   else next[index][key]=s;
  });
 }
 if(next.length>500)throw new Error('월별 Grid는 최대 500행입니다.');return next;
}
/** changePurpose: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function changePurpose(row:ItemInput,type:Purpose):ItemInput {return {...row,expense_type:type,account_category:ACCOUNTS[type],legacy_summary:false,vehicle:['FUEL','TOLL'].includes(type)?row.vehicle||{project_or_trip_name:row.trip_context,origin:'',destination:'',one_way_amount:0,trip_count:1}:undefined,attendees:type==='DINING'?row.attendees:[]};}
/** cleanItem: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function cleanItem(row:ItemInput):ItemInput {const {id,version,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,payment_card_id,payment_card_label,project_id,trip_context,notes,attachment_id,attendees,vehicle,legacy_summary,import_filename,import_origin,assignment_status}=row;return {id,version,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,payment_card_id,payment_card_label,project_id,trip_context,notes,attachment_id:attachment_id||'',attendees:attendees.map(({employee_id,allocated_amount})=>({employee_id,allocated_amount})),vehicle:vehicle?{project_or_trip_name:vehicle.project_or_trip_name,origin:vehicle.origin,destination:vehicle.destination,one_way_amount:vehicle.one_way_amount,trip_count:vehicle.trip_count}:undefined,legacy_summary,import_filename,import_origin,assignment_status};}

/** Preview/display metadata is never accepted as mutation authority. */
/** writableItem: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function writableItem(row:ItemInput):ItemInput {
 const input={...row};delete input.payment_card_label;delete input.payment_card_error;delete input.assignment_status;return input;
}
