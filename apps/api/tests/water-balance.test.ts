import {describe,expect,it} from "vitest";
import {calculateWaterBalance} from "../src/domain/water-balance.js";
import {WaterBalanceReport} from "../src/models/water-balance-report.js";
import {Types} from "mongoose";
describe("WaterWise water balance",()=>{
 it("calculates NRW volume and percentage deterministically",()=>{expect(calculateWaterBalance(1000,760)).toEqual({systemInputM3:1000,authorizedConsumptionM3:760,nonRevenueWaterM3:240,nonRevenueWaterPercent:24});});
 it("rounds volumes and percentages to documented precision",()=>{expect(calculateWaterBalance(123.4567,100.1111)).toEqual({systemInputM3:123.457,authorizedConsumptionM3:100.111,nonRevenueWaterM3:23.346,nonRevenueWaterPercent:18.91});});
 it("rejects zero system input, negative values and consumption above input",()=>{expect(()=>calculateWaterBalance(0,0)).toThrow(RangeError);expect(()=>calculateWaterBalance(100,-1)).toThrow(RangeError);expect(()=>calculateWaterBalance(100,101)).toThrow(RangeError);});
 it("keeps tenant period uniqueness and source meter provenance",()=>{const indexes=WaterBalanceReport.schema.indexes().map(([keys])=>keys);expect(indexes).toContainEqual({organization:1,periodStart:1,periodEnd:1});const report=new WaterBalanceReport({organization:new Types.ObjectId(),periodStart:new Date("2026-01-01"),periodEnd:new Date("2026-02-01"),systemInputMeters:[new Types.ObjectId()],authorizedConsumptionMeters:[new Types.ObjectId()],systemInputM3:100,authorizedConsumptionM3:80,nonRevenueWaterM3:20,nonRevenueWaterPercent:20,inputReadingCount:1,consumptionReadingCount:1,createdBy:new Types.ObjectId()});expect(report.validateSync()).toBeUndefined();});
});
