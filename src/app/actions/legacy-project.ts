/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 review_legacy_expense_project.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: reviewLegacyProject의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use server';
import {revalidatePath} from 'next/cache';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient} from '@/lib/employees/data';
import {isUuid} from '@/lib/employees/validation';
/** reviewLegacyProject: 화면의 업무 요청을 받아 검증 후 저장하고 결과 또는 복구 안내를 반환한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function reviewLegacyProject(itemId:string,projectId:string,expected:string|null,reason:string){
 await requireCapability('PROJECT_MANAGE');
 if(!isUuid(itemId)||!isUuid(projectId)||(expected!==null&&!isUuid(expected))||typeof reason!=='string'||!reason.trim()||reason.length>2000)return {error:'프로젝트와 정정 근거를 확인해 주세요.'};
 const {error}=await(await employeeClient()).rpc('review_legacy_expense_project',{p_item:itemId,p_project:projectId,p_expected:expected,p_reason:reason.trim()});
 if(error)return {error:'저장하지 못했습니다. 기존 연결·원본 검토 상태와 권한을 확인하고 새로고침해 주세요.'};
 revalidatePath('/admin/expenses','layout');revalidatePath('/expenses','layout');return {ok:true};
}
