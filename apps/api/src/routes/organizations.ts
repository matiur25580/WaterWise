import { Router } from "express";
import { z } from "zod";
import { Types } from "mongoose";
import { Organization } from "../models/organization.js";
import { Membership, utilityRoles } from "../models/membership.js";
import { User } from "../models/user.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireOrganizationPermission } from "../middleware/organization-access.js";
import { ApiError } from "../utils/api-error.js";

export const organizationRouter = Router();
organizationRouter.use(authenticate);

const createSchema = z.object({ name: z.string().trim().min(2).max(120) });
const memberSchema = z.object({ email: z.string().email().transform(value => value.trim().toLowerCase()), role: z.enum(utilityRoles).refine(role => role !== "owner") });

organizationRouter.post("/", async (req, res, next) => {
  try {
    const { name } = createSchema.parse(req.body);
    const slugBase = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "utility";
    const slug = slugBase + "-" + new Types.ObjectId().toString().slice(-6);
    const organization = await Organization.create({ name, slug });
    await Membership.create({ user: req.actor!.userId, organization: organization.id, role: "owner", status: "active" });
    res.status(201).json({ data: { organization: { id: organization.id, name: organization.name, slug: organization.slug }, role: "owner" } });
  } catch (error) { next(error); }
});

organizationRouter.get("/", async (req, res, next) => {
  try {
    const memberships = await Membership.find({ user: req.actor!.userId, status: "active" }).populate("organization", "name slug status").lean();
    res.json({ data: memberships });
  } catch (error) { next(error); }
});

organizationRouter.get("/:organizationId", requireOrganizationPermission("organization:read"), async (req, res, next) => {
  try {
    const organization = await Organization.findById(req.organizationAccess!.organizationId).select("name slug status createdAt");
    if (!organization) throw new ApiError(404, "ORGANIZATION_NOT_FOUND", "Organization not found");
    res.json({ data: { organization, role: req.organizationAccess!.role } });
  } catch (error) { next(error); }
});

organizationRouter.get("/:organizationId/members", requireOrganizationPermission("members:read"), async (req, res, next) => {
  try {
    const members = await Membership.find({ organization: req.organizationAccess!.organizationId, status: "active" })
      .populate("user", "email displayName status").select("user role status createdAt").lean();
    res.json({ data: members });
  } catch (error) { next(error); }
});

organizationRouter.post("/:organizationId/members", requireOrganizationPermission("members:manage"), async (req, res, next) => {
  try {
    const input = memberSchema.parse(req.body);
    const user = await User.findOne({ email: input.email, status: "active" }).select("_id");
    if (!user) throw new ApiError(404, "USER_NOT_FOUND", "An existing active account is required; email invitations are not enabled");
    if (req.organizationAccess!.role === "utility_administrator" && ["utility_administrator", "owner"].includes(input.role)) {
      throw new ApiError(403, "ROLE_ASSIGNMENT_FORBIDDEN", "Utility administrators cannot grant administrator or owner roles");
    }
    const membership = await Membership.create({ organization: req.organizationAccess!.organizationId, user: user.id, role: input.role, status: "active" });
    res.status(201).json({ data: { id: membership.id, user: user.id, role: membership.role, status: membership.status } });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return next(new ApiError(409, "MEMBERSHIP_EXISTS", "This user is already a member of the utility"));
    next(error);
  }
});

organizationRouter.delete("/:organizationId/members/:membershipId", requireOrganizationPermission("members:manage"), async (req, res, next) => {
  try {
    const rawMembershipId = req.params.membershipId;
    const membershipId = Array.isArray(rawMembershipId) ? rawMembershipId[0] : rawMembershipId;
    if (typeof membershipId !== "string" || !Types.ObjectId.isValid(membershipId)) {
      throw new ApiError(404, "MEMBERSHIP_NOT_FOUND", "Membership not found");
    }
    const membership = await Membership.findOne({ _id: membershipId, organization: req.organizationAccess!.organizationId, status: "active" });
    if (!membership) throw new ApiError(404, "MEMBERSHIP_NOT_FOUND", "Membership not found");
    if (membership.role === "owner") {
      const owners = await Membership.countDocuments({ organization: membership.organization, role: "owner", status: "active" });
      if (owners <= 1) throw new ApiError(409, "LAST_OWNER_REQUIRED", "The last active owner cannot be removed");
      if (req.organizationAccess!.role !== "owner") throw new ApiError(403, "OWNER_MANAGEMENT_FORBIDDEN", "Only an owner can remove another owner");
    }
    if (membership.role === "utility_administrator" && req.organizationAccess!.role !== "owner") {
      throw new ApiError(403, "ADMIN_MANAGEMENT_FORBIDDEN", "Only an owner can remove a utility administrator");
    }
    membership.status = "suspended";
    await membership.save();
    res.status(204).send();
  } catch (error) { next(error); }
});
