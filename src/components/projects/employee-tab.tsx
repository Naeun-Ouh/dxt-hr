/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @/components/career/screens, @/lib/projects/data.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: EmployeeProjectTab의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {CareerProfileTab} from '@/components/career/screens';
import { projectData } from '@/lib/projects/data';
/** EmployeeProjectTab: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function EmployeeProjectTab({id,career}:{id:string;career:boolean}) {
 if(career)return <CareerProfileTab employeeId={id}/>;
 const data=await projectData();
 const assignments=data.assignments.filter(a=>a.employee_id===id);
 return <section className="surface"><h2>프로젝트 투입 이력</h2>{assignments.length?<ul className="employee-projects">{assignments.map(a=><li key={a.id}><strong>{data.projects.find(p=>p.id===a.project_id)?.name}</strong><p>{a.start_date} – {a.end_date} · {a.role}</p></li>)}</ul>:<p className="project-note">조회 가능한 투입 이력이 없습니다. 본인 또는 허용된 팀·관리 범위의 정보만 표시합니다.</p>}</section>;
}
