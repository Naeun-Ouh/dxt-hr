/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: LifecycleTask, lifecycleReadiness, loadLifecycleTasks의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {OperationCase,OperationTask} from './types';
export type LifecycleTask=Pick<OperationTask,'id'|'case_id'|'type'|'status'>;
/** lifecycleReadiness: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function lifecycleReadiness(record:OperationCase,tasks:LifecycleTask[],today:string){
 if(record.completed_at)return {label:'처리 완료',remaining:0,checks:[] as string[]};
 const remaining=tasks.filter(t=>t.case_id===record.id&&!['DONE','NOT_APPLICABLE'].includes(t.status)).length;
 const checks:string[]=[];if(remaining)checks.push(`체크리스트 ${remaining}건`);
 if(record.kind==='offboarding'){if(!record.resignation_date)checks.push('퇴사일 입력');else if(record.resignation_date>today)checks.push('퇴사일 도래 전');if(!record.document_received)checks.push('사직서 수령');if(!record.unused_leave_checked)checks.push('미사용 휴가 확인');}
 return {label:checks.length?'확인 필요':'완료 검토 가능',remaining,checks};
}
// Bound PostgREST IN filters and page within each batch; the adapter orders by unique task ID.
/** loadLifecycleTasks: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function loadLifecycleTasks(caseIds:string[],page:(ids:string[],from:number,to:number)=>Promise<LifecycleTask[]>){
 const result:LifecycleTask[]=[],unique=[...new Set(caseIds)];
 for(let offset=0;offset<unique.length;offset+=64){const ids=unique.slice(offset,offset+64);for(let from=0;;from+=500){const rows=await page(ids,from,from+499);result.push(...rows);if(rows.length<500)break;}}
 return result;
}
