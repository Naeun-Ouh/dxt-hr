/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, jszip, saxes, node:path, node:crypto, ../expenses/types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: normalizeEmployeeName, exactAmount, sumExactAmounts, ROUNDING_POLICIES, RoundingPolicy, managementAmount, roundingCandidates, ExpenseSelection의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {SaxesParser} from 'saxes';
import {posix} from 'node:path';
import {createHash} from 'node:crypto';
import type {Purpose} from '../expenses/types';

/** hash: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const hash=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex');
/** normalizeEmployeeName: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export const normalizeEmployeeName=(name:string)=>name.normalize('NFKC').replace(/\s+/gu,'');
type Decimal={units:bigint;scale:number};
/** decimal: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function decimal(value:string):Decimal{
 const match=value.trim().match(/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
 if(!match)throw new Error('INVALID_DECIMAL');
 const exponent=Number(match[4]||0);if(Math.abs(exponent)>100||value.length>200)throw new Error('DECIMAL_RANGE');
 let scale=(match[3]||'').length-exponent;let units=BigInt((match[1]==='-'?'-':'')+match[2]+(match[3]||''));
 if(scale<0){units*=10n**BigInt(-scale);scale=0;}
 return {units,scale};
}
/** format: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function format({units,scale}:Decimal){const negative=units<0n;if(negative)units=-units;const text=units.toString().padStart(scale+1,'0');const value=scale?`${text.slice(0,-scale)}.${text.slice(-scale)}`.replace(/\.?0+$/,''):text;return (negative&&value!=='0'?'-':'')+value;}
/** exactAmount: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function exactAmount(value:string){return format(decimal(value));}
/** sumExactAmounts: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function sumExactAmounts(values:Iterable<string>){let total:Decimal={units:0n,scale:0};for(const value of values){const next=decimal(value),scale=Math.max(next.scale,total.scale);total={units:total.units*10n**BigInt(scale-total.scale)+next.units*10n**BigInt(scale-next.scale),scale};}return format(total);}
export const ROUNDING_POLICIES=['EXACT','HALF_UP','TRUNCATE','CEILING'] as const;
export type RoundingPolicy=typeof ROUNDING_POLICIES[number];
/** Candidate calculation only; no default rounding decision. Exact integer arithmetic. */
/** managementAmount: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function managementAmount(value:string,policy:RoundingPolicy='EXACT'):string|null{
 const {units,scale}=decimal(value),denominator=10n**BigInt(scale);
 if(units<0n||units>1000000000n*denominator||!ROUNDING_POLICIES.includes(policy))return null;
 const quotient=units/denominator,remainder=units%denominator;
 if(policy==='EXACT'&&remainder!==0n)return null;
 return String(quotient+(policy==='HALF_UP'&&remainder*2n>=denominator?1n:policy==='CEILING'&&remainder>0n?1n:0n));
}
/** roundingCandidates: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function roundingCandidates(value:string){return Object.fromEntries(ROUNDING_POLICIES.map(p=>[p,managementAmount(value,p)]));}
const informationalReasons=new Set(['EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED','PROJECT_UNMAPPED','PROJECT_AMBIGUOUS']);
export type ExpenseSelection={sourceHash:string;rows:{sourceKey:string;roundingPolicy?:RoundingPolicy;reimportFromBatch?:string}[]};
/** selectExpenseRecords: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function selectExpenseRecords(parsed:{sourceHash:string;records:SourceRecord[]},selection?:ExpenseSelection){
 if(selection&&(selection.sourceHash!==parsed.sourceHash||!Array.isArray(selection.rows)||!selection.rows.length||new Set(selection.rows.map(r=>r.sourceKey)).size!==selection.rows.length||selection.rows.some(r=>!parsed.records.some(p=>p.sourceRecordKey===r.sourceKey))))throw Error('INVALID_SELECTION');
 const chosen=selection?parsed.records.filter(r=>selection.rows.some(s=>s.sourceKey===r.sourceRecordKey)):parsed.records;
 return chosen.flatMap(r=>{
  const decision=selection?.rows.find(s=>s.sourceKey===r.sourceRecordKey),roundingPolicy=decision?.roundingPolicy||'EXACT';
  if(!ROUNDING_POLICIES.includes(roundingPolicy)||decision?.reimportFromBatch&&!/^[0-9a-f-]{36}$/i.test(decision.reimportFromBatch))throw Error('INVALID_SELECTION');
  const targetAmount=r.originalAmount===null?null:managementAmount(r.originalAmount,roundingPolicy);
  const blocked=r.disposition==='EXCLUDED'||targetAmount===null||r.reviewReasons.some(reason=>!informationalReasons.has(reason)&&reason!=='AMOUNT_POLICY_REQUIRED');
  if(blocked){if(selection)throw Error('UNRESOLVED_SELECTION');return [];}
  return [{...r,targetAmount,roundingPolicy,reimportFromBatch:decision?.reimportFromBatch||null}];
 });
}
/** product: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function product(a:string,b:string){const x=decimal(a),y=decimal(b);return format({units:x.units*y.units,scale:x.scale+y.scale});}
/** amount: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function amount(value:string){try{return exactAmount(value);}catch{return null;}}
const ROLES={ '경비 Raw':'TRANSACTION','파일 대사':'FILE_RECONCILIATION','차량비 상세':'VEHICLE_DETAIL','차량비 대사':'VEHICLE_RECONCILIATION','직원별 월별':'REFERENCE','월별 현황':'REFERENCE','경비 유형':'REFERENCE','오류 및 검토':'REVIEW','Validation 정책':'POLICY','입력 템플릿 제안':'REFERENCE','읽기 안내':'REFERENCE'} as const;
export type SourceSheet={name:string;role:string;rowCount:number;rows:Record<string,string>[]};
export type SourceFile={sourceFile:string;employeeName:string;period:string;status:'INCLUDED'|'EXCLUDED'|'UNKNOWN';originalAmount:string|null;recalculatedAmount:string|null;difference:string|null;reviewReasons:string[]};
export type SourceRecord={sourceRecordKey:string;sourceHash:string;sourceFile:string;sourceSheet:string;sourceRow:number;originalRow:string;claimant:string;employeeId:string|null;projectId:string|null;analysisMonth:string|null;originalDate:string;usageDate:string|null;datePrecision:'DAY'|'MONTH'|'UNKNOWN';merchant:string;description:string;originalAccountCategory:string;originalAmount:string|null;targetAmount:string|null;purpose:Purpose|null;originalPurpose:string;evidenceType:string;paymentMethod:'PERSONAL_CARD'|null;maskedNotes:string;reviewReasons:string[];disposition:'READY'|'HOLD'|'EXCLUDED';duplicateCandidateKey:string};
export type SourceVehicle={sourceRecordKey:string;sourceFile:string;employeeName:string;period:string;sourceSheet:string;sourceRow:string;kind:string;project:string;origin:string;destination:string;oneWayAmount:string|null;tripCount:string|null;originalAmount:string|null;recalculatedAmount:string|null;computedAmount:string|null;linkedRecordKey:string|null;reviewReasons:string[]};
export type SourceDiagnostic={code:string;sheet?:string;row?:number;count?:number};
const required:Record<string,string[]>={ '경비 Raw':['원본 파일','청구자','분석 월','원본 행','원본 사용일','업체','품목','계정과목','청구액','증빙종류','비고(마스킹)','잠정 유형'],'파일 대사':['원본 파일','직원','파일 월','집계 상태','원본 합계','행 재산출','차이','판정'],'차량비 상세':['원본 파일','직원','파일 월','시트','행','구분','프로젝트','출발지','도착지','편도 비용','횟수','원본 금액','재산출'],'차량비 대사':['원본 파일','직원','파일 월','집계 상태','시트','구분','저장된 합계','단가x횟수 재산출','미해석 행','차이']};
/** dateValue: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function dateValue(value:string):Pick<SourceRecord,'usageDate'|'datePrecision'>{
 const m=value.trim().match(/^(\d{4})[-./](\d{1,2})(?:[-./](\d{1,2}))?\.?$/);
 if(!m||Number(m[2])<1||Number(m[2])>12)return {usageDate:null,datePrecision:'UNKNOWN'};
 if(!m[3])return {usageDate:null,datePrecision:'MONTH'};
 const iso=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
 const parsed=new Date(iso+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===iso?{usageDate:iso,datePrecision:'DAY'}:{usageDate:null,datePrecision:'UNKNOWN'};
}
/** month: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function month(value:string){const n=Number(value);if(Number.isInteger(n)&&n>=1&&n<=10)return `2026-${String(n).padStart(2,'0')}`;return /^2026-(0[1-9]|10)$/.test(value)?value:null;}
/** purpose: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function purpose(value:string):Purpose|null{return ({'야근식대':'OVERTIME','회식':'DINING','주유비':'FUEL','전기차 충전':'FUEL','통행료':'TOLL','통행비':'TOLL','택시':'TAXI','기타':'OTHER'} as Record<string,Purpose>)[value]??null;}
/** cellText: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
function cellText(value:ExcelJS.CellValue):string{if(value===null||value===undefined)return '';if(value instanceof Date)return value.toISOString().slice(0,10);if(typeof value==='object'){if('result'in value)return cellText(value.result as ExcelJS.CellValue);if('richText'in value)return value.richText.map(v=>v.text).join('');if('text'in value)return value.text;return '';}return String(value);}

/** resolveExpenseProject: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function resolveExpenseProject(names:readonly string[],projects:readonly {id:string;name:string}[]){
 const normalized=(v:string)=>v.normalize('NFKC').trim().replace(/\s+/gu,' ');
 const requested=[...new Set(names.map(normalized).filter(Boolean))];
 if(!requested.length)return {projectId:null,reviewReasons:[] as string[]};
 if(requested.length!==1)return {projectId:null,reviewReasons:['PROJECT_AMBIGUOUS']};
 const matches=[...new Set(projects.filter(p=>normalized(p.name)===requested[0]).map(p=>p.id))];
 return matches.length===1?{projectId:matches[0],reviewReasons:[]}:{projectId:null,reviewReasons:[matches.length?'PROJECT_AMBIGUOUS':'PROJECT_UNMAPPED']};
}

/** Pure, local parser. Does not create employees, grant approvals or write to a database. */
/** parseExpenseSource: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function parseExpenseSource(bytes:Buffer,master:readonly {id:string;name:string}[]=[],projects:readonly {id:string;name:string}[]=[]){
 if(bytes.length>30*1024*1024)throw new Error('SOURCE_TOO_LARGE');
 const sourceHash=hash(bytes),zip=await JSZip.loadAsync(bytes),numeric=new Map<string,Map<string,string>>();
 let expanded=0;
 for(const entry of Object.values(zip.files)){
  if(entry.dir||!entry.name.endsWith('.xml'))continue;
  let xml=await entry.async('string');expanded+=xml.length;if(expanded>100*1024*1024)throw new Error('SOURCE_TOO_LARGE');
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('UNSUPPORTED_XML');
  // ExcelJS does not accept prefixed SpreadsheetML. Normalize only that namespace,
  // in memory, preserving the bytes/hash of the supplied workbook separately.
  for(const match of xml.matchAll(/xmlns:([\w]+)="http:\/\/schemas.openxmlformats.org\/spreadsheetml\/2006\/main"/g)){
   const prefix=match[1];xml=xml.replace(new RegExp(`(<\\/?)${prefix}:`,'g'),'$1').replace(`xmlns:${prefix}=`, 'xmlns=');
  }
  if(/^xl\/worksheets\/[^/]+\.xml$/.test(entry.name)){
   const values=new Map<string,string>();let address='',type='',inValue=false,raw='';const parser=new SaxesParser();
   parser.on('opentag',tag=>{if(tag.name==='c'){address=String(tag.attributes.r||'');type=String(tag.attributes.t||'');}if(tag.name==='v'){inValue=true;raw='';}});
   parser.on('text',text=>{if(inValue)raw+=text;});parser.on('closetag',tag=>{if(tag.name==='v'){if(address&&(!type||type==='n'))values.set(address,raw);inValue=false;}if(tag.name==='c')address='';});parser.write(xml).close();numeric.set(entry.name,values);
  }
  zip.file(entry.name,xml);
 }
 const relationships=new Map<string,string>(),parts=new Map<string,string>();
 const relXml=await zip.file('xl/_rels/workbook.xml.rels')?.async('string');
 if(!relXml)throw new Error('MISSING_WORKBOOK_RELATIONSHIPS');
 const relParser=new SaxesParser();relParser.on('opentag',tag=>{if(tag.name.split(':').at(-1)==='Relationship'&&String(tag.attributes.Type).endsWith('/worksheet')&&tag.attributes.TargetMode!=='External'){const target=String(tag.attributes.Target);relationships.set(String(tag.attributes.Id),posix.normalize(target.startsWith('/')?target.slice(1):'xl/'+target));}});relParser.write(relXml).close();
 const bookXml=await zip.file('xl/workbook.xml')?.async('string');if(!bookXml)throw new Error('MISSING_WORKBOOK');
 const bookParser=new SaxesParser();bookParser.on('opentag',tag=>{if(tag.name==='sheet'){const part=relationships.get(String(tag.attributes['r:id']));if(part)parts.set(String(tag.attributes.name),part);}});bookParser.write(bookXml).close();
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await zip.generateAsync({type:'nodebuffer'}) as never);
 const diagnostics:SourceDiagnostic[]=[],sheets:SourceSheet[]=[];
 for(const name of Object.keys(ROLES))if(!workbook.getWorksheet(name))throw new Error(`MISSING_SHEET:${name}`);
 for(const sheet of workbook.worksheets){
  const headers=sheet.getRow(1).values as ExcelJS.CellValue[];const labels=headers.slice(1).map(cellText);
  if(new Set(labels.filter(Boolean)).size!==labels.filter(Boolean).length)throw new Error(`DUPLICATE_HEADER:${sheet.name}`);
  if((required[sheet.name]||[]).some(h=>!labels.includes(h)))throw new Error(`INVALID_HEADERS:${sheet.name}`);
  const rows:Record<string,string>[]=[];
  // Resolve the actual OOXML relationship: sheetId need not match the part filename.
  const values=numeric.get(parts.get(sheet.name)||'');
  sheet.eachRow((row,index)=>{if(index===1)return;const result:Record<string,string>={};labels.forEach((label,i)=>{if(label){const cell=row.getCell(i+1);result[label]=cell.value instanceof Date?cellText(cell.value):values?.get(cell.address)??cellText(cell.value);}});if(Object.values(result).some(Boolean))rows.push({...result,__row:String(index)});});
  sheets.push({name:sheet.name,role:ROLES[sheet.name as keyof typeof ROLES]||'UNRECOGNIZED',rowCount:rows.length,rows});
  if(!(sheet.name in ROLES))diagnostics.push({code:'UNRECOGNIZED_SHEET',sheet:sheet.name});
 }
 const rows=(name:string)=>sheets.find(s=>s.name===name)!.rows;
 const files:SourceFile[]=rows('파일 대사').map(r=>({sourceFile:r['원본 파일'],employeeName:r['직원'],period:r['파일 월'],status:r['집계 상태']==='반영'?'INCLUDED':r['집계 상태']==='제외'?'EXCLUDED':'UNKNOWN',originalAmount:amount(r['원본 합계']),recalculatedAmount:amount(r['행 재산출']),difference:amount(r['차이']),reviewReasons:[...(r['집계 상태']==='반영'||r['집계 상태']==='제외'?[]:['FILE_STATUS_UNKNOWN']),...(amount(r['차이'])!=='0'?['FILE_AMOUNT_MISMATCH']:[]),...(/잠정|수정|확인|검토/.test(r['판정'])?['FILE_REVIEW_REQUIRED']:[])]}));
 const fileMap=new Map<string,SourceFile[]>();for(const f of files)fileMap.set(f.sourceFile,[...(fileMap.get(f.sourceFile)||[]),f]);
 const names=new Map<string,{id:string;name:string}[]>();for(const employee of master){const key=normalizeEmployeeName(employee.name);names.set(key,[...(names.get(key)||[]),employee]);}
 const records:SourceRecord[]=rows('경비 Raw').map(r=>{
  const matching=names.get(normalizeEmployeeName(r['청구자']))||[],fileMatches=fileMap.get(r['원본 파일'])||[],file=fileMatches.length===1?fileMatches[0]:null;
  const date=dateValue(r['원본 사용일']),originalAmount=amount(r['청구액']),targetAmount=originalAmount===null?null:managementAmount(originalAmount);
  const mappedPurpose=purpose(r['잠정 유형']),analysisMonth=month(r['분석 월']);
  const reasons=[...(!r['원본 파일']||!r['원본 행']?['SOURCE_IDENTITY_MISSING']:[]),...(!r['업체'].trim()||!r['품목'].trim()||!r['계정과목'].trim()?['REQUIRED_TEXT_MISSING']:[]),...(matching.length===1?[]:[matching.length?'EMPLOYEE_AMBIGUOUS':'EMPLOYEE_UNMAPPED']),...(!file?['FILE_UNRESOLVED']:file.reviewReasons),...(file&&normalizeEmployeeName(file.employeeName)!==normalizeEmployeeName(r['청구자'])?['FILE_EMPLOYEE_MISMATCH']:[]),...(file&&!file.period.split(',').map(v=>month(v.trim())).includes(analysisMonth)?['FILE_PERIOD_MISMATCH']:[]),...(originalAmount===null?['INVALID_AMOUNT']:targetAmount===null?['AMOUNT_POLICY_REQUIRED']:[]),...(date.datePrecision==='DAY'?[]:['DATE_INCOMPLETE']),...(!analysisMonth?['ANALYSIS_MONTH_INVALID']:[]),...(!mappedPurpose?['PURPOSE_AMBIGUOUS']:[]),'EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED'];
  const key=hash(JSON.stringify([r['원본 파일'],'경비 Raw',r['원본 행']]));
  return {sourceRecordKey:key,sourceHash:hash(JSON.stringify(r)),sourceFile:r['원본 파일'],sourceSheet:'경비 Raw',sourceRow:Number(r.__row),originalRow:r['원본 행'],claimant:r['청구자'],employeeId:matching.length===1?matching[0].id:null,projectId:null,analysisMonth,originalDate:r['원본 사용일'],...date,merchant:r['업체'],description:r['품목'],originalAccountCategory:r['계정과목'],originalAmount,targetAmount,purpose:mappedPurpose,originalPurpose:r['잠정 유형'],evidenceType:r['증빙종류'],paymentMethod:r['증빙종류']==='개인카드'?'PERSONAL_CARD':null,maskedNotes:r['비고(마스킹)'],reviewReasons:reasons,disposition:file?.status==='EXCLUDED'?'EXCLUDED':reasons.some(v=>!['EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED'].includes(v))?'HOLD':'READY',duplicateCandidateKey:hash(JSON.stringify([normalizeEmployeeName(r['청구자']),r['원본 사용일'],r['업체'],originalAmount,r['잠정 유형'],r['품목'],r['증빙종류']]))};
 });
 for(const file of files){
  if(file.status!=='INCLUDED')continue;
  const matching=records.filter(r=>r.sourceFile===file.sourceFile);
  if(matching.some(r=>r.originalAmount===null)||file.recalculatedAmount===null||sumExactAmounts(matching.map(r=>r.originalAmount||'0'))!==file.recalculatedAmount)file.reviewReasons.push('FILE_RAW_TOTAL_MISMATCH');
  if(files.some(other=>other.status==='EXCLUDED'&&normalizeEmployeeName(other.employeeName)===normalizeEmployeeName(file.employeeName)&&other.period===file.period))file.reviewReasons.push('FILE_REVISION_SELECTION_PENDING');
  for(const record of matching)for(const reason of file.reviewReasons)if(!record.reviewReasons.includes(reason)){record.reviewReasons.push(reason);if(record.disposition!=='EXCLUDED')record.disposition='HOLD';}
 }
 const keyGroups=new Map<string,SourceRecord[]>(),duplicates=new Map<string,SourceRecord[]>();
 for(const record of records){keyGroups.set(record.sourceRecordKey,[...(keyGroups.get(record.sourceRecordKey)||[]),record]);duplicates.set(record.duplicateCandidateKey,[...(duplicates.get(record.duplicateCandidateKey)||[]),record]);}
 for(const [groups,code]of [[keyGroups,'SOURCE_KEY_DUPLICATE'],[duplicates,'DUPLICATE_CANDIDATE']] as const)for(const group of groups.values())if(group.length>1)for(const r of group){r.reviewReasons.push(code);if(r.disposition!=='EXCLUDED')r.disposition='HOLD';}
 const vehicles:SourceVehicle[]=rows('차량비 상세').map(r=>{const a=amount(r['편도 비용']),b=amount(r['횟수']),originalAmount=amount(r['원본 금액']),recalculatedAmount=amount(r['재산출']),computedAmount=a!==null&&b!==null?product(a,b):null;return {sourceRecordKey:hash(JSON.stringify([r['원본 파일'],r['시트'],r['행'],r['구분']])),sourceFile:r['원본 파일'],employeeName:r['직원'],period:r['파일 월'],sourceSheet:r['시트'],sourceRow:r['행'],kind:r['구분'],project:r['프로젝트'],origin:r['출발지'],destination:r['도착지'],oneWayAmount:a,tripCount:b,originalAmount,recalculatedAmount,computedAmount,linkedRecordKey:null,reviewReasons:computedAmount===null||computedAmount!==originalAmount||computedAmount!==recalculatedAmount?['VEHICLE_AMOUNT_MISMATCH']:[]};});
 const vehicleKeys=new Map<string,number>();for(const vehicle of vehicles)vehicleKeys.set(vehicle.sourceRecordKey,(vehicleKeys.get(vehicle.sourceRecordKey)||0)+1);for(const vehicle of vehicles)if(vehicleKeys.get(vehicle.sourceRecordKey)!>1)vehicle.reviewReasons.push('VEHICLE_SOURCE_DUPLICATE');
 const vehicleGroups=new Map<string,SourceVehicle[]>();for(const v of vehicles){const key=JSON.stringify([v.sourceFile,normalizeEmployeeName(v.employeeName),v.period,v.kind]);vehicleGroups.set(key,[...(vehicleGroups.get(key)||[]),v]);}
 for(const group of vehicleGroups.values()){
  const first=group[0],m=month(first.period),fuel=first.kind==='주유비';
  const candidates=records.filter(r=>r.disposition!=='EXCLUDED'&&r.sourceFile===first.sourceFile&&normalizeEmployeeName(r.claimant)===normalizeEmployeeName(first.employeeName)&&r.analysisMonth===m&&(fuel?['주유비','전기차 충전','주유·차량유지'].includes(r.originalPurpose):['통행료','통행비'].includes(r.originalPurpose)));
  const reconciliation=rows('차량비 대사').filter(r=>r['원본 파일']===first.sourceFile&&r['파일 월']===first.period&&(fuel?r['구분']==='주유/충전':r['구분']==='통행료'));
  const safe=candidates.length===1&&m!==null&&group.every(v=>!v.reviewReasons.length)&&sumExactAmounts(group.map(v=>v.originalAmount!))===candidates[0].originalAmount&&reconciliation.length===1&&reconciliation.every(r=>r['집계 상태']==='반영'&&amount(r['차이'])==='0'&&amount(r['미해석 행'])==='0');
  for(const v of group){if(safe)v.linkedRecordKey=candidates[0].sourceRecordKey;else v.reviewReasons.push('VEHICLE_LINK_REVIEW');}
 }
 for(const record of records){const mapping=resolveExpenseProject(vehicles.filter(v=>v.linkedRecordKey===record.sourceRecordKey).map(v=>v.project),projects);record.projectId=mapping.projectId;record.reviewReasons.push(...mapping.reviewReasons);}
 const total=(filter:(r:SourceRecord)=>boolean)=>sumExactAmounts(records.filter(filter).map(r=>r.originalAmount).filter((v):v is string=>v!==null));
 const grouped=(key:(r:SourceRecord)=>string)=>{const result:Record<string,string>={};for(const r of records){const k=key(r);result[k]=sumExactAmounts([result[k]||'0',r.originalAmount||'0']);}return result;};
 for(const r of records)for(const code of r.reviewReasons)diagnostics.push({code,sheet:r.sourceSheet,row:r.sourceRow});
 return {sourceHash,sheets,records,files,vehicles,diagnostics,totals:{rawRows:records.length,includedFiles:files.filter(f=>f.status==='INCLUDED').length,excludedFiles:files.filter(f=>f.status==='EXCLUDED').length,sourceAmount:total(()=>true),readyAmount:total(r=>r.disposition==='READY'),heldAmount:total(r=>r.disposition==='HOLD'),excludedAmount:total(r=>r.disposition==='EXCLUDED'),invalidAmountRows:records.filter(r=>r.originalAmount===null).length,byEmployee:grouped(r=>r.employeeId||'UNMAPPED:'+hash(normalizeEmployeeName(r.claimant))),byMonth:grouped(r=>r.analysisMonth||'UNKNOWN'),byPurpose:grouped(r=>r.originalPurpose)}};
}
