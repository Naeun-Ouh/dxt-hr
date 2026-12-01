/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/brand, @/lib/auth/config, @/lib/routes, ./actions.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { Brand } from "@/components/brand";
import { authConfig } from "@/lib/auth/config";
import { safeReturnPath } from "@/lib/routes";
import { signIn, signOut } from "./actions";
/** Login: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const configured = Boolean(authConfig());
  return <main className="login-page"><section className="login-card">
    <Brand /><h1>함께 일하는 곳, DXT</h1><p>회사 Google 계정으로 로그인해 주세요.</p>
    <p className="login-note">등록된 재직자만 이용할 수 있습니다. 접근이 되지 않으면 관리자에게 문의해 주세요.</p>
    {query.error && <p role="alert" className="notice">{query.error === "signout" ? "로그아웃하지 못했습니다. 다시 시도해 주세요." : "로그인하지 못했습니다. 다시 시도해 주세요."}</p>}
    {configured ? <form action={signIn}><input type="hidden" name="next" value={safeReturnPath(query.next)} /><button className="button primary" type="submit">Google 계정으로 로그인</button></form> : <p role="status" className="notice">로그인 연결을 준비하고 있습니다. 관리자에게 문의해 주세요.</p>}
    {configured && <form action={signOut}><button className="text-button" type="submit">현재 계정 로그아웃</button></form>}
  </section></main>;
}
