export type FollowUpStatusCount={_id:string;count:number};
export function summarizeQualityFollowUps(groups:FollowUpStatusCount[],staleSubmitted:number,oldestPendingAt:Date|string|null,asOf=new Date()){
 const counts=Object.fromEntries(groups.map(({_id,count})=>[_id,Math.max(0,Math.trunc(count))]));
 const submitted=counts.submitted||0,accepted=counts.accepted||0,reworkRequired=counts.rework_required||0;
 return {asOf:asOf.toISOString(),total:submitted+accepted+reworkRequired,submitted,accepted,reworkRequired,staleSubmitted:Math.min(submitted,Math.max(0,Math.trunc(staleSubmitted))),oldestPendingAt:oldestPendingAt?new Date(oldestPendingAt).toISOString():null};
}
