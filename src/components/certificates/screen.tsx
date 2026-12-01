/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {certificates} from '@/lib/certificates/data';
import {operationPeople,readRows} from '@/lib/operations/data';
import {CertificateWorkspace} from './workspace';
/** CertificateScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function CertificateScreen({admin=false}:{admin?:boolean}){const rows=await certificates(admin);const [people,settings,seals]=await Promise.all([admin?operationPeople():Promise.resolve([]),admin?readRows<{address:string;registration_number:string}>('hr_certificate_setting','address,registration_number',{},'singleton'):Promise.resolve([]),admin?readRows<{company_name:string;representative_name:string}>('company_seal','company_name,representative_name',{active:true,ready:true}):Promise.resolve([])]);const setting=settings[0];return <CertificateWorkspace rows={rows} admin={admin} people={people.map(p=>({id:p.id,name:p.name}))} setting={setting} company={seals[0]}/>;}
