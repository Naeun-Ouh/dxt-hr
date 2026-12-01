/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import Link from "next/link";
/** Brand: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Brand() {
  return <Link className="brand" href="/" aria-label="DXT People & Operations 홈"><span className="brand-mark">DXT</span><span>People &amp; Operations</span></Link>;
}
