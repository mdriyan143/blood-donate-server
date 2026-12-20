import { todayInDhaka } from "../../utils/date.js";
import { httpError } from "../../utils/helpers.js";
import { checkBloodGroup, checkPlace, checkText } from "../../utils/validate.js";

const isRealDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

// a donation request. Editing keeps past dates valid so an older request can still be corrected
export function cleanRequest(input = {}, { allowPast = false } = {}) {
  const recipientName = checkText(input.recipientName, "Recipient name", 2, 60);
  const hospitalName = checkText(input.hospitalName, "Hospital name", 3, 120);
  const fullAddress = checkText(input.fullAddress, "Full address", 5, 200);
  const bloodGroup = checkBloodGroup(input.bloodGroup);
  const { district, upazila } = checkPlace(input);

  const donationDate = String(input.donationDate ?? "");
  if (!isRealDate(donationDate)) throw httpError(400, "Choose a valid donation date");
  if (!allowPast && donationDate < todayInDhaka()) throw httpError(400, "Donation date cannot be in the past");

  const donationTime = String(input.donationTime ?? "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(donationTime)) throw httpError(400, "Choose a valid donation time");

  const message = checkText(input.message, "Request message", 10, 1000);

  return { recipientName, district, upazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime, message };
}
