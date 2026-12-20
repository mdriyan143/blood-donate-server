import { ROLES, USER_STATUSES } from "../../utils/constants.js";
import { getPaging, httpError } from "../../utils/helpers.js";
import { checkOneOf } from "../../utils/validate.js";
import * as users from "./user.service.js";
import { cleanProfile } from "./user.validation.js";

// GET /api/users/me
export const getMe = (req, res) => res.json(req.user);

// PATCH /api/users/me
export async function updateMe(req, res) {
  res.json(await users.updateProfile(req.user.id, cleanProfile(req.body)));
}

// GET /api/users?status=&q=&page=&limit=   (admin)
export async function getUsers(req, res) {
  const { page, limit } = getPaging(req.query);
  const status = checkOneOf(req.query.status, USER_STATUSES, "Status must be active or blocked");
  const q = String(req.query.q ?? "").trim().slice(0, 60);
  res.json(await users.listUsers({ page, limit, status, q }));
}

// PATCH /api/users/:id/status   body: { status }
export async function setStatus(req, res) {
  const status = checkOneOf(req.body?.status, USER_STATUSES, "Status must be active or blocked");
  if (!status) throw httpError(400, "Status must be active or blocked");
  res.json(await users.changeUser(req.user.id, req.params.id, { status }));
}

// PATCH /api/users/:id/role   body: { role }
export async function setRole(req, res) {
  const role = checkOneOf(req.body?.role, ROLES, "Role must be donor, volunteer or admin");
  if (!role) throw httpError(400, "Role must be donor, volunteer or admin");
  res.json(await users.changeUser(req.user.id, req.params.id, { role }));
}
