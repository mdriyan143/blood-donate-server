import { httpError } from "../../utils/helpers.js";
import { checkBloodGroup, checkPlace, checkText } from "../../utils/validate.js";
import { MAIN_CLIENT } from "../../utils/urls.js";

// name, avatar link, blood group and location (used for sign up and profile update)
export function cleanProfile(input = {}) {
  const name = checkText(input.name, "Name", 2, 60);
  const image = String(input.image ?? "");
  const okImage = /^https:\/\/i\.ibb\.co\/\S+$/.test(image) || image.startsWith(`${MAIN_CLIENT}/avatars/`);
if (!okImage || image.length > 500) {
    throw httpError(400, "Upload a valid avatar image");
  }
  const bloodGroup = checkBloodGroup(input.bloodGroup);
  const { district, upazila } = checkPlace(input);
  return { name, image, bloodGroup, district, upazila };
}
