import { col } from "../../config/db.js";

const maskEmail = (email) => email.replace(/^(.).*(@.*)$/, "$1•••••$2");

// guests see a hidden email, signed in users see the real one
export async function searchDonors({ bloodGroup, district, upazila }, signedIn) {
  const docs = await col("user")
    .find({ bloodGroup, district, upazila, role: { $in: ["donor", "volunteer"] }, status: { $ne: "blocked" } })
    .sort({ name: 1 })
    .limit(100)
    .toArray();

  return docs.map((doc) => ({
    id: String(doc._id),
    name: doc.name,
    email: signedIn ? doc.email : maskEmail(doc.email),
    image: doc.image ?? "",
    bloodGroup: doc.bloodGroup,
    district: doc.district,
    upazila: doc.upazila,
  }));
}
