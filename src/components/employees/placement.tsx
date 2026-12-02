/**
 * [업무 안내 · Issue #67]
 * 직원 기본정보와 별도 보호되는 인사정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 직원 목록의 부서·직책 빠른 수정. 입력: 기존 Employee/Organization Master와 version.
 * 출력: 기존 두 필드만 저장. 계정 역할은 변경하지 않으며 서버·DB 권한/충돌 검사를 거친다.
 * 실패 시 기존 값과 입력을 유지하고 새로고침을 안내한다. 조직 변경은 이후 조회/승인 범위에 영향을 줄 수 있다. */
'use client';
import {useActionState} from 'react';
import {savePlacement} from '@/app/actions/employees';
import type {Employee,Organization,FormState} from '@/lib/employees/types';
/** PlacementCells: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function PlacementCells({person,departments}:{person:Employee;departments:Organization[]}){
 const [state,action,pending]=useActionState(savePlacement.bind(null,person.id),{} as FormState);
 return <td colSpan={2}><form action={action} className="button-row"><input type="hidden" name="version" value={person.version}/><select name="department_id" aria-label={`${person.name} 소속`} defaultValue={person.department_id||''} disabled={pending}><option value="">미배정</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select><select name="title" aria-label={`${person.name} 직책`} defaultValue={person.title} disabled={pending}>{[...new Set(['매니저','팀장','본부장',person.title])].map(v=><option key={v}>{v}</option>)}</select><button className="button small" disabled={pending}>{pending?'저장 중…':'소속·직책 저장'}</button>{state.error&&<small role="alert">{state.error}</small>}{state.fields?.saved&&<small role="status">저장했습니다.</small>}</form></td>;
}
