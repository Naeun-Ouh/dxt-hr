/**
 * [업무 안내 · Issue #67]
 * 원본 보존과 데이터 이관 후보 검토: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { requireCapability } from '@/lib/auth/access';
import { readRows } from '@/lib/operations/data';
import { MigrationReview } from './workspace';
/** MigrationReviewScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function MigrationReviewScreen(){
 await requireCapability('PRIVATE_HR_ACCESS');
 const people=await readRows<{id:string;name:string;company_email:string}>('employee','id,name,company_email');
 return <MigrationReview people={people}/>;
}
