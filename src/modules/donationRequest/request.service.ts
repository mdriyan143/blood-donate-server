import type { Filter, ObjectId, WithId } from "mongodb";
import type { BloodGroup, DonationStatus } from "../../config/constants.js";
import { db } from "../../lib/db.js";
import type { AuthUser } from "../../middlewares/auth.js";
import { AppError, forbidden, notFound } from "../../utils/AppError.js";
import { toObjectId, toPage } from "../../utils/request.js";

export interface RequestFields {
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  message: string;
}

export interface DonationRequest extends RequestFields {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  status: DonationStatus;
  donor: { id: string; name: string; email: string } | null;
  createdAt: Date;
  updatedAt: Date;
}

const requests = () => db.collection<DonationRequest>("donationRequests");

const serialize = ({ _id, ...doc }: WithId<DonationRequest>) => ({ id: String(_id), ...doc });

async function paginate(filter: Filter<DonationRequest>, page: number, limit: number, sort: Record<string, 1 | -1>) {
  const [docs, total] = await Promise.all([
    requests()
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    requests().countDocuments(filter),
  ]);
  return toPage(docs.map(serialize), total, page, limit);
}

type ListQuery = { page: number; limit: number; status?: DonationStatus };

export function listRequests(query: ListQuery, requesterId?: string) {
  const filter: Filter<DonationRequest> = {};
  if (requesterId) filter.requesterId = requesterId;
  if (query.status) filter.status = query.status;
  return paginate(filter, query.page, query.limit, { createdAt: -1, _id: -1 });
}

/** Public list: only pending requests, without requester contact details. */
export async function listPending(query: { page: number; limit: number; bloodGroup?: BloodGroup; district?: string }) {
  const filter: Filter<DonationRequest> = { status: "pending" };
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.district) filter.district = query.district;
  const page = await paginate(filter, query.page, query.limit, { donationDate: 1, donationTime: 1, _id: 1 });
  return {
    ...page,
    items: page.items.map(
      ({ id, recipientName, district, upazila, hospitalName, bloodGroup, donationDate, donationTime, status }) => ({
        id,
        recipientName,
        district,
        upazila,
        hospitalName,
        bloodGroup,
        donationDate,
        donationTime,
        status,
      }),
    ),
  };
}

async function findRequest(id: string) {
  const doc = await requests().findOne({ _id: toObjectId(id, "Donation request") });
  if (!doc) throw notFound("Donation request");
  return doc;
}

const isStaff = (user: AuthUser) => user.role === "admin" || user.role === "volunteer";

export async function getRequest(id: string, viewer: AuthUser) {
  const request = serialize(await findRequest(id));
  const maySeeDonor = isStaff(viewer) || viewer.id === request.requesterId || viewer.id === request.donor?.id;
  return maySeeDonor ? request : { ...request, donor: null };
}

export async function createRequest(fields: RequestFields, user: AuthUser) {
  const now = new Date();
  const doc: DonationRequest = {
    ...fields,
    requesterId: user.id,
    requesterName: user.name,
    requesterEmail: user.email,
    status: "pending",
    donor: null,
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await requests().insertOne({ ...doc });
  return { id: String(insertedId), ...doc };
}

/** Editing and deleting are reserved for the requester and admins. */
async function assertCanManage(id: string, user: AuthUser): Promise<ObjectId> {
  const doc = await findRequest(id);
  if (user.role !== "admin" && doc.requesterId !== user.id) {
    throw forbidden("You can only manage your own donation requests");
  }
  return doc._id;
}

export async function updateRequest(id: string, fields: RequestFields, user: AuthUser) {
  const _id = await assertCanManage(id, user);
  const doc = await requests().findOneAndUpdate(
    { _id },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw notFound("Donation request");
  return serialize(doc);
}

export async function deleteRequest(id: string, user: AuthUser) {
  const _id = await assertCanManage(id, user);
  await requests().deleteOne({ _id });
}

/** pending -> inprogress. The status filter makes two simultaneous donors safe. */
export async function acceptRequest(id: string, donor: AuthUser) {
  const existing = await findRequest(id);
  if (existing.requesterId === donor.id) throw new AppError(400, "You cannot donate to your own request");

  const doc = await requests().findOneAndUpdate(
    { _id: existing._id, status: "pending" },
    {
      $set: {
        status: "inprogress",
        donor: { id: donor.id, name: donor.name, email: donor.email },
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  if (!doc) throw new AppError(409, "This request is no longer waiting for a donor");
  return serialize(doc);
}

/** inprogress -> done | canceled, by the requester, a volunteer or an admin. */
export async function closeRequest(id: string, status: "done" | "canceled", user: AuthUser) {
  const existing = await findRequest(id);
  if (!isStaff(user) && existing.requesterId !== user.id) {
    throw forbidden("You can only update your own donation requests");
  }
  const doc = await requests().findOneAndUpdate(
    { _id: existing._id, status: "inprogress" },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw new AppError(409, "Only requests that are in progress can be marked done or canceled");
  return serialize(doc);
}
