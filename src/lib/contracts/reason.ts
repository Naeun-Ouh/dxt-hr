/**
 * [업무 안내 · Issue #67]
 * 근로계약·본인 서명·회사 직인: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// Reasons may originate from direct authenticated RPC calls. Do not let invalid
// authenticated ciphertext hide the otherwise valid contract/signature evidence.
// Only the optional reason is isolated; body/hash verification remains strict.
/** readContractReason: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function readContractReason(envelope:string,context:string,decrypt:(value:string,context:string)=>string):string{
 try{return decrypt(envelope,context);}catch{return '사유를 확인할 수 없습니다. 담당자 확인이 필요합니다.';}
}
