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
