import type { RequestHandler } from "express";
import { z } from "zod";
import { auth } from "../../lib/auth.js";
import { currentUser } from "../../middlewares/auth.js";
import { parse } from "../../utils/request.js";
import * as service from "./user.service.js";
import { bloodGroupSchema, profileSchema, roleSchema, statusSchema, userListSchema } from "./user.validation.js";

export const getMe: RequestHandler = (req, res) => {
  res.json(currentUser(req));
};

export const updateMe: RequestHandler = async (req, res) => {
  const changes = parse(profileSchema, req.body);
  res.json(await service.updateProfile(currentUser(req).id, changes));
};

export const list: RequestHandler = async (req, res) => {
  res.json(await service.listUsers(parse(userListSchema, req.query)));
};

export const changeStatus: RequestHandler = async (req, res) => {
  const change = parse(statusSchema, req.body);
  res.json(await service.setUserField(currentUser(req).id, String(req.params.id), change));
};

export const changeRole: RequestHandler = async (req, res) => {
  const change = parse(roleSchema, req.body);
  res.json(await service.setUserField(currentUser(req).id, String(req.params.id), change));
};

const searchSchema = z.object({
  bloodGroup: bloodGroupSchema,
  district: z.string().min(1, "Choose a district"),
  upazila: z.string().min(1, "Choose an upazila"),
});

const maskEmail = (email: string) => email.replace(/^(.).*(@.*)$/, "$1•••••$2");

/** Public donor search. Full email addresses are only shown to signed-in people. */
export const search: RequestHandler = async (req, res) => {
  const donors = await service.searchDonors(parse(searchSchema, req.query));
  const session = await auth.api.getSession({
    headers: new Headers({ cookie: req.headers.cookie ?? "" }),
  });
  res.json(
    donors.map(({ id, name, email, image, bloodGroup, district, upazila }) => ({
      id,
      name,
      email: session ? email : maskEmail(email),
      image,
      bloodGroup,
      district,
      upazila,
    })),
  );
};
