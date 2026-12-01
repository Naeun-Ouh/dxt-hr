/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./workspace-navigation, ./ui/navigation-panel, next/link, react, ./brand, @/lib/routes.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Icon, AppShell의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {WorkspaceNavigation} from "./workspace-navigation";
import { NavigationPanel } from "./ui/navigation-panel";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";
import { type AppRoute } from "@/lib/routes";
import { ROLE_LABELS, type Principal } from "@/lib/permissions";
import { signOut } from "@/app/login/actions";
/** Icon: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Icon({ name }: { name: string }) { return <img className="nav-icon" src={`/figma/${name}.svg`} alt="" />; }
/** AppShell: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function AppShell({ principal, route, children }: { principal: Principal; route: AppRoute; children: ReactNode }) {
  return <div className="app-shell">
    <a className="skip-link" href="#main">본문으로 건너뛰기</a>
    <aside className="sidebar"><Brand />
      <NavigationPanel><WorkspaceNavigation principal={principal}/></NavigationPanel>
      <div className="user-card"><img src="/figma/Avatar.svg" alt="" /><div><strong>{principal.name}</strong><div className="role-tags">{principal.roles.map(role => <span key={role} className={role === "TEAM_LEADER" ? "team" : ""}>{ROLE_LABELS[role]}</span>)}</div></div></div>
    </aside>
    <div className="main-view"><header className="top-header">
      <nav aria-label="현재 위치" className="breadcrumbs"><Link href="/">홈</Link>{route.path !== "/" && <><img src="/figma/ChevronRight.svg" alt="" /><span>{route.title}</span></>}</nav>
      <div className="header-profile"><img src="/figma/UserAvatar.svg" alt="" /><span className="profile-badge">{ROLE_LABELS[principal.roles.at(-1)!]}</span><form action={signOut}><button className="text-button" type="submit">로그아웃</button></form></div>
    </header><main className="content-view" id="main" tabIndex={-1}><WorkspaceNavigation principal={principal} tabs/>{children}</main></div>
  </div>;
}
