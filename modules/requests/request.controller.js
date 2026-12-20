import { BLOOD_GROUPS, DONATION_STATUSES } from "../../utils/constants.js";
import { getPaging, httpError } from "../../utils/helpers.js";
import { checkOneOf } from "../../utils/validate.js";
import * as requests from "./request.service.js";
import { cleanRequest } from "./request.validation.js";

// ?status=pending|inprogress|done|canceled
function statusFilter(query) {
  const status = checkOneOf(query.status, DONATION_STATUSES, "Choose a valid status");
  return status ? { status } : {};
}

// GET /api/requests/pending   (public)
export async function getPending(req, res) {
  const filter = {};
  const bloodGroup = checkOneOf(req.query.bloodGroup, BLOOD_GROUPS, "Choose a valid blood group");
  if (bloodGroup) filter.bloodGroup = bloodGroup;
  if (req.query.district) filter.district = String(req.query.district).slice(0, 40);
  res.json(await requests.listPending(filter, getPaging(req.query)));
}

// GET /api/requests/mine?status=&page=&limit=
export async function getMine(req, res) {
  res.json(await requests.listMine(req.user, statusFilter(req.query), getPaging(req.query)));
}

// GET /api/requests   (volunteer, admin)
export async function getAll(req, res) {
  res.json(await requests.listAll(statusFilter(req.query), getPaging(req.query)));
}

// POST /api/requests
export async function create(req, res) {
  res.status(201).json(await requests.createRequest(req.user, cleanRequest(req.body)));
}

// GET /api/requests/:id
export async function getOne(req, res) {
  res.json(await requests.getRequest(req.params.id, req.user));
}

// PATCH /api/requests/:id   (requester or admin)
export async function update(req, res) {
  const fields = cleanRequest(req.body, { allowPast: true });
  res.json(await requests.updateRequest(req.params.id, req.user, fields));
}

// DELETE /api/requests/:id   (requester or admin)
export async function remove(req, res) {
  await requests.deleteRequest(req.params.id, req.user);
  res.status(204).end();
}

// PATCH /api/requests/:id/donate
export async function donate(req, res) {
  res.json(await requests.acceptRequest(req.params.id, req.user));
}

// PATCH /api/requests/:id/status   body: { status: "done" | "canceled" }
export async function setStatus(req, res) {
  const status = req.body?.status;
  if (status !== "done" && status !== "canceled") {
    throw httpError(400, "Status can only change to done or canceled");
  }
  res.json(await requests.closeRequest(req.params.id, req.user, status));
}
