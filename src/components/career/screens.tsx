import {entryText} from '@/lib/career/validation';
/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 next/navigation, @/lib/career/data, @/lib/career/types, @/lib/permissions, @/lib/employees/data, @/components/ui/primitives.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: CareerWorkspaceScreen, CareerAdminScreen, CareerProfileTab의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {notFound} from 'next/navigation';
import {careerWorkspace,careerAdminData} from '@/lib/career/data';
import {elapsedMonths,profileArrays,profileLabels} from '@/lib/career/types';
import {can} from '@/lib/permissions';
import type {SearchParams} from '@/lib/employees/data';
import {PageHeader,SectionCard,EmptyState} from '@/components/ui/primitives';
import {CareerEditor,CareerSelection} from './workspace';
/** CareerWorkspaceScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function CareerWorkspaceScreen({id,create=false}:{id?:string;create?:boolean;query?:SearchParams}){const data=await careerWorkspace();if(!data)return <EmptyState>연결된 직원 정보가 없습니다.</EmptyState>;if(id&&!data.careers.some(c=>c.id===id))notFound();const today=new Date().toISOString().slice(0,10),it=elapsedMonths(data.profile?.first_it_start||null,today),dxt=elapsedMonths(data.person.hire_date,today);return <><PageHeader title="내 커리어 프로필" description="프로젝트 경험과 프로필을 직접 관리합니다. 공식 계약·투입 정보와 독립적입니다."/><SectionCard><strong>{data.person.name} · {data.person.title}</strong><p>DXT 근속: {dxt===null?'확인 필요':`${dxt}개월`} · IT 시작 후 경과: {it===null?'미확인':`${it}개월`} (중단 기간을 제외한 실무 경력 합계가 아닙니다)</p></SectionCard><CareerEditor key={`${data.profile?.version||0}:${data.careers.map(c=>c.version).join(',')}`} records={data.careers} profile={data.profile} projects={data.projects} employeeId={data.person.id} create={create}/><CareerSelection people={[data.person]} profiles={data.profile?[data.profile]:[]} careers={data.careers} projects={data.projects} canExport canManage={false}/></>;}
/** CareerAdminScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function CareerAdminScreen(_props:{query?:SearchParams}){void _props;const data=await careerAdminData();return <><PageHeader title="인력 프로필" description="지정된 조회 권한으로 프로필을 확인합니다. 직원 본인이 작성하며 관리자 대리 수정은 지원하지 않습니다."/><CareerSelection people={data.people} profiles={data.profiles} careers={data.careers} projects={data.projects} canExport={can(data.principal,'CAREER_PROFILE_EXPORT')} canManage={can(data.principal,'CAREER_PROFILE_MANAGE')}/></>;}
/** CareerProfileTab: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function CareerProfileTab({employeeId}:{employeeId:string}){const data=await careerWorkspace(employeeId);if(!data)return null;return <><SectionCard><h2>{data.person.name} 커리어 프로필</h2><p>IT 경력 시작일: {(data.profile?.first_it_precision==='MONTH'?data.profile?.first_it_start?.slice(0,7):data.profile?.first_it_start)||'미확인'}</p>{profileArrays.map(k=><div key={k}><h3>{profileLabels[k]}</h3><p>{data.profile?.[k].map(entryText).join(' · ')||'미기재'}</p></div>)}</SectionCard>{data.careers.map(c=><SectionCard key={c.id}><h3>{c.source_kind==='DXT'?data.projects.find(p=>p.id===c.project_id)?.name||'프로젝트 확인 필요':c.prior_project_name}</h3><p>{(c.date_precision==='MONTH'?c.start_date?.slice(0,7):c.start_date)||'시작일 미확인'} ~ {(c.date_precision==='MONTH'?c.end_date?.slice(0,7):c.end_date)||'종료일 미기재'} · {c.needs_review?'기존 자료 확인 필요':'본인 작성'}</p><p>{c.job_function} · {c.role}</p><p>{c.responsibilities}</p><p>{c.skills.join(' · ')}</p></SectionCard>)}</>;}
