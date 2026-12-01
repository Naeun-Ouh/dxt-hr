/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import "server-only";
import { decryptValue, encryptValue, parseKeyring } from "./encryption";
/** keyring: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const keyring = () => parseKeyring(process.env.HR_ENCRYPTION_KEYS, process.env.HR_ENCRYPTION_ACTIVE_KEY);
/** encryptHr: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const encryptHr = (value: string, context: string) => encryptValue(value, context, keyring());
/** decryptHr: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export const decryptHr = (value: string, context: string) => decryptValue(value, context, keyring());
