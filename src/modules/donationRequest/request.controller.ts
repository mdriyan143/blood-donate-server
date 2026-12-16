import type { RequestHandler } from "express";
import { currentUser } from "../../middlewares/auth.js";
import { parse } from "../../utils/request.js";
import * as service from "./request.service.js";
import * as schema from "./request.validation.js";

export const listPending: RequestHandler = async (req, res) => {
  res.json(await service.listPending(parse(schema.pendingListSchema, req.query)));
};

export const listMine: RequestHandler = async (req, res) => {
  res.json(await service.listRequests(parse(schema.requestListSchema, req.query), currentUser(req).id));
};

export const listAll: RequestHandler = async (req, res) => {
  res.json(await service.listRequests(parse(schema.requestListSchema, req.query)));
};

export const getOne: RequestHandler = async (req, res) => {
  res.json(await service.getRequest(String(req.params.id), currentUser(req)));
};

export const create: RequestHandler = async (req, res) => {
  const fields = parse(schema.createRequestSchema, req.body);
  res.status(201).json(await service.createRequest(fields, currentUser(req)));
};

export const update: RequestHandler = async (req, res) => {
  const fields = parse(schema.updateRequestSchema, req.body);
  res.json(await service.updateRequest(String(req.params.id), fields, currentUser(req)));
};

export const remove: RequestHandler = async (req, res) => {
  await service.deleteRequest(String(req.params.id), currentUser(req));
  res.status(204).end();
};

export const donate: RequestHandler = async (req, res) => {
  res.json(await service.acceptRequest(String(req.params.id), currentUser(req)));
};

export const close: RequestHandler = async (req, res) => {
  const { status } = parse(schema.closeRequestSchema, req.body);
  res.json(await service.closeRequest(String(req.params.id), status, currentUser(req)));
};
