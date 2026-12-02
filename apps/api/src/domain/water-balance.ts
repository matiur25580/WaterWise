export interface WaterBalanceCalculation {systemInputM3:number;authorizedConsumptionM3:number;nonRevenueWaterM3:number;nonRevenueWaterPercent:number;}
export function calculateWaterBalance(systemInputM3:number,authorizedConsumptionM3:number):WaterBalanceCalculation{
 if(!Number.isFinite(systemInputM3)||!Number.isFinite(authorizedConsumptionM3)||systemInputM3<=0||authorizedConsumptionM3<0)throw new RangeError("Meter volumes must be finite, system input must be positive and authorized consumption cannot be negative");
 if(authorizedConsumptionM3>systemInputM3)throw new RangeError("Authorized consumption cannot exceed measured system input");
 const nonRevenueWaterM3=systemInputM3-authorizedConsumptionM3;
 return {systemInputM3:Number(systemInputM3.toFixed(3)),authorizedConsumptionM3:Number(authorizedConsumptionM3.toFixed(3)),nonRevenueWaterM3:Number(nonRevenueWaterM3.toFixed(3)),nonRevenueWaterPercent:Number((nonRevenueWaterM3/systemInputM3*100).toFixed(2))};
}
