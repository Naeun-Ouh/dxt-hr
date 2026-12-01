/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, exceljs, node:fs/promises, node:os, node:path.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {mkdtemp,writeFile,readFile,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {HEADERS,previewProjectMigration,type Master} from '../src/lib/project-migration/dry-run';
const master:Master={employees:[{id:'10000000-0000-4000-8000-000000000001',name:'Synthetic employee',sourceKeys:['E1']}],projects:[{id:'20000000-0000-4000-8000-000000000001',name:'Synthetic project',sourceKeys:['P1']}]};
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function fixture(overrides?: (book:ExcelJS.Workbook)=>void){const book=new ExcelJS.Workbook();for(const [name,headers]of Object.entries(HEADERS)){const s=book.addWorksheet(name);s.addRow([...headers]);}
 book.getWorksheet('Sheet1')!.addRow(['T1','P1','Synthetic project','Synthetic customer','','','9007199254740993.25','KRW','']);
 book.getWorksheet('Sheet2')!.addRow(['A1','P1','Synthetic project','E1','Synthetic employee','2026-01-02','','2026-01','','','']);
 book.getWorksheet('Profiles2024')!.addRow(['U1','E1','Synthetic employee','','Synthetic education','','']);
 book.getWorksheet('Sheet3')!.addRow(['PROJECT_ROWS','','1']);book.getWorksheet('Sheet3')!.addRow(['CONTRACT_AMOUNT','KRW','9007199254740993.25']);overrides?.(book);return Buffer.from(await book.xlsx.writeBuffer());}
test('normalized synthetic dry-run preserves nulls, exact decimals, provenance and explicit Master identity; Sheet3 never creates rows',async()=>{
 const bytes=await fixture();const r=await previewProjectMigration(bytes,master);assert.equal(r.rows.length,3);assert.equal(r.applyAvailable,false);assert.equal(r.rows[0].projectId,master.projects[0].id);assert.equal(r.rows[1].employeeId,master.employees[0].id);assert.equal(r.rows[0].values.start_date,null);assert.equal(r.rows[0].values.vat,null);assert.equal(r.rows[1].values.mm,null);assert.equal(r.rows[2].values.first_it_start,null);assert.equal(r.summary.knownContractAmountsByCurrency.KRW,'9007199254740993.25');assert.ok(r.rows[2].reasons.includes('PROFILE_2024_REVIEW_REQUIRED'));assert.ok(r.reconciliation.every(x=>x.status==='MATCH'));assert.equal(r.rows[0].row,2);assert.equal(r.rows[0].provenance,(await previewProjectMigration(bytes,master)).rows[0].provenance);
});
test('name-only/forged key mappings, duplicate source/content, invalid periods and numeric unknowns stay review-only',async()=>{
 const r=await previewProjectMigration(await fixture(b=>{const s=b.getWorksheet('Sheet1')!;s.addRow(s.getRow(2).values);b.getWorksheet('Sheet2')!.getCell('D2').value='UNKNOWN';b.getWorksheet('Sheet2')!.getCell('F2').value='2026-02-30';b.getWorksheet('Sheet2')!.getCell('I2').value='1/2';b.getWorksheet('Profiles2024')!.getCell('C2').value='Different person';b.getWorksheet('Sheet3')!.addRow(['PROJECT_ROWS','','1']);}),master);
 assert.ok(r.rows[0].reasons.includes('DUPLICATE_SOURCE_KEY'));assert.ok(r.rows[0].reasons.includes('DUPLICATE_CONTENT_REVIEW'));const assignment=r.rows.find(x=>x.sheet==='Sheet2')!;assert.equal(assignment.employeeId,null);assert.equal(assignment.values.start_date,null);assert.equal(assignment.sourceValues.start_date,'2026-02-30');assert.equal(assignment.values.mm,null);assert.equal(r.rows.find(x=>x.sheet==='Profiles2024')!.employeeId,null);assert.equal(r.reconciliation[0].status,'MISMATCH');assert.equal(r.reconciliation.at(-1)!.status,'DUPLICATE_REFERENCE');
 await assert.rejects(previewProjectMigration(await fixture(),{...master,employees:[master.employees[0],{...master.employees[0],id:'10000000-0000-4000-8000-000000000002'}]}),/AMBIGUOUS/);
});
test('rejects unverified original layouts, formulas/cached results and numeric cells instead of pretending to parse originals',async()=>{
 await assert.rejects(previewProjectMigration(await fixture(b=>{b.getWorksheet('Sheet1')!.getCell('A1').value='원본 업무 양식';}),master),/HEADERS/);
 await assert.rejects(previewProjectMigration(await fixture(b=>{b.getWorksheet('Sheet1')!.getCell('G2').value={formula:'1+1',result:2};}),master),/TEXT_CELLS/);
 await assert.rejects(previewProjectMigration(await fixture(b=>{b.getWorksheet('Sheet2')!.getCell('I2').value=0.5;}),master),/TEXT_CELLS/);
});
test('CLI from outside repository refuses Git outputs and apply flags; private report is non-overwriting and payload-free on stdout',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dxt-project-preview-'));const script=resolve('scripts/project-migration-preview.ts'),tsx=resolve('node_modules/tsx/dist/loader.mjs');const exec=promisify(execFile);const source=join(dir,'synthetic.xlsx'),mapping=join(dir,'master.json'),out=join(dir,'report.json');
 try{await writeFile(source,await fixture());await writeFile(mapping,JSON.stringify(master));const args=['--import',tsx,script,'--source',source,'--master',mapping,'--format','synthetic-v1'];
 await assert.rejects(exec(process.execPath,[...args,'--out',resolve('docs/private-preview-never-created.json')],{cwd:dir}));
 await assert.rejects(exec(process.execPath,[...args,'--out',out,'--apply','yes'],{cwd:dir}));
 const result=await exec(process.execPath,[...args,'--out',out],{cwd:dir});assert.ok(!result.stdout.includes('Synthetic employee'));assert.ok(!result.stdout.includes('9007199254740993'));assert.equal((await stat(out)).mode&0o777,0o600);assert.equal(JSON.parse(await readFile(out,'utf8')).dryRunOnly,true);await assert.rejects(exec(process.execPath,[...args,'--out',out],{cwd:dir}));
 }finally{await rm(dir,{recursive:true,force:true});}
});
