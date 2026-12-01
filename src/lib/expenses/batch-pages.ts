/**
 * [업무 안내 · Issue #67]
 * 직원별 월 경비·증빙·지급 잠금: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// The caller must supply IDs already selected under its own authorization/RLS scope.
// Bounded URL size and parallelism; each batch retains pagination beyond PostgREST's cap.
/** expenseBatchPages: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function expenseBatchPages<T>(input:string[],page:(ids:string[],from:number,to:number)=>Promise<T[]>):Promise<T[]> {
 const ids=[...new Set(input)].sort(),batches:string[][]=[];
 for(let n=0;n<ids.length;n+=100)batches.push(ids.slice(n,n+100));
 const result:T[]=[];
 for(let n=0;n<batches.length;n+=4){
  const groups=await Promise.all(batches.slice(n,n+4).map(async batch=>{
   const rows:T[]=[];
   for(let from=0;;from+=500){const next=await page(batch,from,from+499);rows.push(...next);if(next.length<500)return rows;}
  }));result.push(...groups.flat());
 }
 return result;
}
