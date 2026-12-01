/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원별 월 경비·증빙·지급 잠금.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: cardLabel, cardValues의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {PaymentCard} from './types';
/** cardLabel: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export const cardLabel=(card:Pick<PaymentCard,'issuer'|'nickname'|'last4'>)=>`${card.issuer} · ${card.nickname} · ${card.last4}`;
/** cardValues: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export function cardValues(value:unknown):{issuer:string;nickname:string;last4:string;active:boolean} {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['issuer','nickname','last4','active'].includes(k)))throw new Error('카드 입력 형식을 확인해 주세요.');
 const v=value as Record<string,unknown>;
 if(['issuer','nickname'].some(k=>typeof v[k]!=='string'||!(v[k] as string).trim()||(v[k] as string).trim().length>50||/[0-9][0-9 -]{11,}[0-9]/.test(v[k] as string))||typeof v.last4!=='string'||!/^\d{4}$/.test(v.last4)||typeof v.active!=='boolean')throw new Error('카드사·별칭과 끝 4자리만 입력해 주세요. 전체 카드번호는 입력하지 마세요.');
 return {issuer:(v.issuer as string).trim(),nickname:(v.nickname as string).trim(),last4:v.last4,active:v.active};
}
