/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원 기본정보와 별도 보호되는 인사정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:crypto.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Keyring, parseKeyring, encryptValue, decryptValue의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// Pure crypto primitives. Key configuration is loaded only by the server-only wrapper.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
export interface Keyring { activeId: string; keys: Record<string, Buffer> }
/** parseKeyring: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function parseKeyring(raw: string | undefined, activeId: string | undefined): Keyring {
  if (!raw || !activeId || !/^[A-Za-z0-9_-]{1,40}$/.test(activeId)) throw new Error("HR encryption configuration unavailable");
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid HR keyring");
  const keys: Record<string, Buffer> = {};
  for (const [id, value] of Object.entries(parsed)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || typeof value !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error("Invalid HR keyring");
    const key = Buffer.from(value, "base64");
    if (key.length !== 32) throw new Error("Invalid HR key length");
    keys[id] = key;
  }
  if (!Object.hasOwn(keys, activeId)) throw new Error("Missing active HR key");
  return { activeId, keys };
}
/** encryptValue: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function encryptValue(value: string, context: string, ring: Keyring): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", ring.keys[ring.activeId], iv);
  cipher.setAAD(Buffer.from(`dxt-hr:v1:${ring.activeId}:${context}`));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", ring.activeId, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}
/** decryptValue: 권한 확인된 민감정보와 파일의 보관·복원을 담당한다. 비밀 키와 원문은 로그에 남기지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function decryptValue(envelope: string, context: string, ring: Keyring): string {
  if (!/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$/.test(envelope)) throw new Error("Invalid encrypted HR value");
  const [, keyId, iv, tag, data] = envelope.split(".");
  if (!Object.hasOwn(ring.keys, keyId)) throw new Error("HR decryption key unavailable");
  const decipher = createDecipheriv("aes-256-gcm", ring.keys[keyId], Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(`dxt-hr:v1:${keyId}:${context}`));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
