/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, node:crypto.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: HEADERS, MasterEntry, Master, previewProjectMigration의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import ExcelJS from 'exceljs';
import {createHash} from 'node:crypto';

// Deliberately a synthetic normalization contract, not an unseen original workbook adapter.
export const HEADERS={
 Sheet1:['source_key','project_key','project_name','customer_name','start_date','end_date','contract_amount','currency','vat'],
 Sheet2:['source_key','project_key','project_name','employee_key','employee_name','start_date','end_date','month','mm','person_amount','currency'],
 Sheet3:['metric','key','expected'],
 Profiles2024:['source_key','employee_key','employee_name','first_it_start','education','prior_employment','certificates'],
} as const;
export type MasterEntry={id:string;name:string;sourceKeys:string[]};
export type Master={employees:MasterEntry[];projects:MasterEntry[]};
type Values=Record<string,string|null>;
type Row={sheet:string;row:number;sourceKey:string|null;provenance:string;values:Values;sourceValues:Values;employeeId:string|null;projectId:string|null;reasons:string[]};
/** digest: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
const digest=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex');
/** masterIndex: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function masterIndex(entries:MasterEntry[]){
 const index=new Map<string,MasterEntry>(),ids=new Set<string>();
 if(!Array.isArray(entries)||entries.length>10000)throw Error('MASTER_FORMAT');
 for(const e of entries){if(!e||typeof e.id!=='string'||!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(e.id)||typeof e.name!=='string'||!e.name.trim()||!Array.isArray(e.sourceKeys)||ids.has(e.id))throw Error('MASTER_FORMAT');ids.add(e.id);
  for(const key of e.sourceKeys){if(typeof key!=='string'||!key.trim()||index.has(key))throw Error('AMBIGUOUS_MASTER_KEY');index.set(key,e);}
 }return index;
}
/** text: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function text(cell:ExcelJS.Cell):string|null{
 if(cell.value===null||cell.value===undefined||cell.value==='')return null;
 if(typeof cell.value!=='string')throw Error('NORMALIZED_TEXT_CELLS_REQUIRED');
 if(cell.value.length>4000)throw Error('CELL_LIMIT');return cell.value.trim()||null;
}
/** date: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function date(value:string|null,reasons:string[],field:string){
 if(!value){reasons.push(field+'_UNKNOWN');return null;}
 const d=new Date(value+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value){reasons.push(field+'_INVALID');return null;}return value;
}
/** decimal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function decimal(value:string|null,reasons:string[],field:string){
 if(!value){reasons.push(field+'_UNKNOWN');return null;}
 if(!/^(0|[1-9]\d{0,17})(\.\d{1,6})?$/.test(value)){reasons.push(field+'_INVALID');return null;}return value;
}
/** add: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
function add(a:string,b:string){const [ai,af='']=a.split('.'),[bi,bf='']=b.split('.'),scale=Math.max(af.length,bf.length);const sum=(BigInt(ai+af.padEnd(scale,'0'))+BigInt(bi+bf.padEnd(scale,'0'))).toString().padStart(scale+1,'0');return scale?(sum.slice(0,-scale)+'.'+sum.slice(-scale)).replace(/\.?0+$/,''):sum;}
/** previewProjectMigration: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function previewProjectMigration(bytes:Buffer,master:Master){
 if(bytes.length>10*1024*1024)throw Error('SOURCE_LIMIT');
 const employees=masterIndex(master.employees),projects=masterIndex(master.projects);
 const book=new ExcelJS.Workbook();await book.xlsx.load(new Uint8Array(bytes).buffer);
 if(book.worksheets.some(s=>!Object.hasOwn(HEADERS,s.name))||!['Sheet1','Sheet2','Sheet3'].every(n=>book.getWorksheet(n)))throw Error('NORMALIZED_SHEETS_REQUIRED');
 const sourceHash=digest(bytes),rows:Row[]=[],reference:Values[]=[];
 for(const sheet of book.worksheets){
  // PO D07: 과거 프로필은 형식 참고용이며 이관 후보/매핑/개인정보 출력에서 모두 제외한다.
  if(sheet.name==='Profiles2024')continue;
  const headers=HEADERS[sheet.name as keyof typeof HEADERS];if(sheet.rowCount>5001||sheet.columnCount!==headers.length||headers.some((h,i)=>text(sheet.getRow(1).getCell(i+1))!==h))throw Error('NORMALIZED_HEADERS_REQUIRED');
  for(let n=2;n<=sheet.rowCount;n++){
   const cells=headers.map((_,i)=>text(sheet.getRow(n).getCell(i+1)));if(cells.every(c=>c===null))continue;
   const values:Values=Object.fromEntries(headers.map((h,i)=>[h,cells[i]]));if(sheet.name==='Sheet3'){reference.push(values);continue;}
   const row:Row={sheet:sheet.name,row:n,sourceKey:values.source_key,provenance:digest(JSON.stringify([sourceHash,sheet.name,n])),values:{...values},sourceValues:{...values},employeeId:null,projectId:null,reasons:[]};
   if(!row.sourceKey)row.reasons.push('SOURCE_KEY_REQUIRED');
   for(const [prefix,index] of [['employee',employees],['project',projects]] as const){if(!headers.some(h=>h===prefix+'_key'))continue;const entry=index.get(values[prefix+'_key']||'');if(!entry)row.reasons.push(prefix.toUpperCase()+'_UNMAPPED');else if(entry.name!==values[prefix+'_name'])row.reasons.push(prefix.toUpperCase()+'_NAME_CONFLICT');else if(prefix==='employee')row.employeeId=entry.id;else row.projectId=entry.id;}
   for(const key of ['start_date','end_date','first_it_start'])if(key in values)row.values[key]=date(values[key],row.reasons,key.toUpperCase());
   if(row.values.start_date&&row.values.end_date&&row.values.start_date>row.values.end_date)row.reasons.push('DATE_ORDER');
   for(const key of ['contract_amount','person_amount','mm'])if(key in values)row.values[key]=decimal(values[key],row.reasons,key.toUpperCase());
   if('currency' in values&&(!values.currency||!/^[A-Z]{3}$/.test(values.currency))){row.values.currency=null;row.reasons.push('CURRENCY_UNKNOWN_OR_INVALID');}
   if('vat' in values&&!['INCLUDED','EXCLUDED'].includes(values.vat||'')){row.values.vat=null;row.reasons.push('VAT_UNKNOWN');}
   if('month' in values&&(!values.month||!/^\d{4}-(0[1-9]|1[0-2])$/.test(values.month))){row.values.month=null;row.reasons.push('MONTH_UNKNOWN_OR_INVALID');}

   rows.push(row);
  }
 }
 const byKey=new Map<string,Row[]>(),byContent=new Map<string,Row[]>();
 for(const r of rows){if(r.sourceKey){const key=r.sheet+':'+r.sourceKey;byKey.set(key,[...(byKey.get(key)||[]),r]);}const {source_key:ignored,...value}=r.values;void ignored;const key=digest(JSON.stringify([r.sheet,value]));byContent.set(key,[...(byContent.get(key)||[]),r]);}
 for(const group of byKey.values())if(group.length>1)for(const r of group)r.reasons.push('DUPLICATE_SOURCE_KEY');
 for(const group of byContent.values())if(group.length>1)for(const r of group)r.reasons.push('DUPLICATE_CONTENT_REVIEW');
 const projectsRows=rows.filter(r=>r.sheet==='Sheet1'),assignments=rows.filter(r=>r.sheet==='Sheet2'),profiles=rows.filter(r=>r.sheet==='Profiles2024');
 const amounts:Record<string,string>={};for(const r of projectsRows)if(r.values.contract_amount&&r.values.currency)amounts[r.values.currency]=add(amounts[r.values.currency]||'0',r.values.contract_amount);
 const seenReference=new Set<string>();
 const reconciliation=reference.map(ref=>{const key=(ref.metric||'')+':'+(ref.key||'');const duplicate=seenReference.has(key);seenReference.add(key);let actual:string|null=null;
  if(ref.metric==='PROJECT_ROWS'&&!ref.key)actual=String(projectsRows.length);else if(ref.metric==='ASSIGNMENT_ROWS'&&!ref.key)actual=String(assignments.length);else if(ref.metric==='PROFILE_ROWS'&&!ref.key)actual=String(profiles.length);else if(ref.metric==='CONTRACT_AMOUNT'&&ref.key&&/^[A-Z]{3}$/.test(ref.key))actual=amounts[ref.key]??null;
  return {...ref,actual,status:duplicate?'DUPLICATE_REFERENCE':actual===null?'UNSUPPORTED_OR_UNKNOWN':actual===ref.expected?'MATCH':'MISMATCH'};
 });
 return {format:'DXT_SYNTHETIC_PROJECT_PREVIEW_V1',dryRunOnly:true,applyAvailable:false,sourceHash,masterHash:digest(JSON.stringify(master)),rows,reconciliation,summary:{projectRows:projectsRows.length,assignmentRows:assignments.length,profileRows:profiles.length,reviewRows:rows.filter(r=>r.reasons.length).length,knownContractAmountsByCurrency:amounts,unknownContractAmountRows:projectsRows.filter(r=>r.values.contract_amount===null).length},notice:'Past profile migration is excluded by confirmed policy. Sheet3 is validation only. No database writes, inferred amounts, default currency, dates, VAT or M/M calculations.'};
}
