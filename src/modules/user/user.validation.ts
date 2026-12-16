import { z } from "zod";
import { BLOOD_GROUPS, ROLES, USER_STATUSES } from "../../config/constants.js";
import { paginationSchema } from "../../utils/request.js";
import { isValidLocation } from "../geo/geo.service.js";

export const nameSchema = z.string().trim().min(2, "Name must be at least 2 characters").max(60);
export const bloodGroupSchema = z.enum(BLOOD_GROUPS, { error: "Choose a valid blood group" });
export const imageUrlSchema = z
  .url({ protocol: /^https?$/, error: "Upload a valid avatar image" })
  .max(500);

export const locationCheck = {
  check: (v: { district: string; upazila: string }) => isValidLocation(v.district, v.upazila),
  options: { message: "Choose an upazila inside the selected district", path: ["upazila"] },
};

export const profileSchema = z
  .object({
    name: nameSchema,
    image: imageUrlSchema,
    bloodGroup: bloodGroupSchema,
    district: z.string().min(1, "Choose a district"),
    upazila: z.string().min(1, "Choose an upazila"),
  })
  .refine(locationCheck.check, locationCheck.options);

export const userListSchema = paginationSchema.extend({
  status: z.enum(USER_STATUSES).optional(),
  q: z.string().trim().max(60).optional(),
});

export const statusSchema = z.object({ status: z.enum(USER_STATUSES) });
export const roleSchema = z.object({ role: z.enum(ROLES) });
