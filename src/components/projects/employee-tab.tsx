import {CareerProfileTab} from '@/components/career/screens';
import { projectData } from '@/lib/projects/data';
export async function EmployeeProjectTab({id,career}:{id:string;career:boolean}) {
 if(career)return <CareerProfileTab employeeId={id}/>;
 const data=await projectData();
 const assignments=data.assignments.filter(a=>a.employee_id===id);
 return <section className="surface"><h2>프로젝트 투입 이력</h2>{assignments.length?<ul className="employee-projects">{assignments.map(a=><li key={a.id}><strong>{data.projects.find(p=>p.id===a.project_id)?.name}</strong><p>{a.start_date} – {a.end_date} · {a.role}</p></li>)}</ul>:<p className="project-note">조회 가능한 투입 이력이 없습니다. 본인 또는 허용된 팀·관리 범위의 정보만 표시합니다.</p>}</section>;
}
