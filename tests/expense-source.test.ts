/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, exceljs, jszip, ../src/lib/migration/expense-source.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {parseExpenseSource,sumExactAmounts,exactAmount,resolveExpenseProject,managementAmount,roundingCandidates,selectExpenseRecords} from '../src/lib/migration/expense-source';
const headings:Record<string,string[]>={
 '경비 Raw':['원본 파일','청구자','분석 월','원본 행','원본 사용일','업체','품목','계정과목','청구액','증빙종류','비고(마스킹)','잠정 유형'],
 '파일 대사':['원본 파일','직원','파일 월','시트수','집계 상태','원본 합계','행 재산출','차이','행수','판정'],
 '차량비 상세':['원본 파일','직원','파일 월','시트','행','구분','프로젝트','출발지','도착지','편도 비용','횟수','원본 금액','재산출'],
 '차량비 대사':['원본 파일','직원','파일 월','집계 상태','시트','구분','합계 셀','저장된 합계','단가x횟수 재산출','미해석 행','차이'],
 '직원별 월별':['직원','1월'],'월별 현황':['월','청구액'],'경비 유형':['잠정 분류','청구액'],'오류 및 검토':['유형'],'Validation 정책':['ID'],'입력 템플릿 제안':['필드'],'읽기 안내':['항목']};
