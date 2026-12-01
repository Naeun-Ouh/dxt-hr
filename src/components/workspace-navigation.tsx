/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import Link, {useLinkStatus} from 'next/link';
/** NavigationPending: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
function NavigationPending(){const {pending}=useLinkStatus();return pending?<span role="status" className="navigation-pending" aria-label="화면 이동 중"> ···</span>:null;}
import {usePathname,useSearchParams} from 'next/navigation';
import type {Principal} from '@/lib/permissions';
import {modeFor,workspaceFor,workspacesFor} from '@/lib/workspaces';
/** WorkspaceNavigation: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function WorkspaceNavigation({principal,tabs=false}:{principal:Principal;tabs?:boolean}){
 const path=usePathname(),query=useSearchParams(),mode=modeFor(principal,path,query.get('workspace'));
 const workspaces=workspacesFor(principal,mode),active=workspaceFor(principal,mode,path),management=workspacesFor(principal,'admin');
 if(tabs)return active&&active.links.length>1?<nav className="compact-tabs employee-tabs workspace-tabs" aria-label={`${active.label} 업무 메뉴`}>{active.links.map(l=>{const selected=l.href.split('?')[0]===path;return <Link prefetch={false} key={l.href} href={l.href} aria-current={selected?'page':undefined}>{l.label}<NavigationPending/></Link>;})}</nav>:null;
 return <>{management.length>0&&<nav className="workspace-mode" aria-label="업무 모드"><Link prefetch={false} href="/" aria-current={mode==='employee'?'page':undefined}>내 업무<NavigationPending/></Link><Link prefetch={false} href={management[0].links[0].href} aria-current={mode==='admin'?'page':undefined}>관리 업무<NavigationPending/></Link></nav>}<nav aria-label="주 메뉴">{workspaces.map(w=><Link prefetch={false} className={`nav-link${w.id===active?.id?' active':''}`} aria-current={w.id===active?.id?'page':undefined} key={w.id} href={w.links[0].href}><img className="nav-icon" src={`/figma/${w.icon}.svg`} alt=""/><span>{w.label}</span><NavigationPending/></Link>)}</nav></>;
}
