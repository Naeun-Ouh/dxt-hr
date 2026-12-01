/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: DXT Design System v2 공통 화면 표현.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: Button, PageHeader, StatusTone, StatusTag, SectionCard, SummaryCard, DataTable, EmptyState의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * DXT Design System v2 공통 화면 표현: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/** Presentation only. Callers retain authorization and action ownership. */
/** Button: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Button({variant='default', size='default', loading=false, disabled, className='', children, ...props}: ButtonHTMLAttributes<HTMLButtonElement> & {variant?:'primary'|'default'|'text'|'danger';size?:'small'|'default'|'large';loading?:boolean}) {
 return <button {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={`button ${variant} size-${size} ${className}`}>{loading && <span className="button-spinner" aria-hidden="true"/>}{children}</button>;
}
/** PageHeader: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function PageHeader({title,description,actions,children,className=''}:{title:ReactNode;description?:ReactNode;actions?:ReactNode;children?:ReactNode;className?:string}) {
 return <div className={`page-heading heading-row ui-page-header ${className}`}><div>{children}<h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="page-actions">{actions}</div>}</div>;
}
export type StatusTone='neutral'|'info'|'success'|'warning'|'error';
const tones:Record<string,StatusTone>={ACTIVE:'success',IN_USE:'success',APPROVED:'success',COMPLETED:'success',PAID:'success',SENT:'info',VIEWED:'info',SUBMITTED:'info',PROCESSING:'info',READY_TO_SEND:'info',PENDING:'warning',EMPLOYEE_SIGNED:'warning',REPAIR:'warning',WARNING:'warning',ERROR:'error',DECLINED:'error',REJECTED:'error',LOST:'error'};
/** StatusTag: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function StatusTag({status,tone,children}:{status?:string;tone?:StatusTone;children:ReactNode}) {return <span className={`ui-status tone-${tone || tones[status || ''] || 'neutral'}`}>{children}</span>;}
/** SectionCard: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function SectionCard({className='',...props}:HTMLAttributes<HTMLElement>) {return <section {...props} className={`surface ${className}`}/>;}
/** SummaryCard: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function SummaryCard({label,value,unit}:{label:ReactNode;value:ReactNode;unit?:ReactNode}) {return <SectionCard className="ui-summary"><p>{label}</p><strong>{value}</strong>{unit && <span>{unit}</span>}</SectionCard>;}
/** DataTable: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function DataTable({head,children,label}:{head:string[];children:ReactNode;label?:string}) {return <div className="project-table table-scroll ui-table-scroll" tabIndex={0} role="region" aria-label={label || head.join(' · ')}><table><thead><tr>{head.map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;}
/** EmptyState: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function EmptyState({children}:{children:ReactNode}) {return <div className="table-empty">{children}</div>;}
/** Alert: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function Alert({tone='info',title,children}:{tone?:StatusTone;title?:ReactNode;children:ReactNode}) {return <aside className={`ui-alert tone-${tone}`} role={tone==='error'?'alert':undefined}>{title && <strong>{title}</strong>}<div>{children}</div></aside>;}
/** FilterBar: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function FilterBar({className='',...props}:React.ComponentProps<'form'>) {return <form {...props} className={`filter-bar ${className}`}/>;}
/** Control keeps its native label/required/error attributes; IDs are caller-owned. */
/** FormField: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function FormField({label,required,children,hint,error,name}:{label:ReactNode;required?:boolean;children:ReactNode;hint?:ReactNode;error?:ReactNode;name:string}) {
 return <label className="field"><span>{label}{required && <span className="required"> *</span>}</span>{children}{hint && <small id={`${name}-hint`}>{hint}</small>}{error && <small className="field-error" id={`${name}-error`}>{error}</small>}</label>;
}

export const DataGrid = DataTable;
export const KPIStat = SummaryCard;
/** SummaryStrip: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function SummaryStrip({children,label='업무 요약'}:{children:ReactNode;label?:string}) {return <div className="summary-strip" role="group" aria-label={label}>{children}</div>;}
/** URL-backed navigation; caller filters links using existing capabilities. */
/** CompactTabs: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function CompactTabs({children,label}:{children:ReactNode;label:string}) {return <nav className="compact-tabs employee-tabs" aria-label={label}>{children}</nav>;}
