/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 원본 보존과 데이터 이관 후보 검토.
 * 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs/promises, node:path, node:child_process, node:crypto, ../src/lib/migration/expense-source.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {readFile,writeFile,realpath,stat} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parseExpenseSource,selectExpenseRecords,roundingCandidates} from '../src/lib/migration/expense-source';
/** hash: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
/** sqlString: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const sqlString=(s:string)=>"'"+s.replaceAll("'","''")+"'";
const args=process.argv.slice(2);const mode=args[0]?.startsWith('--')?'dry-run':args.shift()||'dry-run';
const opts:Record<string,string>={};
for(let i=0;i<args.length;i+=2){if(!args[i]?.startsWith('--')||!args[i+1]||Object.hasOwn(opts,args[i]))throw Error('ARGS');opts[args[i]]=args[i+1];}
/** query: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function query(sql:string){
 const raw=process.env.DXT_LEGACY_DATABASE_URL;if(!raw)throw Error('LOCAL_DB_REQUIRED');
 const u=new URL(raw);if(!['postgres:','postgresql:'].includes(u.protocol)||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||!/^\/dxt_legacy_[a-z0-9_]+$/.test(u.pathname)||u.search||u.hash)throw Error('REMOTE_OR_NONTEST_DATABASE_BLOCKED');
 const inherited=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('PG')));
 const host=u.hostname==='localhost'?'127.0.0.1':u.hostname.replace(/^\[|\]$/g,'');
 const env={...inherited,NODE_ENV:process.env.NODE_ENV,PGHOST:host,PGHOSTADDR:host,PGPORT:u.port||'5432',PGDATABASE:u.pathname.slice(1),PGUSER:decodeURIComponent(u.username)||'postgres',PGPASSWORD:decodeURIComponent(u.password),PGSSLMODE:'disable',PGOPTIONS:'-c statement_timeout=60000 -c lock_timeout=5000'};
 const bin=process.env.DXT_PSQL||'psql';
 // SQL stays in stdin, never shell interpolation or process argument payloads.
 return new Promise<string>((accept,reject)=>{const child=execFile(bin,['-w','-X','-A','-t','-v','ON_ERROR_STOP=1'],{env,maxBuffer:8*1024*1024},(err,out)=>err?reject(Error('DATABASE_OPERATION_FAILED')):accept(out.trim()));child.stdin?.end(sql);});
}
/** checkedQuery: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function checkedQuery(sql:string){
 const marker=await query("select coalesce(shobj_description(oid,'pg_database'),'') from pg_database where datname=current_database();");
 if(marker!=='DXT_DISPOSABLE_LEGACY_TEST_ONLY')throw Error('DISPOSABLE_MARKER_REQUIRED');return query(sql);
}
/** prepareReport: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function prepareReport(){
 const path=opts['--out'];if(!path)throw Error('OUT_REQUIRED');
 const root=await realpath(resolve(__dirname,'..')),parent=await realpath(dirname(resolve(path))),r=relative(root,parent);
 if(!r.startsWith('..')&&!r.startsWith('/'))throw Error('REPORT_MUST_BE_OUTSIDE_REPOSITORY');
 await writeFile(path,'',{flag:'wx',mode:0o600});
}
/** report: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function report(value:unknown){
 await writeFile(opts['--out'],JSON.stringify(value,null,2)+'\n',{mode:0o600});
}
/** main: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function main(){
 if(!['validate','dry-run','apply','verify','rollback','link-project'].includes(mode))throw Error('MODE');
 await prepareReport();
 if(mode==='link-project'){
  const item=opts['--item'],project=opts['--project'];
  if(!item||!project||![item,project].every(v=>/^[0-9a-f-]{36}$/i.test(v))||opts['--confirm-item']!==item||!opts['--reason'])throw Error('MAPPING_APPROVAL_REQUIRED');
  const result=await checkedQuery(`select to_jsonb(public.link_legacy_expense_project(${sqlString(item)}::uuid,${sqlString(project)}::uuid,${sqlString(opts['--reason'])}));`);
  await report({status:JSON.parse(result)});process.stdout.write('Reviewed project mapping completed; private report written.\n');return;
 }
 const batch=opts['--batch'];if(batch&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(batch))throw Error('BATCH_UUID');
 if(mode==='verify'||mode==='rollback'){
  if(!batch)throw Error('BATCH_REQUIRED');
  if(mode==='rollback'&&opts['--confirm-batch']!==batch)throw Error('ROLLBACK_CONFIRMATION_REQUIRED');
  const result=mode==='verify'?await checkedQuery(`select jsonb_build_object('id',id,'rolled_back',rolled_back_at is not null,'matches',case when rolled_back_at is null then target_snapshot=public.expense_migration_snapshot(id) else not exists(select 1 from expense_item i where i.legacy_source->>'batch_id'=b.id::text) end,'expectedRows',jsonb_array_length(manifest)) from expense_migration_batch b where id=${sqlString(batch)}::uuid;`):await checkedQuery(`select to_jsonb(public.rollback_expense_migration(${sqlString(batch)}::uuid));`);
  if(!result)throw Error('UNKNOWN_BATCH');await report(JSON.parse(result));process.stdout.write(mode+' completed; private report written.\n');return;
 }
 if(!opts['--source']||(await stat(opts['--source'])).size>20*1024*1024)throw Error('SOURCE_LIMIT');
 let master:{id:string;name:string}[]=[];
 if(process.env.DXT_LEGACY_DATABASE_URL)master=JSON.parse(await checkedQuery("select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by id),'[]') from employee;"));
 else if(opts['--master'])master=JSON.parse(await readFile(opts['--master'],'utf8'));
 const projects:{id:string;name:string}[]=process.env.DXT_LEGACY_DATABASE_URL?JSON.parse(await checkedQuery("select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by id),'[]') from project;")):opts['--projects']?JSON.parse(await readFile(opts['--projects'],'utf8')):[];
 const parsed=await parseExpenseSource(await readFile(opts['--source']),master,projects);
 const selection=opts['--selection']?JSON.parse(await readFile(opts['--selection'],'utf8')):undefined;
 if(opts['--selection']&&(!selection||typeof selection!=='object'))throw Error('INVALID_SELECTION');
 const records=selectExpenseRecords(parsed,selection).map(r=>({rounding_policy:r.roundingPolicy,reimport_from_batch:r.reimportFromBatch,employee_id:r.employeeId,month:r.analysisMonth?.slice(0,7)+'-01',amount:r.targetAmount,original_amount:r.originalAmount,usage_date:r.usageDate,date_precision:r.datePrecision,original_date:r.originalDate,original_row:r.originalRow,original_purpose:r.originalPurpose,original_claim_period:parsed.files.find(f=>f.sourceFile===r.sourceFile)?.period||null,expense_type:r.purpose,merchant:r.merchant,description:r.description,account_category:r.originalAccountCategory,original_account:r.originalAccountCategory,project_id:r.projectId,notes:r.maskedNotes,source_hash:r.sourceHash,original_evidence:r.evidenceType,original_payment_method:r.paymentMethod,source_key:r.sourceRecordKey,source_file:r.sourceFile,source_sheet:r.sourceSheet,source_row:r.sourceRow,reasons:r.reviewReasons,vehicles:parsed.vehicles.filter(v=>v.linkedRecordKey===r.sourceRecordKey)}));
 const planHash=hash(JSON.stringify({sourceHash:parsed.sourceHash,records}));
 let conflicts:unknown[]=[];
 if(process.env.DXT_LEGACY_DATABASE_URL)conflicts=JSON.parse(await checkedQuery(`select coalesce(jsonb_agg(jsonb_build_object('employee_id',employee_id,'month',usage_month,'claim_id',id)),'[]') from expense_claim where (employee_id,usage_month) in(select (r->>'employee_id')::uuid,(r->>'month')::date from jsonb_array_elements(${sqlString(JSON.stringify(records))}::jsonb) r) and status<>'LEGACY';`));
 let sourceConflicts:unknown[]=[];
 if(process.env.DXT_LEGACY_DATABASE_URL)sourceConflicts=JSON.parse(await checkedQuery(`select coalesce(jsonb_agg(jsonb_build_object('source_key',i.legacy_source->>'source_key','batch_id',i.legacy_source->>'batch_id')),'[]') from expense_item i where i.legacy_source->>'source_key' in(select r->>'source_key' from jsonb_array_elements(${sqlString(JSON.stringify(records))}::jsonb) r) and i.legacy_source->>'batch_id' is distinct from ${batch?sqlString(batch):'null'};`));
 const result={mode,planHash,...parsed,roundingCandidates:parsed.records.filter(r=>r.originalAmount!==null).map(r=>({sourceKey:r.sourceRecordKey,candidates:roundingCandidates(r.originalAmount!)})),target:{count:records.length,records,conflicts,sourceConflicts},applyExecuted:false};
 if(mode==='apply'){
  if(!batch||opts['--approve-plan']!==planHash||!opts['--reason']||!process.env.DXT_LEGACY_DATABASE_URL||!records.length||conflicts.length||sourceConflicts.length)throw Error('APPROVED_RESOLVED_PLAN_REQUIRED');
  await checkedQuery(`select public.apply_expense_migration(${sqlString(batch)}::uuid,${sqlString(parsed.sourceHash)},${sqlString(planHash)},${sqlString(opts['--reason'])},${sqlString(JSON.stringify(records))}::jsonb);`);result.applyExecuted=true;
 }
 await report(result);process.stdout.write(JSON.stringify({mode,planHash,sourceRows:parsed.records.length,readyRows:records.length,conflicts:conflicts.length,applyExecuted:result.applyExecuted})+'\n');
}
main().catch(()=>{process.stderr.write('Migration stopped. Check local disposable target, explicit approval, source/master mapping and a new private report path. No source payloads are logged. Inspect target with verify before retrying.\n');process.exitCode=1;});
