import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import { Membership, type UtilityRole } from "../models/membership.js";
import { Organization } from "../models/organization.js";
import { ApiError } from "../utils/api-error.js";

declare global { namespace Express { interface Request { organizationAccess?: { organizationId: string; role: UtilityRole }; } } }

const permissions: Record<UtilityRole, string[]> = {
 owner:["organization:read","members:read","members:manage","assets:read","assets:manage","zones:read","zones:manage","maintenance:read","maintenance:manage","maintenance:assign","maintenance:update_assigned","quality:read","quality:manage","meter_readings:read","meter_readings:manage","leaks:read","leaks:report","leaks:manage","leaks:assign","leaks:update_assigned","water_loss:read","water_loss:manage","service_interruption:read","service_interruption:manage"],
 utility_administrator:["organization:read","members:read","members:manage","assets:read","assets:manage","zones:read","zones:manage","maintenance:read","maintenance:manage","maintenance:assign","maintenance:update_assigned","quality:read","quality:manage","meter_readings:read","meter_readings:manage","leaks:read","leaks:report","leaks:manage","leaks:assign","leaks:update_assigned","water_loss:read","water_loss:manage","service_interruption:read","service_interruption:manage"],
 operations_manager:["organization:read","members:read","assets:read","assets:manage","zones:read","zones:manage","maintenance:read","maintenance:manage","maintenance:assign","maintenance:update_assigned","quality:read","quality:manage","meter_readings:read","meter_readings:manage","leaks:read","leaks:report","leaks:manage","leaks:assign","leaks:update_assigned","water_loss:read","water_loss:manage","service_interruption:read","service_interruption:manage"],
 field_technician:["organization:read","assets:read","zones:read","maintenance:read","maintenance:update_assigned","meter_readings:read","meter_readings:manage","leaks:read","leaks:report","leaks:update_assigned","water_loss:read","service_interruption:read"],
 water_quality_officer:["organization:read","assets:read","zones:read","maintenance:read","quality:read","quality:manage","meter_readings:read","leaks:read","leaks:report","water_loss:read","service_interruption:read"],
 customer_service_agent:["organization:read","zones:read","meter_readings:read","leaks:read","water_loss:read","service_interruption:read"],
 auditor:["organization:read","members:read","assets:read","zones:read","maintenance:read","quality:read","meter_readings:read","leaks:read","water_loss:read","service_interruption:read"],
 read_only_analyst:["organization:read","assets:read","zones:read","maintenance:read","quality:read","meter_readings:read","leaks:read","water_loss:read","service_interruption:read"]
};
export function requireOrganizationPermission(permission:string){
 return async(req:Request,_res:Response,next:NextFunction):Promise<void>=>{try{
  const raw=req.params.organizationId,organizationId=Array.isArray(raw)?raw[0]:raw;
  if(!req.actor||typeof organizationId!=="string"||!Types.ObjectId.isValid(organizationId))throw new ApiError(404,"ORGANIZATION_NOT_FOUND","Organization not found");
  const membership=await Membership.findOne({organization:organizationId,user:req.actor.userId,status:"active"}).lean();
  if(!membership)throw new ApiError(404,"ORGANIZATION_NOT_FOUND","Organization not found");
  const organization=await Organization.findOne({_id:organizationId,status:"active"}).select("_id").lean();
  if(!organization)throw new ApiError(404,"ORGANIZATION_NOT_FOUND","Organization not found");
  if(!permissions[membership.role].includes(permission))throw new ApiError(403,"FORBIDDEN","You do not have permission to perform this action");
  req.organizationAccess={organizationId,role:membership.role};next();
 }catch(error){next(error);}};
}
