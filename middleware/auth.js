import { createLocalJWKSet, jwtVerify } from "jose";
import { auth } from "../config/auth.js";
import { col } from "../config/db.js";
import { httpError, toObjectId } from "../utils/helpers.js";

let keys;

const loadKeys = async () => (keys = createLocalJWKSet(await auth.api.getJwks()));

async function getUserId(token) {
  const options = { issuer: process.env.BETTER_AUTH_URL, audience: process.env.BETTER_AUTH_URL };
  try {
    const { payload } = await jwtVerify(token, keys ?? (await loadKeys()), options);
    return payload.sub;
  } catch (err) {
    // the signing key may have changed since it was saved: load it again once
    if (err.code === "ERR_JWKS_NO_MATCHING_KEY") {
      const { payload } = await jwtVerify(token, await loadKeys(), options);
      return payload.sub;
    }
    throw err;
  }
}

// 401 = no or bad token. Role and status are always read fresh from the database.
export async function verifyToken(req, res, next) {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) throw httpError(401, "Sign in to continue");

  let userId;
  try {
    userId = await getUserId(token);
  } catch {
    throw httpError(401, "Your session token is invalid or expired");
  }

  const doc = await col("user").findOne({ _id: toObjectId(userId, "Account") });
  if (!doc) throw httpError(401, "This account no longer exists");

  req.user = {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    image: doc.image ?? "",
    bloodGroup: doc.bloodGroup,
    district: doc.district,
    upazila: doc.upazila,
    role: doc.role ?? "donor",
    status: doc.status ?? "active",
  };
  next();
}

// 403 = valid user, wrong role. Example: verifyRole("admin", "volunteer")
export const verifyRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, "You do not have permission to do that");
  next();
};

// blocked users can still read, but cannot create or accept requests
export function verifyActive(req, res, next) {
  if (req.user.status === "blocked") {
    throw httpError(403, "Your account is blocked, so this action is not available");
  }
  next();
}
