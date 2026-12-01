/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 react, next/navigation, next/link, @/components/ui/primitives, @/components/ui/workspace, @/lib/certificates/actions.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: CertificateWorkspace의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {PageHeader,Button,DataTable,StatusTag,SummaryStrip,SummaryCard,Alert} from '@/components/ui/primitives';
import {Modal,WorkToolbar,SearchInput,FilterPopover} from '@/components/ui/workspace';
import {certificateAction} from '@/lib/certificates/actions';
import {certificateLabels,type Certificate} from '@/lib/certificates/types';
import {seoulTime} from '@/lib/contracts/types';
/** CertificateWorkspace: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function CertificateWorkspace({rows,admin,people,setting,company}:{rows:Certificate[];admin:boolean;people:{id:string;name:string}[];setting?:{address:string;registration_number:string};company?:{company_name:string;representative_name:string}}){
 const [dialog,setDialog]=useState<'request'|'retirement'|'settings'|Certificate|null>(null),[requestId,setRequestId]=useState(''),[error,setError]=useState(''),[search,setSearch]=useState(''),[status,setStatus]=useState(''),[since,setSince]=useState(''),[pending,start]=useTransition();const router=useRouter();
 const name=(r:Certificate)=>r.snapshot?.name||people.find(p=>p.id===r.employee_id)?.name||'본인';
 const send=(data:FormData)=>start(async()=>{setError('');const result=await certificateAction(data);router.refresh();if(result.error){setError(result.error);if(data.get('action')==='approve'||data.get('action')==='retry')setDialog(null);}else setDialog(null);});
 const rowsShown=rows.filter(r=>(!status||r.status===status)&&(!since||new Date(r.requested_at).toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'})>=since)&&`${name(r)} ${r.purpose}`.toLowerCase().includes(search.toLowerCase())).toReversed();
 return <><PageHeader title={admin?'재직증명서 발급 관리':'내 증명서'} description="요청부터 발급까지 한곳에서 확인합니다. 발급된 문서는 변경되지 않습니다." actions={admin?<><Button onClick={()=>{setRequestId(crypto.randomUUID());setError('');setDialog('retirement');}}>퇴직증명서 요청 등록</Button><Button onClick={()=>setDialog('settings')}>발급 정보 설정</Button></>:<Button variant="primary" onClick={()=>{setRequestId(crypto.randomUUID());setError('');setDialog('request');}}>재직증명서 발급 요청</Button>}/>
 {error&&<Alert tone="error">{error}</Alert>}
 {admin&&!company&&<Alert tone="warning">활성 회사 직인이 없습니다. 회사명·대표자명과 직인을 설정해야 승인 및 발급할 수 있습니다. <Link href="/admin/contracts/seals">회사 직인 설정</Link></Alert>}
 {admin&&<SummaryStrip>{(['REQUESTED','APPROVED','ISSUED'] as const).map(s=><SummaryCard key={s} label={certificateLabels[s]} value={rows.filter(r=>r.status===s).length}/>)}</SummaryStrip>}
 <WorkToolbar><SearchInput label="증명서 검색" placeholder="이름 / 제출처·용도 검색" value={search} onChange={e=>setSearch(e.target.value)}/><FilterPopover count={Number(!!status)+Number(!!since)}><label>상태<select aria-label="증명서 상태" value={status} onChange={e=>setStatus(e.target.value)}><option value="">전체</option>{Object.entries(certificateLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>요청 시작일<input type="date" value={since} onChange={e=>setSince(e.target.value)}/></label></FilterPopover><Button onClick={()=>{setSearch('');setStatus('');setSince('');}}>초기화</Button></WorkToolbar>
 <DataTable head={['직원','제출처 / 용도','요청일','상태','작업']} label="재직증명서 목록">{rowsShown.map(r=><tr key={r.id}><td>{name(r)}</td><td>{r.certificate_type==='RETIREMENT'?'[퇴직] ':''}{r.purpose}</td><td>{seoulTime(r.requested_at)}</td><td><StatusTag status={r.status}>{certificateLabels[r.status]}</StatusTag></td><td><Button size="small" onClick={()=>{setError('');setDialog(r);}}>{admin&&r.status==='REQUESTED'?'검토':'상세'}</Button>{r.status==='ISSUED'&&<a className="button size-small" href={`/api/certificates/${r.id}/pdf`}>PDF 다운로드</a>}</td></tr>)}{!rowsShown.length&&<tr><td colSpan={5}>발급 요청이 없습니다.</td></tr>}</DataTable>
 <Modal open={dialog!==null} onClose={()=>{if(!pending)setDialog(null);}} title={dialog==='retirement'?'퇴직증명서 요청 등록':dialog==='request'?'재직증명서 발급 요청':dialog==='settings'?'증명서 발급 정보':'증명서 요청 상세'}>
 {dialog==='request'||dialog==='retirement'?<form action={send} className="certificate-form"><input type="hidden" name="action" value={dialog==='retirement'?'retirement':'request'}/><input type="hidden" name="id" value={requestId}/>{dialog==='retirement'&&<><label>퇴사 직원<select name="employee_id" required><option value="">선택</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><p>기존 퇴사 상태와 퇴사일을 확인한 직원만 등록됩니다. 퇴사 계정은 활성화하지 않습니다.</p></>}<label>제출처 / 용도<input name="purpose" required maxLength={200}/></label><label>발급 언어<select aria-label="발급 언어" defaultValue="KO"><option value="KO">국문</option></select></label><label>요청 메모<textarea name="note" maxLength={1000}/></label><p className="muted">성명·부서·직책·입사일은 승인 당시 직원 정보로 발급됩니다. 생년월일은 포함하지 않습니다.</p><Button variant="primary" loading={pending}>요청하기</Button></form>:dialog==='settings'?<form action={send} className="certificate-form"><input type="hidden" name="action" value="settings"/><Alert>회사명·대표자명·직인은 기존 회사 직인 관리에서 설정합니다. 활성 직인이 있어야 승인할 수 있습니다.</Alert><Link href="/admin/contracts/seals" className="button">회사 직인 관리</Link><p>회사명: {company?.company_name||'미설정'} · 대표자명: {company?.representative_name||'미설정'}</p><label>회사 주소 (선택)<input name="address" maxLength={300} defaultValue={setting?.address} placeholder="미입력 — PDF에서 생략"/></label><label>사업자등록번호 (선택)<input name="registration" maxLength={30} defaultValue={setting?.registration_number} placeholder="미입력 — PDF에서 생략"/></label><p>확인한 회사 정보만 입력하세요. 빈 항목은 PDF에서 생략합니다.</p><Button variant="primary" loading={pending}>정보 저장</Button></form>:dialog&&<><dl className="profile-facts"><div><dt>직원</dt><dd>{name(dialog)}</dd></div><div><dt>상태</dt><dd>{certificateLabels[dialog.status]}</dd></div><div><dt>제출처 / 용도</dt><dd>{dialog.purpose}</dd></div><div><dt>메모</dt><dd>{dialog.note||'없음'}</dd></div>{dialog.rejection_reason&&<div><dt>반려 사유</dt><dd>{dialog.rejection_reason}</dd></div>}{dialog.reviewed_at&&<div><dt>검토 시각</dt><dd>{seoulTime(dialog.reviewed_at)}</dd></div>}{dialog.issued_at&&<div><dt>발급 시각</dt><dd>{seoulTime(dialog.issued_at)}</dd></div>}</dl>
 {dialog.pdf_sha256&&<p style={{overflowWrap:'anywhere'}}>문서 SHA-256: {dialog.pdf_sha256}</p>}
 {admin&&dialog.status==='REQUESTED'?<form action={send} className="certificate-form"><input type="hidden" name="id" value={dialog.id}/><label>반려 사유<textarea name="reason" maxLength={1000}/></label><div className="certificate-actions"><Button name="action" value="approve" variant="primary" loading={pending} disabled={!company}>승인 및 발급</Button><Button name="action" value="reject" variant="danger" loading={pending}>반려</Button></div></form>:admin&&dialog.status==='APPROVED'?<form action={send}><input type="hidden" name="id" value={dialog.id}/><Button name="action" value="retry" variant="primary" loading={pending}>발급 재시도</Button></form>:!admin&&dialog.status==='REQUESTED'?<form action={send}><input type="hidden" name="id" value={dialog.id}/><Button name="action" value="cancel" loading={pending}>요청 취소</Button></form>:null}
 {dialog.status==='ISSUED'&&<a className="button primary" href={`/api/certificates/${dialog.id}/pdf`}>PDF 다운로드</a>}</>}
 {error&&<Alert tone="error">{error}</Alert>}
 </Modal></>;
}
