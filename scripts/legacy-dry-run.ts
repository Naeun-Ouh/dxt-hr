/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs/promises, ../src/lib/migration/dry-run.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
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
