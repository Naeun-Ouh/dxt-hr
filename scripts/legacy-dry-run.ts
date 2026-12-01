/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { readFile, writeFile, stat } from 'node:fs/promises';
import { dryRun, readMapping, readRows, workbookRows } from '../src/lib/migration/dry-run';

/** main: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function main() {
 const [format,source,mappingPath,output,...extra]=process.argv.slice(2);
 if(!['json','xlsx'].includes(format)||!source||!mappingPath||!output||extra.length)throw Error('USAGE');
 if((await stat(source)).size>5*1024*1024||(await stat(mappingPath)).size>1024*1024)throw Error('SIZE');
 const bytes=await readFile(source),mapping=readMapping(JSON.parse(await readFile(mappingPath,'utf8')));
 const input=format==='json'?{rows:readRows(JSON.parse(bytes.toString('utf8'))),diagnostics:[]}:await workbookRows(bytes,mapping);
 const report=dryRun(bytes,input.rows,mapping,input.diagnostics);
 // Exclusive creation: never replace a source/mapping/report or follow an existing symlink.
 await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 process.stdout.write(JSON.stringify({status:report.reviewStatus,...report.counts,errors:report.diagnostics.filter(d=>d.severity==='ERROR').length})+'\n');
 if(report.reviewStatus==='BLOCKED')process.exitCode=2;
}
main().catch(()=>{process.stderr.write('Dry-run failed. Check command, input schema, file limits and a new writable output path. No database changes were made.\n');process.exitCode=1;});
