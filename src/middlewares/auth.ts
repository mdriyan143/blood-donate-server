import type { Request, RequestHandler } from "express";
import { createLocalJWKSet, jwtVerify, type JSONWebKeySet, type JWTVerifyGetKey } from "jose";
import type { Role, UserStatus, BloodGroup } from "../config/constants.js";
import { env } from "../config/env.js";
import { auth } from "../lib/auth.js";
import { db } from "../lib/db.js";
import { AppError, forbidden } from "../utils/AppError.js";
import { toObjectId } from "../utils/request.js";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: Role;
  status: UserStatus;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

let keySet: JWTVerifyGetKey | undefined;

async function loadKeys() {
  keySet = createLocalJWKSet((await auth.api.getJwks()) as JSONWebKeySet);
  return keySet;
}

async function verifyToken(token: string): Promise<string> {
  const options = { issuer: env.BETTER_AUTH_URL, audience: env.BETTER_AUTH_URL };
  try {
    const { payload } = await jwtVerify(token, keySet ?? (await loadKeys()), options);
    return payload.sub as string;
  } catch (error) {
    // The signing key may have rotated since it was cached: reload once.
    if ((error as { code?: string }).code === "ERR_JWKS_NO_MATCHING_KEY") {
      const { payload } = await jwtVerify(token, await loadKeys(), options);
      return payload.sub as string;
    }
    throw error;
  }
}

/** Require a valid JWT, then load the live user so role and status are never stale. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) throw new AppError(401, "Sign in to continue");

  let userId: string;
  try {
    userId = await verifyToken(token);
  } catch {
    throw new AppError(401, "Your session token is invalid or expired");
  }

  const doc = await db.collection("user").findOne({ _id: toObjectId(userId, "Account") });
  if (!doc) throw new AppError(401, "This account no longer exists");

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
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(currentUser(req).role)) throw forbidden();
    next();
  };

export const requireActive: RequestHandler = (req, _res, next) => {
  if (currentUser(req).status === "blocked") {
    throw forbidden("Your account is blocked, so this action is not available");
  }
  next();
};

export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new AppError(401, "Sign in to continue");
  return req.user;
}
