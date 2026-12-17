/**
 * Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
 * With `--demo` and DEMO_PASSWORD it also adds sample donors and requests.
 */
import { env } from "../config/env.js";
import type { BloodGroup, DonationStatus, Role } from "../config/constants.js";
import { auth } from "../lib/auth.js";
import { db, ensureIndexes, mongoClient } from "../lib/db.js";
import { dayKey, toDhaka } from "../utils/date.js";

interface Person {
  name: string;
  email: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role?: Role;
}

const avatar = (i: number) => `${env.clientOrigins[0]}/avatars/${(i % 6) + 1}.svg`;

async function ensureUser(person: Person, password: string, index: number) {
  const { role = "donor", ...profile } = person;
  const email = profile.email.toLowerCase();
  let existing = await db.collection("user").findOne({ email });
  if (!existing) {
    await auth.api.signUpEmail({ body: { ...profile, email, password, image: avatar(index) } });
    existing = await db.collection("user").findOne({ email });
  }
  await db.collection("user").updateOne({ email }, { $set: { role } });
  return { id: String(existing!._id), name: existing!.name as string, email };
}

const demoPeople: Person[] = [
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

async function seedDemo(password: string) {
  const people: Awaited<ReturnType<typeof ensureUser>>[] = [];
  for (const [i, person] of demoPeople.entries()) people.push(await ensureUser(person, password, i + 1));

  if (await db.collection("donationRequests").countDocuments()) return;

  const hospitals = [
    ["Dhaka", "Savar", "Enam Medical College Hospital", "9/3 Parboti Nagar, Thana Road, Savar", "Sumaiya Khatun"],
    ["Chattogram", "Hathazari", "Chittagong Medical College Hospital", "57 K.B. Fazlul Kader Road, Chattogram", "Abdul Karim"],
    ["Rajshahi", "Paba", "Rajshahi Medical College Hospital", "Medical College Road, Rajshahi", "Shirin Sultana"],
    ["Sylhet", "Beanibazar", "Sylhet MAG Osmani Medical College Hospital", "Medical College Road, Sylhet", "Mahmudul Haque"],
    ["Khulna", "Dumuria", "Khulna Medical College Hospital", "M A Bari Road, Khulna", "Rehana Parvin"],
  ] as const;
  const groups: BloodGroup[] = ["O+", "A+", "B+", "O-", "AB+", "A-", "B-"];
  const statuses: DonationStatus[] = ["pending", "pending", "inprogress", "done", "pending", "canceled", "done"];
  const DAY = 86_400_000;

  const docs = Array.from({ length: 34 }, (_, i) => {
    const [district, upazila, hospitalName, fullAddress, recipientName] = hospitals[i % hospitals.length]!;
    const requester = people[1 + (i % 4)]!;
    const donor = people[(2 + (i % 4)) % people.length]!;
    const status = statuses[i % statuses.length]!;
    // Spread creation dates so the daily, weekly and monthly charts have shape.
    const createdAt = new Date(Date.now() - (i < 20 ? i * 0.7 : (i - 18) * 11) * DAY);
    const needed = status === "pending" ? Date.now() + ((i % 9) + 1) * DAY : createdAt.getTime() + 2 * DAY;
    return {
      recipientName,
      district,
      upazila,
      hospitalName,
      fullAddress,
      bloodGroup: groups[i % groups.length]!,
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
  await db.collection("donationRequests").insertMany(docs);
}

async function main() {
  await ensureIndexes();
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD first");

  await ensureUser(
    { name: env.ADMIN_NAME, email: env.ADMIN_EMAIL, bloodGroup: "O+", district: "Dhaka", upazila: "Savar", role: "admin" },
    env.ADMIN_PASSWORD,
    0,
  );
  console.log(`Admin ready: ${env.ADMIN_EMAIL}`);

  if (process.argv.includes("--demo")) {
    const password = process.env.DEMO_PASSWORD;
    if (!password || password.length < 8) throw new Error("Set DEMO_PASSWORD (8+ characters) to seed demo data");
    await seedDemo(password);
    console.log("Demo donors and requests ready");
  }
}

try {
  await main();
} finally {
  await mongoClient.close();
}
