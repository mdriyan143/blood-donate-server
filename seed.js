// Creates the admin account from ADMIN_EMAIL and ADMIN_PASSWORD.
// With `--demo` and DEMO_PASSWORD it also adds sample donors and requests.
import "dotenv/config";
import { auth } from "./config/auth.js";
import { client, col, connectDB } from "./config/db.js";
import { dayKey, toDhaka } from "./utils/date.js";
import { MAIN_CLIENT } from "./utils/urls.js";

const avatar = (i) => `${MAIN_CLIENT}/avatars/${(i % 6) + 1}.svg`;

// creates the account if it does not exist, then sets its role
async function ensureUser(person, password, index) {
  const { role = "donor", ...profile } = person;
  const email = profile.email.toLowerCase();
  let existing = await col("user").findOne({ email });
  if (!existing) {
    await auth.api.signUpEmail({ body: { ...profile, email, password, image: avatar(index) } });
    existing = await col("user").findOne({ email });
  }
  await col("user").updateOne({ email }, { $set: { role } });
  return { id: String(existing._id), name: existing.name, email };
}

const demoPeople = [
  { name: "Nusrat Jahan", email: "volunteer@raktosetu.test", bloodGroup: "B+", district: "Dhaka", upazila: "Savar", role: "volunteer" },
  { name: "Tanvir Ahmed", email: "donor@raktosetu.test", bloodGroup: "O+", district: "Dhaka", upazila: "Savar" },
  { name: "Farzana Akter", email: "farzana@raktosetu.test", bloodGroup: "A+", district: "Chattogram", upazila: "Hathazari" },
  { name: "Sakib Hasan", email: "sakib@raktosetu.test", bloodGroup: "O-", district: "Dhaka", upazila: "Keraniganj" },
  { name: "Mitu Rahman", email: "mitu@raktosetu.test", bloodGroup: "AB+", district: "Rajshahi", upazila: "Paba" },
  { name: "Imran Kabir", email: "imran@raktosetu.test", bloodGroup: "B-", district: "Khulna", upazila: "Dumuria" },
  { name: "Sadia Islam", email: "sadia@raktosetu.test", bloodGroup: "A-", district: "Sylhet", upazila: "Beanibazar" },
  { name: "Rakib Uddin", email: "rakib@raktosetu.test", bloodGroup: "O+", district: "Dhaka", upazila: "Savar" },
  { name: "Lamia Chowdhury", email: "lamia@raktosetu.test", bloodGroup: "B+", district: "Barishal", upazila: "Bakerganj" },
  { name: "Arif Mahmud", email: "arif@raktosetu.test", bloodGroup: "AB-", district: "Rangpur", upazila: "Pirgachha" },
  { name: "Shanta Das", email: "shanta@raktosetu.test", bloodGroup: "A+", district: "Mymensingh", upazila: "Trishal" },
];

async function seedDemo(password) {
  const people = [];
  for (const [i, person] of demoPeople.entries()) people.push(await ensureUser(person, password, i + 1));

  if (await col("donationRequests").countDocuments()) return;

  const hospitals = [
    ["Dhaka", "Savar", "Enam Medical College Hospital", "9/3 Parboti Nagar, Thana Road, Savar", "Sumaiya Khatun"],
    ["Chattogram", "Hathazari", "Chittagong Medical College Hospital", "57 K.B. Fazlul Kader Road, Chattogram", "Abdul Karim"],
    ["Rajshahi", "Paba", "Rajshahi Medical College Hospital", "Medical College Road, Rajshahi", "Shirin Sultana"],
    ["Sylhet", "Beanibazar", "Sylhet MAG Osmani Medical College Hospital", "Medical College Road, Sylhet", "Mahmudul Haque"],
    ["Khulna", "Dumuria", "Khulna Medical College Hospital", "M A Bari Road, Khulna", "Rehana Parvin"],
  ];
  const groups = ["O+", "A+", "B+", "O-", "AB+", "A-", "B-"];
  const statuses = ["pending", "pending", "inprogress", "done", "pending", "canceled", "done"];
  const DAY = 86_400_000;

  const docs = Array.from({ length: 34 }, (_, i) => {
    const [district, upazila, hospitalName, fullAddress, recipientName] = hospitals[i % hospitals.length];
    const requester = people[1 + (i % 4)];
    const donor = people[(2 + (i % 4)) % people.length];
    const status = statuses[i % statuses.length];
    // spread the creation dates so the daily, weekly and monthly charts have a shape
    const createdAt = new Date(Date.now() - (i < 20 ? i * 0.7 : (i - 18) * 11) * DAY);
    const needed = status === "pending" ? Date.now() + ((i % 9) + 1) * DAY : createdAt.getTime() + 2 * DAY;
    return {
      recipientName,
      district,
      upazila,
      hospitalName,
      fullAddress,
      bloodGroup: groups[i % groups.length],
      donationDate: dayKey(toDhaka(new Date(needed))),
      donationTime: `${String(9 + (i % 9)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
      message: "Blood is needed for a scheduled operation. Please come with a photo ID and call at the ward desk.",
      requesterId: requester.id,
      requesterName: requester.name,
      requesterEmail: requester.email,
      status,
      donor: status === "inprogress" || status === "done" ? donor : null,
      createdAt,
      updatedAt: createdAt,
    };
  });
  await col("donationRequests").insertMany(docs);
}

try {
  await connectDB();
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD first");

  await ensureUser(
    { name: ADMIN_NAME || "Site Admin", email: ADMIN_EMAIL, bloodGroup: "O+", district: "Dhaka", upazila: "Savar", role: "admin" },
    ADMIN_PASSWORD,
    0,
  );
  console.log(`Admin ready: ${ADMIN_EMAIL}`);

  if (process.argv.includes("--demo")) {
    if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8) throw new Error("Set DEMO_PASSWORD (8+ characters) to seed demo data");
    await seedDemo(DEMO_PASSWORD);
    console.log("Demo donors and requests ready");
  }
} finally {
  await client.close();
}
