/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {open,readFile,realpath,stat} from 'node:fs/promises';
import {dirname,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {previewProjectMigration,type Master} from '../src/lib/project-migration/dry-run';

/** run: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function run(){
 const opts:Record<string,string>={};const args=process.argv.slice(2);
 for(let i=0;i<args.length;i+=2){const key=args[i];if(!['--source','--master','--out','--format'].includes(key)||Object.hasOwn(opts,key)||!args[i+1])throw Error('ARGS');opts[key]=args[i+1];}
 if(opts['--format']!=='synthetic-v1'||!opts['--source']||!opts['--master']||!opts['--out'])throw Error('EXPLICIT_SYNTHETIC_FORMAT_REQUIRED');
 const repo=await realpath(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
 const parent=await realpath(dirname(resolve(opts['--out']))),inside=relative(repo,parent);
 if(inside===''||(!inside.startsWith('..'+sep)&&!inside.startsWith('/')))throw Error('PRIVATE_REPORT_OUTSIDE_REPOSITORY_REQUIRED');
 // Also reject other repositories/worktrees: private reports are never source artifacts.
 for(let dir=parent;;dir=dirname(dir)){try{await stat(resolve(dir,'.git'));throw Error('GIT_OUTPUT_BLOCKED');}catch(error){if(!(error instanceof Error)||!('code'in error)||error.code!=='ENOENT')throw error;}if(dirname(dir)===dir)break;}
 if((await stat(opts['--source'])).size>10*1024*1024||(await stat(opts['--master'])).size>2*1024*1024)throw Error('INPUT_LIMIT');
 const master=JSON.parse(await readFile(opts['--master'],'utf8')) as Master;
 const result=await previewProjectMigration(await readFile(opts['--source']),master);
 const file=await open(opts['--out'],'wx',0o600);
 try{await file.writeFile(JSON.stringify(result,null,2)+'\n');}finally{await file.close();}
 process.stdout.write(JSON.stringify({dryRunOnly:true,sourceRows:result.rows.length,reviewRows:result.summary.reviewRows,reconciliationFailures:result.reconciliation.filter(r=>r.status!=='MATCH').length})+'\n');
}
run().catch(()=>{process.stderr.write('Preview stopped. Supply the explicit synthetic format, exact Master mapping, and a new private report path outside Git. No source data was logged or imported.\n');process.exitCode=1;});
