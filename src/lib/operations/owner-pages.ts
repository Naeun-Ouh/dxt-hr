/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type { TaskOwner } from './types';

const TASK_BATCH = 64;
const PAGE_SIZE = 500;
type OwnerPage = (taskIds: string[], from: number, to: number) => Promise<TaskOwner[]>;

// Keep query URLs bounded and retain all owners beyond the provider's row limit.
// The caller supplies only tasks already read under its authenticated RLS scope.
/** loadTaskOwners: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function loadTaskOwners(taskIds: string[], page: OwnerPage): Promise<TaskOwner[]> {
 const ids = [...new Set(taskIds)].sort(), owners: TaskOwner[] = [];
 for (let start = 0; start < ids.length; start += TASK_BATCH) {
  const batch = ids.slice(start, start + TASK_BATCH);
  for (let from = 0;; from += PAGE_SIZE) {
   const rows = await page(batch, from, from + PAGE_SIZE - 1);
   owners.push(...rows);
   if (rows.length < PAGE_SIZE) break;
  }
 }
 return owners;
}
