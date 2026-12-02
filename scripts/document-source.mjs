/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: Issue #67.
 * 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs, node:path, node:child_process, node:crypto, typescript.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * Issue #67: 직접 관리 소스의 한국어 안내와 비개발자 파일 색인을 만든다.
 * 실행: node scripts/document-source.mjs. 기존 migration/JSON/생성물은 수정하지 않는다.
 * TS/TSX는 주석 전후 컴파일 결과가 달라지면 저장하지 않는다. 업무 로직을 만드는 도구가 아니다.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import ts from 'typescript';
const marker='[업무 안내 · Issue #67]';
const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{encoding:'utf8'}).trim().split('\n'))].sort();
const areas={employees:'직원 기본정보와 별도 보호되는 인사정보',auth:'로그인 신원과 업무 접근권한',projects:'대표자 전용 공식 프로젝트·계약·투입 정보',career:'직원이 작성하는 개인 경력과 프로필',expenses:'직원별 월 경비·증빙·지급 잠금',leave:'휴가 신청·승인·원장·근무일',assets:'장비 보유·인계와 비밀 계정 정보',operations:'입퇴사·공지·경조사 운영',contracts:'근로계약·본인 서명·회사 직인',certificates:'재직·퇴직증명서 요청과 고정 PDF',payroll:'별도 권한으로 보호되는 급여·상여·인상 기록','hr-documents':'직원별 비공개 인사서류','leave-simulation':'출근 근거에 따른 연차 산정 검토 (실제 지급 없음)','leave-benefits':'검토된 대휴·이월의 원장 반영 경계',carryover:'공식 투입 근거에 따른 이월 대상 검토',migration:'원본 보존과 데이터 이관 후보 검토','project-migration':'프로젝트 원본의 이관 후보 검토','my-page':'로그인한 직원의 업무 현황',ui:'DXT Design System v2 공통 화면 표현'};
const policy=p=>/payroll/.test(p)?'#67, #35 (별도 급여 권한·실제 지급 금지)':/career|project/.test(p)?'#63, #35, #67 (공식 투입과 개인 Career 독립)':/expense/.test(p)?'#26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존)':/leave|holiday|carryover/.test(p)?'#4, #35, #67 (원장·출근 근거·미확정 지급 금지)':'#35, #67 및 docs/PERMISSIONS.md';
function area(p){for(const [key,text] of Object.entries(areas))if(p.split('/').includes(key)||p.includes(key))return text;return /permission|route|workspace|shell|proxy/.test(p)?'권한에 따른 메뉴·화면 진입과 공통 작업 공간':'애플리케이션 실행과 통합 검증';}
function role(p){if(p.includes('/migrations/'))return '기존 DB 구조와 변경 이력';if(p.startsWith('tests/'))return '가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.';if(p.includes('/api/'))return 'HTTP 입력을 받아 서버에서 권한과 대상 범위를 검사하고 허용된 응답만 돌려준다.';if(p.includes('/actions')||p.endsWith('/actions.ts'))return '화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.';if(p.includes('/components/'))return '허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.';if(/validation|engine|coverage|experience/.test(p))return '입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.';if(/storage|crypto|encryption/.test(p))return '권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.';if(/data\.ts$/.test(p))return '인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.';if(p.startsWith('scripts/'))return '명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.';return '공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.';}
const compile=(p,s)=>ts.transpileModule(s,{fileName:p,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.Preserve,removeComments:true}}).outputText;
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
let verified=0,changed=0;const rows=[],migrations=[];
for(const p of files){if(!fs.existsSync(p)||!fs.statSync(p).isFile()||p.startsWith('supabase/.temp/'))continue;
 const ext=path.extname(p);const source=/\.(tsx?|mjs|js|py|sh|sql|css|ya?ml|toml)$/.test(p)||['.env.example','.gitignore'].includes(p);let state='설명 색인 (주석 비지원/문서·자산)';
 if(p.startsWith('supabase/migrations/')){const s=fs.readFileSync(p,'utf8');const objects=[...s.matchAll(/(?:create(?: or replace)? (?:table|function|policy|trigger)|alter table)\s+([\w.]+)/gi)].map(x=>x[1]);migrations.push(`### ${p}\n\n- 목적: ${area(p)}. 파일명: ${path.basename(p)}\n- 변경 대상: ${[...new Set(objects)].map(x=>'`'+x+'`').join(', ')}\n- 원본 SHA-256: \`${digest(s)}\`\n- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.\n`);state='SQL 설명 문서 대응 / 원본 보존';}
 else if(p==='next-env.d.ts'||/generated|vendor|package-lock/.test(p)){state='자동생성/외부 관리 — 수정 제외';}
 else if(source){let s=fs.readFileSync(p,'utf8');if(!s.includes(marker)&&p!=='scripts/document-source.mjs'){
 const header=`${marker}\n${area(p)}: ${role(p)}\n관련 정책: ${policy(p)}. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.`;
 let next=s;
 if(/\.(tsx?|mjs|js)$/.test(p)){
  const tree=ts.createSourceFile(p,s,ts.ScriptTarget.Latest,true,p.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);const insertions=[];
  // 업무 함수마다 입력/결과와 변경 영향을 안내한다. 단순 JSX 이벤트·콜백에는 반복 주석을 넣지 않는다.
  for(const n of tree.statements){let names=[];if(ts.isFunctionDeclaration(n)&&n.name)names=[n.name.text];if(ts.isVariableStatement(n))names=n.declarationList.declarations.filter(d=>d.initializer&&(ts.isArrowFunction(d.initializer)||ts.isFunctionExpression(d.initializer))).map(d=>d.name.getText(tree));if(names.length)insertions.push({at:n.getStart(tree),text:`/** ${names.join(', ')}: ${role(p)} 관련 변경은 ${policy(p)} 및 호출부 테스트와 함께 확인한다. */\n`});}
  for(const i of insertions.reverse())next=next.slice(0,i.at)+i.text+next.slice(i.at);
  const h='/**\n * '+header.replaceAll('\n','\n * ')+'\n */\n';next=next.startsWith('#!')?next.replace(/^(#![^\n]*\n)/,'$1'+h):h+next;
  if(compile(p,s)!==compile(p,next))throw Error('주석으로 실행 코드가 바뀜: '+p);verified++;
 }else {
  if(ext==='.py')next=next.replace(/^(\s*)((?:async )?def) (\w+)\(/gm,(_,indent,def,name)=>`${indent}# ${name}: ${role(p)} 입력 오류 시 기존 결과를 확정하지 않는다.\n${indent}${def} ${name}(`);
  const prefix=(['.py','.sh','.yml','.yaml','.toml'].includes(ext)||['.env.example','.gitignore'].includes(p))?'# ':ext==='.sql'?'-- ':null;const h=prefix?header.split('\n').map(l=>prefix+l).join('\n')+'\n':'/* '+header+' */\n';next=next.startsWith('#!')?next.replace(/^(#![^\n]*\n)/,'$1'+h):h+next;}
 fs.writeFileSync(p,next);changed++;}
 state='한국어 업무 주석 적용';}
 // 직접 관리 소스/설정과 예외를 모두 나열하되 대용량 이미지 각각의 설명은 경로로 추적한다.
 if(source||/\.(json|lock|svg|png|jpg|woff2?)$/.test(p)||p.startsWith('.env')||p==='.gitignore')rows.push(`| [${p}](../${p}) | ${area(p)} | ${state} |`);
}
fs.writeFileSync('docs/SOURCE_CODE_MAP.md',`# 비개발자 소스 지도 — Issue #67\n\n화면 → 요청 → 규칙/조회 → 권한 → DB → 테스트 순서로 읽습니다. 코드의 한국어 주석은 권한을 부여하는 문서가 아닙니다.\n\n- 진입: [통합 화면](../src/app/[[...path]]/page.tsx), [메뉴](../src/lib/workspaces.ts), [권한](../src/lib/permissions.ts).\n- 신규 급여: [화면](../src/components/payroll/workspace.tsx) → [저장](../src/lib/payroll/actions.ts) → [규칙](../src/lib/payroll/validation.ts) → [DB](../supabase/migrations/20261201131129_payroll_records.sql) → [검증](../tests/payroll.test.ts).\n- 증명서: [화면](../src/components/certificates/workspace.tsx) → [요청](../src/lib/certificates/actions.ts) → [PDF](../src/lib/certificates/pdf.ts) → [검증](../tests/retirement-certificate.test.ts).\n- 함수는 파일의 한국어 설명에서 이름으로 찾을 수 있습니다. 행 번호는 주석 추가로 변하므로 PR의 최종 파일 링크를 기준으로 확인합니다.\n- 기존 SQL 원본/체크섬과 대상은 [SQL 설명](SQL_MIGRATION_GUIDE.md)에 전수 대응합니다. JSON/lockfile/자동생성/바이너리는 형식과 무결성 보존을 위해 주석을 삽입하지 않습니다.\n\n| 직접 관리 파일 / 예외 | 업무 역할 | 처리 |\n|---|---|---|\n${rows.join('\n')}\n`);
fs.writeFileSync('docs/SQL_MIGRATION_GUIDE.md',`# SQL 원본 설명 및 적용 순서\n\n기존 migration은 이미 적용된 환경의 체크섬을 보존합니다. 이 문서는 전체 파일의 변경 대상을 색인합니다. 읽는 순서: 테이블(저장 항목) → 제약(잘못된 입력 차단) → RLS(행 조회 범위) → RPC(검증된 업무 처리) → 감사 이력. 공개 RPC의 security definer는 권한 검사를 생략할 수 있다는 의미가 아닙니다. 신규 파일도 hosted 적용하지 않았습니다.\n\n${migrations.join('\n')}`);
console.log(JSON.stringify({commentFilesChanged:changed,typescriptSemanticEqualityVerified:verified,indexEntries:rows.length,migrations:migrations.length}));
// 대표 함수의 실제 행 번호를 계산해 비개발자가 같은 PR 파일로 이동할 수 있게 한다.
const symbols=[];
for(const file of files.filter(f=>/\.(ts|tsx)$/.test(f)&&!f.startsWith('tests/')&&f!=='next-env.d.ts')){
 const source=fs.readFileSync(file,'utf8'),tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const entries=tree.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name).slice(0,4).map(n=>{const line=tree.getLineAndCharacterOfPosition(n.getStart(tree)).line+1;return `[${n.name.text}:${line}](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue67-expense-set-money/${encodeURI(file).replaceAll('[','%5B').replaceAll(']','%5D')}#L${line})`;});
 if(entries.length)symbols.push(`- ${file}: ${entries.join(' · ')}`);
}
fs.appendFileSync('docs/SOURCE_CODE_MAP.md','\n## 실제 대표 함수 / 행 번호\n\n'+symbols.join('\n')+'\n');
