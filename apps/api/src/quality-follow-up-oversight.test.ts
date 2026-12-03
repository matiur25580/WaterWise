import {describe,expect,it} from "vitest";
import {summarizeQualityFollowUps} from "./quality-follow-up-oversight.js";
describe("quality follow-up oversight",()=>{
 it("summarizes review queues and stale pending records",()=>expect(summarizeQualityFollowUps([{_id:"submitted",count:3},{_id:"accepted",count:2},{_id:"rework_required",count:1}],2,"2026-11-20T00:00:00Z",new Date("2026-12-01T00:00:00Z"))).toEqual({asOf:"2026-12-01T00:00:00.000Z",total:6,submitted:3,accepted:2,reworkRequired:1,staleSubmitted:2,oldestPendingAt:"2026-11-20T00:00:00.000Z"}));
 it("caps stale pending count at submitted records",()=>expect(summarizeQualityFollowUps([{_id:"submitted",count:1}],9,null).staleSubmitted).toBe(1));
});