const master=[{id:'employee-a',name:'익명 가',employment_status:'INACTIVE'}];
/** raw: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const raw=(n=1,amount:string|number='100',date='2026-01-02',file='anonymous.xlsx',kind='기타')=>[file,'익명 가',1,n,date,'합성 업체','합성 항목','기타계정',amount,'개인카드','마스킹 ***',kind];
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function fixture(rows:unknown[][]=[raw()],files:unknown[][]=[['anonymous.xlsx','익명 가','1',1,'반영','100','100','0',1,'정상']],extra:Record<string,unknown[][]>={}){const book=new ExcelJS.Workbook();for(const [name,header]of Object.entries(headings)){const sheet=book.addWorksheet(name);sheet.addRow(header);for(const row of name==='경비 Raw'?rows:name==='파일 대사'?files:extra[name]||[])sheet.addRow(row);}return Buffer.from(await book.xlsx.writeBuffer());}

test('exact Decimal addition preserves fractions/exponents without binary rounding',()=>{
 assert.equal(sumExactAmounts(['0.1','0.2']),'0.3');assert.equal(exactAmount('1.2300e3'),'1230');
 assert.equal(sumExactAmounts(['9007199254740993','0.000000000001']),'9007199254740993.000000000001');
 assert.equal(sumExactAmounts(['-1.02','1.01']),'-0.01');assert.throws(()=>exactAmount('NaN'));
});
test('all eleven sheets classified; inactive exact normalized employee maps; reference totals never become transactions',async()=>{
 const data=await fixture([raw()],undefined,{'월별 현황':[[1,999999]],'직원별 월별':[['익명 가',999999]]});const result=await parseExpenseSource(data,master);
 assert.equal(result.sheets.length,11);assert.equal(result.records.length,1);assert.equal(result.totals.sourceAmount,'100');
 assert.equal(result.records[0].employeeId,'employee-a');assert.equal(result.records[0].paymentMethod,'PERSONAL_CARD');assert.equal(result.records[0].disposition,'READY');
 assert.equal(result.records[0].maskedNotes,'마스킹 ***');assert.equal(result.vehicles.length,0);
 assert.equal(result.records[0].usageDate,'2026-01-02');assert.deepEqual(result.records, (await parseExpenseSource(data,master)).records);
});
test('month precision, unknown dates, fractions, unknown master and ambiguous category are held with original values',async()=>{
 const rows=[raw(1,'1.5','2026.01.'),raw(2,'2','not a date','anonymous.xlsx','식대·회의·접대'),raw(3,'3','2026-02-31'),raw(4,'4','2026-01-99')];const result=await parseExpenseSource(await fixture(rows));
 assert.equal(result.records[0].datePrecision,'MONTH');assert.equal(result.records[0].usageDate,null);assert.equal(result.records[0].originalDate,'2026.01.');assert.equal(result.records[0].targetAmount,null);
 assert.ok(result.records.every(r=>r.disposition==='HOLD'&&r.employeeId===null));assert.equal(result.records[1].purpose,null);assert.equal(result.records[2].datePrecision,'UNKNOWN');
 assert.equal(result.totals.sourceAmount,'10.5');assert.equal(result.totals.heldAmount,'10.5');assert.equal(result.totals.byMonth['2026-11'],undefined);
});
test('normalized name collision never selects one employee; excluded files remain excluded and revisions conflict by stable key',async()=>{
 const bytes=await fixture([raw()]);const result=await parseExpenseSource(bytes,[...master,{id:'employee-b',name:'익명가'}]);assert.equal(result.records[0].employeeId,null);assert.ok(result.records[0].reviewReasons.includes('EMPLOYEE_AMBIGUOUS'));
 const excluded=await parseExpenseSource(await fixture([raw()], [['anonymous.xlsx','익명 가','1',1,'제외','100','100','0',1,'수정본 제외']]),master);assert.equal(excluded.records[0].disposition,'EXCLUDED');assert.equal(excluded.totals.excludedAmount,'100');
 const revised=await parseExpenseSource(await fixture([raw(1,'101')]),master);assert.equal(result.records[0].sourceRecordKey,revised.records[0].sourceRecordKey);assert.notEqual(result.records[0].sourceHash,revised.records[0].sourceHash);
 const duplicate=await parseExpenseSource(await fixture([raw(),raw()]),master);assert.equal(duplicate.records.length,2);assert.ok(duplicate.records.every(r=>r.reviewReasons.includes('SOURCE_KEY_DUPLICATE')&&r.disposition==='HOLD'));
});
test('vehicle details are linked only through unique reconciled parent; never added to claim totals',async()=>{
 const details=[['anonymous.xlsx','익명 가','1','차량',8,'주유비','합성 프로젝트','출발','도착','50','2','100','100'],['anonymous.xlsx','익명 가','1','차량',9,'주유비','합성 프로젝트','출발','도착','100','2','200','200']];
 const reconciliation=[['anonymous.xlsx','익명 가','1','반영','차량','주유/충전','A1','300','300','0','0']];
 const extra={'차량비 상세':details,'차량비 대사':reconciliation};
 const result=await parseExpenseSource(await fixture([raw(1,'300','2026-01-02','anonymous.xlsx','주유비')],undefined,extra),master);
 assert.equal(result.totals.sourceAmount,'300');assert.equal(result.vehicles.length,2);assert.ok(result.vehicles.every(v=>v.linkedRecordKey===result.records[0].sourceRecordKey));
 const ambiguous=await parseExpenseSource(await fixture([raw(1,'100','2026-01-02','anonymous.xlsx','주유비'),raw(2,'200','2026-01-03','anonymous.xlsx','주유비')],undefined,extra),master);assert.ok(ambiguous.vehicles.every(v=>v.linkedRecordKey===null));assert.equal(ambiguous.totals.sourceAmount,'300');
 details[0][11]='99';const mismatch=await parseExpenseSource(await fixture([raw(1,'300','2026-01-02','anonymous.xlsx','주유비')],undefined,extra),master);assert.ok(mismatch.vehicles.every(v=>v.linkedRecordKey===null));
});
test('prefixed SpreadsheetML and numeric XML lexemes survive ExcelJS precision and relationship part naming',async()=>{
 const zip=await JSZip.loadAsync(await fixture([raw(1,123)]));
 let sheet=await zip.file('xl/worksheets/sheet1.xml')!.async('string');sheet=sheet.replace(/(<c r="I2"[^>]*><v>)123(<\/v>)/,'$19007199254740993.123456789012345$2');
 sheet=sheet.replace(/(<\/?)([A-Za-z][\w]*)/g,'$1x:$2').replace('xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"','xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"');
 zip.file('xl/worksheets/sheet99.xml',sheet);zip.remove('xl/worksheets/sheet1.xml');
 const rel=await zip.file('xl/_rels/workbook.xml.rels')!.async('string');zip.file('xl/_rels/workbook.xml.rels',rel.replace('worksheets/sheet1.xml','worksheets/sheet99.xml'));
 const result=await parseExpenseSource(await zip.generateAsync({type:'nodebuffer'}),master);assert.equal(result.records[0].originalAmount,'9007199254740993.123456789012345');assert.equal(result.records[0].targetAmount,null);
});
test('missing required sheets and invalid amount are not silently treated as complete input',async()=>{
 const zip=await JSZip.loadAsync(await fixture());const book=new ExcelJS.Workbook();await book.xlsx.load(await zip.generateAsync({type:'nodebuffer'}) as never);book.removeWorksheet('읽기 안내');await assert.rejects(parseExpenseSource(Buffer.from(await book.xlsx.writeBuffer())),/MISSING_SHEET/);
 const invalid=await parseExpenseSource(await fixture([raw(1,'oops')]),master);assert.ok(invalid.records[0].reviewReasons.includes('INVALID_AMOUNT'));assert.equal(invalid.records[0].disposition,'HOLD');
});

test('multi-month file keeps source grouping and missing months absent; conflicting selected revision stays pending',async()=>{
 const jan=raw(1,'100'),feb=raw(2,'200','2026-02-03');feb[2]=2;
 const files=[['anonymous.xlsx','익명 가','1,2',1,'반영','300','300','0',2,'정상'],['older.xlsx','익명 가','1,2',1,'제외','290','290','0',2,'제외']];
 const result=await parseExpenseSource(await fixture([jan,feb],files),master);assert.deepEqual(result.totals.byMonth,{'2026-01':'100','2026-02':'200'});assert.equal(result.totals.sourceAmount,'300');assert.equal(result.totals.includedFiles,1);assert.equal(result.totals.excludedFiles,1);
 assert.ok(result.records.every(r=>r.reviewReasons.includes('FILE_REVISION_SELECTION_PENDING')));
});
test('actual Excel date cells retain day precision and raw/file reconciliation failures are held',async()=>{
 const row=raw();row[4]=new Date('2026-01-02T00:00:00Z') as never;
 const result=await parseExpenseSource(await fixture([row]),master);assert.equal(result.records[0].usageDate,'2026-01-02');
 const mismatch=await parseExpenseSource(await fixture([raw(1,'101')]),master);assert.ok(mismatch.records[0].reviewReasons.includes('FILE_RAW_TOTAL_MISMATCH'));assert.equal(mismatch.records[0].disposition,'HOLD');
});

test('mismatched file period and duplicate vehicle source rows cannot be auto-linked',async()=>{
 const feb=raw(1,'200','2026-02-01');feb[2]=2;const mismatch=await parseExpenseSource(await fixture([feb]),master);assert.ok(mismatch.records[0].reviewReasons.includes('FILE_PERIOD_MISMATCH'));
 const detail=['anonymous.xlsx','익명 가','1','차량',8,'주유비','합성 프로젝트','출발','도착','50','2','100','100'];
 const result=await parseExpenseSource(await fixture([raw(1,'200','2026-01-02','anonymous.xlsx','주유비')],undefined,{'차량비 상세':[detail,detail],'차량비 대사':[['anonymous.xlsx','익명 가','1','반영','차량','주유/충전','A1','200','200','0','0']]}),master);
 assert.ok(result.vehicles.every(v=>v.linkedRecordKey===null&&v.reviewReasons.includes('VEHICLE_SOURCE_DUPLICATE')));
});

test('target integer range matches the migration database and never rounds into range',async()=>{
 const result=await parseExpenseSource(await fixture([raw(1,'0'),raw(2,'1000000001'),raw(3,'999999999.9')]),master);assert.equal(result.records[0].targetAmount,'0');assert.ok(result.records.slice(1).every(r=>r.targetAmount===null&&r.disposition==='HOLD'));
});

test('projects require a unique exact normalized master name and never infer a general expense project',()=>{
 const projects=[{id:'project-a',name:'합성 프로젝트'}];
 assert.deepEqual(resolveExpenseProject([' 합성  프로젝트 '],projects),{projectId:'project-a',reviewReasons:[]});
 assert.deepEqual(resolveExpenseProject([],projects),{projectId:null,reviewReasons:[]});
 assert.deepEqual(resolveExpenseProject(['미등록'],projects),{projectId:null,reviewReasons:['PROJECT_UNMAPPED']});
 assert.deepEqual(resolveExpenseProject(['합성 프로젝트','다른 프로젝트'],projects),{projectId:null,reviewReasons:['PROJECT_AMBIGUOUS']});
 assert.deepEqual(resolveExpenseProject(['합성 프로젝트'],[...projects,{id:'project-b',name:'합성 프로젝트'}]),{projectId:null,reviewReasons:['PROJECT_AMBIGUOUS']});
});
test('linked vehicle project mapping propagates into held or resolved transaction totals',async()=>{
 const extra={'차량비 상세':[['anonymous.xlsx','익명 가','1','차량',8,'주유비','합성 프로젝트','출발','도착','50','2','100','100']],'차량비 대사':[['anonymous.xlsx','익명 가','1','반영','차량','주유/충전','A1','100','100','0','0']]};
 const bytes=await fixture([raw(1,'100','2026-01-02','anonymous.xlsx','주유비')],undefined,extra);
 const unresolved=await parseExpenseSource(bytes,master);assert.equal(unresolved.records[0].projectId,null);assert.equal(unresolved.totals.readyAmount,'100');assert.ok(unresolved.records[0].reviewReasons.includes('PROJECT_UNMAPPED'));
 const mapped=await parseExpenseSource(bytes,master,[{id:'project-a',name:'합성 프로젝트'}]);assert.equal(mapped.records[0].projectId,'project-a');assert.equal(mapped.totals.readyAmount,'100');
});

test('rounding candidates use exact decimal arithmetic; selection pins workbook/rows/policy without approving other blockers',async()=>{
 assert.deepEqual(roundingCandidates('123.500000000000000001'),{EXACT:null,HALF_UP:'124',TRUNCATE:'123',CEILING:'124'});
 assert.equal(managementAmount('123.499999999999999999','HALF_UP'),'123');
 assert.equal(managementAmount('0'),'0');assert.equal(managementAmount('-1','HALF_UP'),null);
 const bytes=await fixture([raw(1,'1.5')],[['anonymous.xlsx','익명 가','1',1,'반영','1.5','1.5','0',1,'정상']]);
 const parsed=await parseExpenseSource(bytes,master),row={sourceKey:parsed.records[0].sourceRecordKey,roundingPolicy:'HALF_UP' as const};
 assert.equal(selectExpenseRecords(parsed).length,0);
 const selected=selectExpenseRecords(parsed,{sourceHash:parsed.sourceHash,rows:[row]});assert.equal(selected[0].targetAmount,'2');assert.equal(selected[0].originalAmount,'1.5');
 assert.equal(parsed.records[0].targetAmount,null);
 assert.throws(()=>selectExpenseRecords(parsed,{sourceHash:'wrong',rows:[row]}));
 assert.throws(()=>selectExpenseRecords(parsed,{sourceHash:parsed.sourceHash,rows:[row,row]}));
 assert.throws(()=>selectExpenseRecords(parsed,{sourceHash:parsed.sourceHash,rows:[{...row,sourceKey:'missing'}]}));
 for(const reason of ['FILE_REVISION_SELECTION_PENDING','EMPLOYEE_UNMAPPED','FILE_REVIEW_REQUIRED']){
  const held={...parsed,records:parsed.records.map(r=>({...r,reviewReasons:[...r.reviewReasons,reason]}))};
  assert.throws(()=>selectExpenseRecords(held,{sourceHash:parsed.sourceHash,rows:[row]}));
 }
});
