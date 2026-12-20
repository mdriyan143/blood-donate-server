import { BLOOD_GROUPS } from "./constants.js";
import { httpError } from "./helpers.js";
import { isValidLocation } from "../modules/geo/geo.service.js";

// Shared checks used by several modules. Each one returns clean data or throws a 400.

const trim = (value) => String(value ?? "").trim();

export function checkText(value, label, min, max) {
  const text = trim(value);
  if (text.length < min) throw httpError(400, `${label} must be at least ${min} characters`);
  if (text.length > max) throw httpError(400, `${label} must be at most ${max} characters`);
  return text;
}

export function checkBloodGroup(value) {
  if (!BLOOD_GROUPS.includes(value)) throw httpError(400, "Choose a valid blood group");
  return value;
}

export function checkPlace({ district, upazila }) {
  if (!district) throw httpError(400, "Choose a district");
  if (!upazila) throw httpError(400, "Choose an upazila");
  if (!isValidLocation(district, upazila)) {
    throw httpError(400, "Choose an upazila inside the selected district");
  }
  return { district, upazila };
}

// optional ?status=... filter that must be one of the allowed values
export function checkOneOf(value, allowed, message) {
  if (value === undefined || value === "") return undefined;
  if (!allowed.includes(value)) throw httpError(400, message);
  return value;
}
