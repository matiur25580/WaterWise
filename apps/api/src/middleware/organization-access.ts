import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import { Membership, type UtilityRole } from "../models/membership.js";
import { Organization } from "../models/organization.js";
import { ApiError } from "../utils/api-error.js";

declare global {
  namespace Express { interface Request { organizationAccess?: { organizationId: string; role: UtilityRole }; } }
}

const permissions: Record<UtilityRole, string[]> = {
  owner: ["organization:read", "members:read", "members:manage", "assets:read", "assets:manage", "zones:read", "zones:manage", "maintenance:read", "maintenance:manage", "maintenance:assign", "maintenance:update_assigned"],
  utility_administrator: ["organization:read", "members:read", "members:manage", "assets:read", "assets:manage", "zones:read", "zones:manage", "maintenance:read", "maintenance:manage", "maintenance:assign", "maintenance:update_assigned"],
  operations_manager: ["organization:read", "members:read", "assets:read", "assets:manage", "zones:read", "zones:manage", "maintenance:read", "maintenance:manage", "maintenance:assign", "maintenance:update_assigned"],
  field_technician: ["organization:read", "assets:read", "zones:read", "maintenance:read", "maintenance:update_assigned"],
  water_quality_officer: ["organization:read", "assets:read", "zones:read", "maintenance:read"],
  customer_service_agent: ["organization:read", "zones:read"],
  auditor: ["organization:read", "members:read", "assets:read", "zones:read", "maintenance:read"],
  read_only_analyst: ["organization:read", "assets:read", "zones:read", "maintenance:read"]
};

export function requireOrganizationPermission(permission: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawOrganizationId = req.params.organizationId;
      const organizationId = Array.isArray(rawOrganizationId) ? rawOrganizationId[0] : rawOrganizationId;
      if (!req.actor || typeof organizationId !== "string" || !Types.ObjectId.isValid(organizationId)) {
        throw new ApiError(404, "ORGANIZATION_NOT_FOUND", "Organization not found");
      }
      const membership = await Membership.findOne({
        organization: organizationId, user: req.actor.userId, status: "active"
      }).lean();
      if (!membership) throw new ApiError(404, "ORGANIZATION_NOT_FOUND", "Organization not found");
      const organization = await Organization.findOne({ _id: organizationId, status: "active" }).select("_id").lean();
      if (!organization) throw new ApiError(404, "ORGANIZATION_NOT_FOUND", "Organization not found");
      if (!permissions[membership.role].includes(permission)) throw new ApiError(403, "FORBIDDEN", "You do not have permission to perform this action");
      req.organizationAccess = { organizationId, role: membership.role };
      next();
    } catch (error) { next(error); }
  };
}
