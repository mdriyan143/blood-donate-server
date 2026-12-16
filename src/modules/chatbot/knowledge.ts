/** Built-in answers used when no AI provider is configured or it is unavailable. */
export interface Topic {
  keywords: string[];
  answer: string;
}

export const topics: Topic[] = [
  {
    keywords: ["eligib", "who can", "age", "weight", "qualify", "requirement"],
    answer:
      "Most healthy adults can give blood. Common requirements are being 18 to 60 years old, weighing at least 50 kg, having normal haemoglobin and feeling well on the day. The blood bank screens you before every donation and has the final say.",
  },
  {
    keywords: ["tattoo", "piercing", "medicine", "medication", "antibiotic", "pregnan", "breastfeed", "diabet", "pressure", "sick", "fever", "vaccin", "surgery", "cannot donate", "defer"],
    answer:
      "Some things delay or rule out donation: fever or infection, recent antibiotics, pregnancy and breastfeeding, a recent tattoo, piercing or surgery, and some long-term conditions. Waiting times differ, so tell the screening staff about your health and every medicine you take.",
  },
  {
    keywords: ["prepare", "preparation", "before", "eat", "drink", "sleep"],
    answer:
      "Before donating: sleep well, eat a proper meal two to three hours earlier, drink plenty of water, avoid smoking for a few hours, and bring an ID. Wear a shirt with sleeves that roll up easily.",
  },
  {
    keywords: ["process", "how long", "procedure", "hurt", "pain", "needle", "steps", "what happens"],
    answer:
      "You register, get a short health check, then give about 350 to 450 ml of blood, which usually takes 8 to 10 minutes. After that you rest and have a snack. The whole visit takes around 45 minutes. A sterile, single-use needle is used and you feel a brief pinch.",
  },
  {
    keywords: ["after", "aftercare", "dizzy", "faint", "bruise", "recover", "side effect"],
    answer:
      "After donating: rest for 10 to 15 minutes, drink extra fluids for a day, keep the bandage on for a few hours and skip heavy lifting or hard exercise that day. If you feel faint, lie down with your legs raised. Get medical help if you feel unwell for longer or the bleeding does not stop.",
  },
  {
    keywords: ["how often", "again", "frequency", "interval", "gap", "months"],
    answer:
      "Whole blood is usually given no more than once every 3 months for men and every 4 months for women, so your body can rebuild its iron stores.",
  },
  {
    keywords: ["blood group", "blood type", "compatib", "universal", "receive", "o-", "ab+", "rh"],
    answer:
      "O- red cells can go to any group, which makes O- the universal red cell donor. AB+ people can receive from every group. Rh-negative patients need Rh-negative red cells. Hospitals always cross-match before a transfusion. The compatibility tool on the home page shows every pairing.",
  },
  {
    keywords: ["request", "need blood", "find donor", "search", "emergency", "urgent"],
    answer:
      "To find blood, use Search Donors to filter by blood group, district and upazila, or sign in and create a donation request from your dashboard. In a life-threatening emergency, go to the nearest hospital and call 999.",
  },
  {
    keywords: ["register", "sign up", "account", "join", "become a donor"],
    answer:
      "Choose Join as a donor, then add your name, photo, blood group and location. You can then respond to pending requests or post your own.",
  },
];

export const fallbackAnswer =
  "I can help with donor eligibility, preparation, the donation process, aftercare, blood group compatibility and using Raktosetu. Which of these would you like to know about?";

export function answerFromGuide(question: string): string {
  const text = question.toLowerCase();
  let best: { score: number; answer: string } = { score: 0, answer: fallbackAnswer };
  for (const topic of topics) {
    const score = topic.keywords.reduce((sum, k) => {
      const pattern = new RegExp(`(^|[^a-z])${k.replace(/[+]/g, "\\+")}`);
      return sum + (pattern.test(text) ? k.length : 0);
    }, 0);
    if (score > best.score) best = { score, answer: topic.answer };
  }
  // A bare "can I donate?" matches no specific topic, so explain eligibility.
  if (best.score === 0 && /can i (donate|give)/.test(text)) return topics[0]!.answer;
  return best.answer;
}
