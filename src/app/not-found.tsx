/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import Link from "next/link";
/** NotFound: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export default function NotFound() { return <main className="login-page"><section className="login-card"><h1>페이지를 찾을 수 없습니다</h1><p>주소를 확인하거나 이용 권한을 관리자에게 문의해 주세요.</p><Link href="/" className="button primary">홈으로 돌아가기</Link></section></main>; }
