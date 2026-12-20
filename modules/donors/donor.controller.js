import { auth } from "../../config/auth.js";
import { checkBloodGroup, checkPlace } from "../../utils/validate.js";
import { searchDonors } from "./donor.service.js";

// GET /api/donors/search?bloodGroup=&district=&upazila=   (public)
export async function search(req, res) {
  const bloodGroup = checkBloodGroup(req.query.bloodGroup);
  const { district, upazila } = checkPlace(req.query);

  const session = await auth.api.getSession({ headers: new Headers({ cookie: req.headers.cookie ?? "" }) });
  res.json(await searchDonors({ bloodGroup, district, upazila }, Boolean(session)));
}
