# DXT People & Operations — Delivery Priority

Updated priority reflects current business urgency.

## Completed

1. Phase 1 — Foundation / Auth / Roles / App Shell
2. Phase 2 — Employees / Organization / HR Private
3. Phase 3 — Projects / Assignments / Resource View / Career
4. Phase 5 — Expense Entry / Excel Validation / Admin Export
5. Phase 6 — Assets / Windows Keys / Account Vault
6. Phase 7 — Onboarding / Offboarding / Announcements / Family Events

7. Scope cleanup — Google login preserved; automatic Gmail/cron disabled (Issue #15)
8. Phase 4A — Basic Leave Management (PR #17 merged)

## Active priority

9. Issue #14 — Staging integration: real Google Auth / Supabase RLS / Storage / basic leave / Vercel deployment, with automatic mail and cron disabled
10. Phase 4B — advanced leave rules only after basic leave is stable

## Authentication direction

Google email login remains required for DXT.
Supabase Auth / Google OAuth remains the intended login path.

## Automatic mail scope

Birthday and family-event automatic email delivery are deferred from the current v1 operational scope.

For now:
- do not require Gmail OAuth variables for normal app operation;
- do not schedule or run automatic birthday/family-event mail in the active deployment;
- preserve the existing implementation history/code where practical so it can be re-enabled later;
- do not let dormant mail code complicate Google login.

Family-event registration and board functionality remain.
Birthday data/privacy handling remains.
Only the automatic Gmail delivery workflow is deferred.

## Leave delivery strategy

Implement Leave in two stages.

### Phase 4A — Basic leave first

Must deliver a usable daily workflow:
- own leave balance/ledger summary
- leave request
- Team Leader approve/reject
- Team Leader own leave auto-approval
- same-day request
- past-date request with required reason
- full-day / AM half-day / PM half-day
- employee cannot delete approved leave
- Team Leader/Admin cancellation
- team calendar with reason hidden from peers
- Admin manual leave adjustment with required reason
- row-level ownership and team-scope security

### Phase 4B — advanced rules later

After Phase 4A is stable:
- project-based annual leave carryover
- birthday half-day exception rules
- weekend work → substitute leave
- Korea statutory/company holiday automation
- year-end carryover processing and nudges

## Delivery principles

- usable business workflow before broad feature coverage;
- no invented HR rules;
- HR data authorization enforced at UI + server + DB RLS;
- Figma remains UI source of truth;
- tests must include cross-user/forged-ID negative cases;
- advanced policy automation must not block basic usability.

## 2026-12-01 최신 승인 기준

초기 단계 목록보다 Issue #35와 #67 및 `FEATURE_COMPLETION_MATRIX.md`의 현재 구현/보류 구분을 우선한다. #55 연차 산정 dry-run은 통합 포함 상태이며 실제 지급 자동화가 아니다. #62/#64/#65/#66 기준 원본·Master·Career 독립성·Draft 제한을 유지한다. 전체 구축 후 자료/정책을 `OWNER_DECISIONS.md`에서 한 번에 확인하고 `OWNER_REVIEW_GUIDE.md`로 검수한다. hosted migration/Import/권한 부여/merge/배포는 별도 승인 전 수행하지 않는다.
