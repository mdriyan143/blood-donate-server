import { col } from "../../config/db.js";
import { httpError, toObjectId, toPage } from "../../utils/helpers.js";

const requests = () => col("donationRequests");

const serialize = ({ _id, ...doc }) => ({ id: String(_id), ...doc });
const isStaff = (user) => user.role === "admin" || user.role === "volunteer";

async function paginate(filter, { page, limit }, sort) {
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

async function findRequest(id) {
  const doc = await requests().findOne({ _id: toObjectId(id, "Donation request") });
  if (!doc) throw httpError(404, "Donation request not found");
  return doc;
}

// only the requester and admins can edit or delete a request
async function findOwnRequest(id, user) {
  const doc = await findRequest(id);
  if (user.role !== "admin" && doc.requesterId !== user.id) {
    throw httpError(403, "You can only manage your own donation requests");
  }
  return doc;
}

const newestFirst = { createdAt: -1, _id: -1 };

// public: pending only, no contact details
export async function listPending(filter, paging) {
  const page = await paginate({ status: "pending", ...filter }, paging, { donationDate: 1, donationTime: 1, _id: 1 });
  page.items = page.items.map(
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
  );
  return page;
}

export const listMine = (user, filter, paging) =>
  paginate({ requesterId: user.id, ...filter }, paging, newestFirst);

export const listAll = (filter, paging) => paginate(filter, paging, newestFirst);

export async function createRequest(user, fields) {
  const now = new Date();
  const doc = {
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

// donor details only for staff, the requester and the donor
export async function getRequest(id, user) {
  const request = serialize(await findRequest(id));
  const maySeeDonor = isStaff(user) || user.id === request.requesterId || user.id === request.donor?.id;
  return maySeeDonor ? request : { ...request, donor: null };
}

export async function updateRequest(id, user, fields) {
  const existing = await findOwnRequest(id, user);
  const doc = await requests().findOneAndUpdate(
    { _id: existing._id },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw httpError(404, "Donation request not found");
  return serialize(doc);
}

export async function deleteRequest(id, user) {
  const existing = await findOwnRequest(id, user);
  await requests().deleteOne({ _id: existing._id });
}

// pending -> inprogress. The status filter makes two donors clicking at the same time safe
export async function acceptRequest(id, user) {
  const existing = await findRequest(id);
  if (existing.requesterId === user.id) throw httpError(400, "You cannot donate to your own request");

  const doc = await requests().findOneAndUpdate(
    { _id: existing._id, status: "pending" },
    {
      $set: {
        status: "inprogress",
        donor: { id: user.id, name: user.name, email: user.email },
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  if (!doc) throw httpError(409, "This request is no longer waiting for a donor");
  return serialize(doc);
}

// inprogress -> done | canceled (requester, volunteer or admin)
export async function closeRequest(id, user, status) {
  const existing = await findRequest(id);
  if (!isStaff(user) && existing.requesterId !== user.id) {
    throw httpError(403, "You can only update your own donation requests");
  }

  const doc = await requests().findOneAndUpdate(
    { _id: existing._id, status: "inprogress" },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw httpError(409, "Only requests that are in progress can be marked done or canceled");
  return serialize(doc);
}
