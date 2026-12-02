/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, ./commercial.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: commercialWorkbook, previewCommercialWorkbook의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {MONEY_EXCEL_FORMAT} from '../money';
import ExcelJS from 'exceljs';
import {validateCommercial,type ContractRow,type MonthRow} from './commercial';
const contractHeaders=['계약 ID','버전','계약명','계약일','금액','통화','VAT','확인 상태','근거','계약 시작일','계약 종료일'];
const monthHeaders=['행 ID','버전','투입 ID','귀속월','M/M','인별 계약금액','통화','VAT','근거'];
/** commercialWorkbook: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function commercialWorkbook(contracts:ContractRow[],months:MonthRow[],assignments:{id:string;label:string}[]){
 const book=new ExcelJS.Workbook();book.creator='DXT';
 const cs=book.addWorksheet('계약'),ms=book.addWorksheet('월별 투입'),ref=book.addWorksheet('투입 선택');
 cs.addRow(contractHeaders);ms.addRow(monthHeaders);ref.addRow(['투입 ID','직원 · 역할 · 기간']);
 contracts.forEach(c=>cs.addRow([c.id,c.version,c.title,c.contract_date,c.amount===null?null:Number(c.amount),c.currency,c.vat,c.verification,c.reference,c.start_date,c.end_date]));
 months.forEach(m=>ms.addRow([m.id,m.version,m.assignment_id,m.month,m.mm,m.amount===null?null:Number(m.amount),m.currency,m.vat,m.reference]));
 cs.getColumn(5).numFmt=MONEY_EXCEL_FORMAT;ms.getColumn(6).numFmt=MONEY_EXCEL_FORMAT;
 assignments.forEach(a=>ref.addRow([a.id,a.label]));
 const guide=book.addWorksheet('안내');guide.addRows([['신규 행은 ID를 비워 두고 버전 0을 입력합니다. 기존 ID·버전·투입·귀속월을 바꾸지 마세요.'],['금액/M/M은 직접 입력합니다. 빈 값은 미확정이며 0과 구분합니다. 자동 계산하지 않습니다.'],['신규 계약금액은 KRW 원 단위 정수이며 금액 입력 시 VAT를 확인합니다. 기존 소수·미확정 값은 보존합니다.'],['VAT: UNKNOWN / INCLUDED / EXCLUDED / EXEMPT'],['확인 상태: UNKNOWN / VERIFIED / HISTORICAL. VERIFIED는 금액·VAT·근거가 필요합니다.'],['계약일 YYYY-MM-DD, 귀속월 YYYY-MM-01. 계약일 미확정은 빈칸으로 둡니다.'],['템플릿의 투입 선택 시트에서 정확한 투입 ID를 복사하세요. 이름으로 추정 연결하지 않습니다.']]);
 for(const s of book.worksheets){s.views=[{state:'frozen',ySplit:1}];s.getRow(1).font={bold:true};s.columns.forEach(c=>c.width=24);}
 return Buffer.from(await book.xlsx.writeBuffer());
}
/** previewCommercialWorkbook: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function previewCommercialWorkbook(bytes:Buffer,newId:()=>string){
 if(bytes.length>2*1024*1024)throw new Error('Excel은 2MB 이하로 선택해 주세요.');
 const book=new ExcelJS.Workbook();await book.xlsx.load(bytes as never);
 const cs=book.getWorksheet('계약'),ms=book.getWorksheet('월별 투입');if(!cs||!ms||cs.rowCount>201||ms.rowCount>501)throw new Error('계약/월별 투입 시트와 행 수를 확인해 주세요.');
 function rows(sheet:ExcelJS.Worksheet,headers:string[]){if(headers.some((h,i)=>sheet.getRow(1).getCell(i+1).text!==h))throw new Error('공식 템플릿의 열 순서를 유지해 주세요.');const values:string[][]=[];sheet.eachRow((row,n)=>{if(n===1)return;const cells=headers.map((_,i)=>{const v=row.getCell(i+1).value;if(v===null)return '';if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v==='number'||typeof v==='string')return String(v);throw new Error(`${n}행: 수식/링크 대신 확정된 값을 입력해 주세요.`);});if(cells.some(Boolean))values.push(cells);});return values;}
 const contracts=rows(cs,cs.getRow(1).getCell(10).text?contractHeaders:contractHeaders.slice(0,9)).map(r=>({id:r[0]||newId(),version:r[1]===''?0:Number(r[1]),title:r[2],contract_date:r[3]||null,amount:r[4]||null,currency:r[5]||null,vat:r[6]||'UNKNOWN',verification:r[7]||'UNKNOWN',reference:r[8]||null,...(r[9]?{start_date:r[9]}:{}),...(r[10]?{end_date:r[10]}:{})}));
 const months=rows(ms,monthHeaders).map(r=>({id:r[0]||newId(),version:r[1]===''?0:Number(r[1]),assignment_id:r[2],month:r[3],mm:r[4]||null,amount:r[5]||null,currency:r[6]||null,vat:r[7]||'UNKNOWN',reference:r[8]||null}));
 return validateCommercial(contracts,months);
}
