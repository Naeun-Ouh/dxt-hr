/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 권한에 따른 메뉴·화면 진입과 공통 작업 공간.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./permissions.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: AppRoute, ROUTES, resolveRoute, navigationFor, safeReturnPath의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 권한에 따른 메뉴·화면 진입과 공통 작업 공간: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { can, type Capability, type Principal } from "./permissions";
export interface AppRoute {
  path: string;
  title: string;
  capability: Capability;
  group?: string;
  icon: string;
  hideWhen?: Capability;
}
/** employee: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const employee = (path: string, title: string, group?: string, icon = "CircleX"): AppRoute => ({ path, title, group, icon, capability: "EMPLOYEE_ACCESS" });
/** managed: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const managed = (path: string, title: string, capability: Capability, group: string, icon: string): AppRoute => ({ path, title, capability, group, icon });
export const ROUTES: AppRoute[] = [
  managed("/admin/payroll", "급여·상여 기록", "PAYROLL_READ", "관리", "FolderLock"),
  managed("/admin/career", "커리어 관리", "CAREER_PROFILE_READ", "관리", "Users2"),
  {path:"/admin/leave/simulation",title:"연차 산정 검토",capability:"LEAVE_MANAGE",icon:"CalendarCog"},
  {path:"/admin/leave/benefits",title:"대휴·이월 반영 검토",capability:"LEAVE_MANAGE",icon:"CalendarCog"},
  employee("/leave/carryover", "내 이월 검토", "휴가", "CalendarCheck"),
  managed("/admin/leave/carryover", "프로젝트 이월 검토", "LEAVE_MANAGE", "관리", "CalendarCog"),
  managed("/admin/migration-review", "데이터 이관 검토", "PRIVATE_HR_ACCESS", "관리", "FolderLock"),
  managed("/admin/lifecycle", "입퇴사 업무", "ONBOARDING_MANAGE", "관리", "Users"),
  {path:"/admin/lifecycle/[id]",title:"입퇴사 업무 상세",capability:"ONBOARDING_MANAGE",icon:"Users"},
  employee("/certificates/me", "내 증명서", "인사", "FolderLock"),
  managed("/admin/certificates", "재직증명서 발급 관리", "HR_CERTIFICATE_MANAGE", "관리", "FolderLock"),
  {path:"/admin/contracts/seals",title:"회사 직인 관리",capability:"EMPLOYMENT_CONTRACT_MANAGE",icon:"FolderLock"},
  employee("/contracts/me/[id]", "근로계약"),
  {path:"/admin/contracts/[id]",title:"근로계약 상세",capability:"EMPLOYMENT_CONTRACT_MANAGE",icon:"FolderLock"},
  employee("/", "홈", "홈"),
  employee("/me", "마이페이지", "홈", "Users2"),
  employee("/people", "직원", "인사", "Users2"),
  employee("/people/[id]", "직원 프로필"),
  employee("/organization", "조직도", "인사", "ChartNetwork"),
  employee("/career", "커리어", "인사", "ChartNetwork"),
  employee("/contracts/me", "내 계약", "인사", "FolderLock"),
  employee("/career/new", "커리어 작성"),
  employee("/career/[id]/edit", "커리어 수정"),
  {path:"/projects/assignments/[id]",title:"투입 상세",capability:"PROJECT_MANAGE",icon:"FolderLock"},
  managed("/projects/me", "내 프로젝트", "PROJECT_MANAGE", "프로젝트", "FolderLock"),
  managed("/projects/team", "팀 프로젝트 현황", "PROJECT_MANAGE", "프로젝트", "Users3"),
  managed("/admin/resources", "인력 투입 현황", "PROJECT_MANAGE", "프로젝트", "Users3"),
  employee("/leave", "내 휴가", "휴가", "CalendarCheck"),
  employee("/leave/requests/[id]", "휴가 신청 상세"),
  {path:"/admin/leave/[id]",title:"휴가 원장 및 조정",capability:"LEAVE_MANAGE",icon:"CalendarCog"},
  employee("/leave/request", "휴가 신청"),
  employee("/leave/team-calendar", "팀 휴가 캘린더", "휴가", "Calendar"),
  employee("/leave/requests", "휴가 신청 내역", "휴가"),
  employee("/leave/weekend-work", "주말근무 등록"),
  {path:"/leave/weekend-work/approvals",title:"주말근무 검토",capability:"TEAM_LEAVE_APPROVE",icon:"ShieldCheck"},
  managed("/leave/approvals", "휴가 승인", "TEAM_LEAVE_APPROVE", "휴가", "ShieldCheck"),
  employee("/expenses", "경비관리", "경비", "CreditCard"),
  employee("/expenses/new", "경비 등록"),
  employee("/expenses/[id]", "경비 상세"),
  employee("/expenses/items/[id]/edit", "경비 수정"),
  {path:"/admin/expenses/[id]",title:"경비 상세",capability:"EXPENSE_MANAGE",icon:"CreditCard"},
  employee("/expenses/upload", "Excel 업로드"),
  employee("/assets/me", "내 장비", "자산", "Laptop"),
  managed("/admin/assets", "장비 관리", "ASSET_MANAGE", "자산", "Laptop"),
  managed("/admin/windows-licenses", "Windows 라이선스", "WINDOWS_MANAGE", "자산", "KeyRound"),
  managed("/admin/accounts", "계정 관리", "ACCOUNT_MANAGE", "자산", "KeyRound"),
  employee("/announcements", "공지사항", "회사", "Megaphone"),
  employee("/family-events", "경조사", "회사", "Heart"),
  employee("/family-events/new", "경조사 등록"),
  managed("/admin/employees", "직원 관리", "EMPLOYEE_MANAGE", "관리", "UserCog"),
  managed("/admin/contracts", "근로계약 관리", "EMPLOYMENT_CONTRACT_MANAGE", "관리", "FolderLock"),
  managed("/admin/projects", "프로젝트 관리", "PROJECT_MANAGE", "관리", "FolderCog"),
  managed("/admin/leave", "휴가 관리", "LEAVE_MANAGE", "관리", "CalendarCog"),
  managed("/admin/holidays", "근무 캘린더", "HOLIDAY_MANAGE", "관리", "Calendar"),
  managed("/admin/expenses", "경비 관리", "EXPENSE_MANAGE", "관리", "CircleX"),
  managed("/admin/onboarding", "온보딩", "ONBOARDING_MANAGE", "관리", "UserPlus"),
  managed("/admin/offboarding", "퇴사 관리", "OFFBOARDING_MANAGE", "관리", "UserMinus"),
  managed("/admin/settings/birthday-email", "생일 메일 설정", "SETTINGS_MANAGE", "관리", "Settings"),
  { path: "/admin/employees/new", title: "직원 등록", capability: "EMPLOYEE_MANAGE", icon: "UserPlus" },
  { path: "/admin/employees/[id]", title: "직원 상세", capability: "EMPLOYEE_MANAGE", icon: "Users2" },
  { path: "/admin/employees/[id]/edit", title: "직원 수정", capability: "EMPLOYEE_MANAGE", icon: "UserCog" },
  { path: "/admin/employees/[id]/private", title: "HR Private", capability: "PRIVATE_HR_ACCESS", icon: "FolderLock" },
  { path: "/admin/projects/new", title: "프로젝트 등록", capability: "PROJECT_MANAGE", icon: "FolderCog" },
  { path: "/admin/projects/[id]/edit", title: "프로젝트 수정", capability: "PROJECT_MANAGE", icon: "FolderCog" },
  { path: "/admin/projects/[id]", title: "프로젝트 상세", capability: "PROJECT_MANAGE", icon: "FolderCog" },
  { path: "/admin/assets/new", title: "장비 등록", capability: "ASSET_MANAGE", icon: "Laptop" },
  { path: "/admin/assets/[id]", title: "장비 상세", capability: "ASSET_MANAGE", icon: "Laptop" },
  { path: "/admin/windows-licenses/new", title: "라이선스 등록", capability: "WINDOWS_MANAGE", icon: "Laptop" },
  { path: "/admin/windows-licenses/[id]", title: "라이선스 상세", capability: "WINDOWS_MANAGE", icon: "Laptop" },
  { path: "/admin/accounts/new", title: "계정 등록", capability: "ACCOUNT_MANAGE", icon: "Laptop" },
  { path: "/admin/accounts/[id]", title: "계정 상세", capability: "ACCOUNT_MANAGE", icon: "Laptop" },
  { path: "/assets/me/[id]", title: "내 장비", capability: "EMPLOYEE_ACCESS", icon: "Laptop" },
  { path: "/admin/onboarding/new", title: "온보딩 시작", capability: "ONBOARDING_MANAGE", icon: "UserPlus" },
  { path: "/admin/onboarding/[id]", title: "온보딩 상세", capability: "ONBOARDING_MANAGE", icon: "UserPlus" },
  { path: "/admin/offboarding/new", title: "퇴사 등록", capability: "OFFBOARDING_MANAGE", icon: "UserMinus" },
  { path: "/admin/offboarding/[id]", title: "퇴사 상세", capability: "OFFBOARDING_MANAGE", icon: "UserMinus" },
  { path: "/announcements/new", title: "공지 등록", capability: "ANNOUNCEMENT_MANAGE", icon: "Megaphone" },
  { path: "/announcements/[id]/edit", title: "공지 수정", capability: "ANNOUNCEMENT_MANAGE", icon: "Megaphone" },
  employee("/announcements/[id]", "공지사항"),
  employee("/family-events/[id]/edit", "내 경조사 등록"),
  { path: "/family-events/review", title: "대표자 경조사 접수", capability: "FAMILY_EVENT_REVIEW", icon: "Heart" },
  { path: "/family-events/review/[id]", title: "경조사 접수 상세", capability: "FAMILY_EVENT_REVIEW", icon: "Heart" },
];
/** resolveRoute: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function resolveRoute(path: string): AppRoute | undefined {
  const segments = path.split("/");
  return ROUTES.find(route => route.path === path) ?? ROUTES.find(route => {
    const expected = route.path.split("/");
    return expected.length === segments.length && expected.every((segment, i) => segment === "[id]" ? /^[a-zA-Z0-9_-]+$/.test(segments[i]) && segments[i] !== "new" : segment === segments[i]);
  });
}
/** navigationFor: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function navigationFor(principal: Principal): AppRoute[] {
  return ROUTES.filter(route => route.group && can(principal, route.capability) && !(route.hideWhen && can(principal, route.hideWhen)));
}
/** safeReturnPath: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function safeReturnPath(value: unknown): string {
  return typeof value === "string" && resolveRoute(value) ? value : "/";
}
