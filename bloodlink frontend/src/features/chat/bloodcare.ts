import { BLOOD_GROUPS, type BloodGroup } from "@/features/auth/types";

export type ChatMessage = {
  id: string;
  role: "user" | "bot";
  text: string;
  /** Compatible recipients shown as chips under a bot reply. */
  chips?: { title: string; groups: readonly BloodGroup[] };
};

/** Red-cell donation compatibility by ABO and RhD: donor -> recipients. */
const DONOR_TO: Record<BloodGroup, readonly BloodGroup[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
};

function listGroups(groups: readonly BloodGroup[]): string {
  if (groups.length <= 1) return groups.join("");
  return `${groups.slice(0, -1).join(", ")} and ${groups[groups.length - 1]}`;
}

const GROUP_RE = /\b(ab|a|b|o)\s*(\+|-|pos(?:itive)?|neg(?:ative)?)/gi;

function findGroups(text: string): BloodGroup[] {
  const found: BloodGroup[] = [];
  for (const m of text.matchAll(GROUP_RE)) {
    const abo = (m[1] ?? "").toUpperCase();
    const rh = (m[2] ?? "").toLowerCase().startsWith("n") || m[2] === "-" ? "-" : "+";
    const candidate = `${abo}${rh}`;
    const group = BLOOD_GROUPS.find((g) => g === candidate);
    if (group) found.push(group);
  }
  return found;
}

export const SEED_MESSAGES: readonly ChatMessage[] = [
  {
    id: "m1",
    role: "user",
    text: "Can an O+ donor give blood to a B+ patient?",
  },
  {
    id: "m2",
    role: "bot",
    text: "Yes. By ABO and RhD rules, O+ red cells can go to O+, A+, B+ and AB+ recipients. Cross-matching at a blood bank still confirms the match.",
    chips: { title: "O+ donor can give to", groups: DONOR_TO["O+"] },
  },
  { id: "m3", role: "user", text: "What should I do before donating?" },
  {
    id: "m4",
    role: "bot",
    text: "Final eligibility is decided by the donation centre. Eat a meal, drink water and carry your CNIC. Ask the centre staff about your health or medicines.",
  },
];

export const SUGGESTIONS = [
  "Compatibility guide",
  "Donation gap",
  "Rh factor",
] as const;

/**
 * Local stand-in for the FastAPI RAG service. Replace with a call to the
 * AI service; keep the educational-only framing in the server prompt.
 */
export function getReply(question: string): Omit<ChatMessage, "id" | "role"> {
  const q = question.toLowerCase();
  const groups = findGroups(question);
  const donor = groups[0];
  const recipient = groups[1];

  if (donor && recipient) {
    const ok = DONOR_TO[donor].includes(recipient);
    return {
      text: ok
        ? `Yes. By ABO and RhD rules, ${donor} red cells can go to ${listGroups(DONOR_TO[donor])} recipients. Cross-matching at a blood bank still confirms the match.`
        : `No. By ABO and RhD rules, ${donor} red cells are not compatible with ${recipient}. A blood bank confirms any match.`,
      chips: { title: `${donor} donor can give to`, groups: DONOR_TO[donor] },
    };
  }
  if (donor) {
    return {
      text: `By ABO and RhD rules, ${donor} red cells can go to ${listGroups(DONOR_TO[donor])} recipients. A blood bank still confirms the match.`,
      chips: { title: `${donor} donor can give to`, groups: DONOR_TO[donor] },
    };
  }
  if (q.includes("compatib")) {
    return {
      text: "Compatibility depends on the ABO group and the Rh factor. O- is the most widely compatible red-cell donor group and AB+ the most widely compatible recipient group. Ask about a specific pair, for example: can A+ give to AB+?",
    };
  }
  if (q.includes("rh")) {
    return {
      text: "The Rh factor (RhD) is a protein on red cells. People with it are positive (+), people without it are negative (-). Rh-negative patients are usually matched with Rh-negative red cells.",
    };
  }
  if (q.includes("gap") || q.includes("how often")) {
    return {
      text: "The waiting time between donations is set by the donation centre and can differ by country and donation type. Ask the centre staff what applies to you.",
    };
  }
  if (q.includes("before") || q.includes("donat")) {
    return {
      text: "Final eligibility is decided by the donation centre. Eat a meal, drink water and carry your CNIC. Ask the centre staff about your health or medicines.",
    };
  }
  return {
    text: "I can explain blood-group compatibility, the Rh factor and general donation preparation. Try asking about a specific blood group.",
  };
}
