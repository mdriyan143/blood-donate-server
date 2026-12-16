import { z } from "zod";
import { DONATION_STATUSES } from "../../config/constants.js";
import { todayInDhaka } from "../../utils/date.js";
import { paginationSchema } from "../../utils/request.js";
import { bloodGroupSchema, locationCheck } from "../user/user.validation.js";

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const fields = z.object({
  recipientName: text("Recipient name", 2, 60),
  district: z.string().min(1, "Choose a district"),
  upazila: z.string().min(1, "Choose an upazila"),
  hospitalName: text("Hospital name", 3, 120),
  fullAddress: text("Full address", 5, 200),
  bloodGroup: bloodGroupSchema,
  donationDate: z.iso.date("Choose a valid donation date"),
  donationTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid donation time"),
  message: text("Request message", 10, 1000),
});

export const createRequestSchema = fields
  .refine(locationCheck.check, locationCheck.options)
  .refine((v) => v.donationDate >= todayInDhaka(), {
    message: "Donation date cannot be in the past",
    path: ["donationDate"],
  });

// Edits keep past dates valid so an older request can still be corrected.
export const updateRequestSchema = fields.refine(locationCheck.check, locationCheck.options);

export const requestListSchema = paginationSchema.extend({
  status: z.enum(DONATION_STATUSES).optional(),
});

export const pendingListSchema = paginationSchema.extend({
  bloodGroup: bloodGroupSchema.optional(),
  district: z.string().max(40).optional(),
});

export const closeRequestSchema = z.object({
  status: z.enum(["done", "canceled"], { error: "Status can only change to done or canceled" }),
});
