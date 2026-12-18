import { mutation, action, query, type DatabaseReader, type DatabaseWriter } from "./_generated/server";
import { api } from "./_generated/api";
import { v } from "convex/values";

const normalizeTeamName = (teamName: string) =>
  teamName.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");

const TECHNICAL_CORE_A_OPTIONS = ["Paper Presentation", "Project Expo"];
const TECHNICAL_CORE_B_OPTIONS = ["Duo Leveling", "Pixel Craft 2050"];
const TECHNICAL_EVENT_OPTIONS = [...TECHNICAL_CORE_A_OPTIONS, ...TECHNICAL_CORE_B_OPTIONS];
const NON_TECHNICAL_GROUP_A_OPTIONS = ["Treasure Hunt", "Auction Arena"];
const NON_TECHNICAL_GROUP_B_OPTIONS = ["Food Frenzy", "Cursed Crown"];

const assertValidEventSelection = (
  technicalEvents: string[],
  nonTechnicalEvents: string[],
  requireOneOfEach = true
) => {
  const hasOnlyKnownTechnicalEvents = technicalEvents.every((e) => TECHNICAL_EVENT_OPTIONS.includes(e));
  const selectedTechCoreA = technicalEvents.filter((e) => TECHNICAL_CORE_A_OPTIONS.includes(e));
  const selectedTechCoreB = technicalEvents.filter((e) => TECHNICAL_CORE_B_OPTIONS.includes(e));
  const selectedA = nonTechnicalEvents.filter((e) => NON_TECHNICAL_GROUP_A_OPTIONS.includes(e));
  const selectedB = nonTechnicalEvents.filter((e) => NON_TECHNICAL_GROUP_B_OPTIONS.includes(e));
  const hasOnlyKnownNonTech = nonTechnicalEvents.every(
    (e) => NON_TECHNICAL_GROUP_A_OPTIONS.includes(e) || NON_TECHNICAL_GROUP_B_OPTIONS.includes(e)
  );
  // New registrations: exactly 1 technical and 1 non-technical event.
  if (requireOneOfEach) {
    if (!hasOnlyKnownTechnicalEvents || !hasOnlyKnownNonTech || technicalEvents.length !== 1 || nonTechnicalEvents.length !== 1) {
      throw new Error(
        technicalEvents.length > 1
          ? "Selecting 2 Technical Events is not allowed. Select exactly 1 Technical Event and 1 Non-Technical Event."
          : "Select 1 Technical Event and 1 Non-Technical Event."
      );
    }
    return;
  }
  if (
    !hasOnlyKnownTechnicalEvents ||
    selectedTechCoreA.length > 1 ||
    selectedTechCoreB.length > 1 ||
    technicalEvents.length > 2
  ) {
    throw new Error("Technical events are optional. You can choose up to 1 event from Core A and up to 1 event from Core B.");
  }
  if (nonTechnicalEvents.length === 0) return;
  if (!hasOnlyKnownNonTech || selectedA.length > 1 || selectedB.length > 1 || nonTechnicalEvents.length > 2)
    throw new Error("Non-technical events are optional. You can choose at most 1 event from Core A and at most 1 event from Core B.");
};

const LEAD_MEMBER_COUNT = 1; // Member 1 is always present
const MIN_TEAM_MEMBERS = 2;
const MAX_TEAM_MEMBERS = 4;
const REGISTRATION_FEE_PER_MEMBER = 400;
const ON_SPOT_REGISTRATION_FEE_PER_MEMBER = 450;
const RAMCO_FEE_PER_MEMBER = 0;
const RAMCO_COLLEGE_NAME = "Ramco Institute of Technology";
const REGISTRATION_DESK_NAME = "Registration Desk";
const REGISTRATION_DESK_EMAIL = "registration@nexgenai.com";
const REGISTRATION_DESK_PASSWORD_HASH = "725238f9737f151107b8f1a7c18ef3548f184e45790e3496ff34acb33ed36d99";
const requiresPaymentForRegistration = (isRamcoTeam?: boolean, onSpot?: boolean) =>
  isRamcoTeam !== true && onSpot !== true;

const getFeePerMember = (isRamcoTeam?: boolean, onSpot?: boolean) => {
  if (isRamcoTeam === true) return RAMCO_FEE_PER_MEMBER;
  return onSpot === true ? ON_SPOT_REGISTRATION_FEE_PER_MEMBER : REGISTRATION_FEE_PER_MEMBER;
};

const getRegistrationFeeTotal = (teamMemberCount: number, isRamcoTeam?: boolean, onSpot?: boolean) =>
  teamMemberCount * getFeePerMember(isRamcoTeam, onSpot);

type RegistrationMemberFields = {
  team_name: string;
  college_name: string;
  accommodation_required?: boolean;
  member_1_name: string;
  member_1_college_id: string;
  member_1_email: string;
  member_1_phone?: string;
  member_2_name?: string;
  member_2_college_id?: string;
  member_2_email?: string;
  member_2_phone?: string;
  member_3_name?: string;
  member_3_college_id?: string;
  member_3_email?: string;
  member_3_phone?: string;
  member_4_name?: string;
  member_4_college_id?: string;
  member_4_email?: string;
  member_4_phone?: string;
};

const cleanOptional = (value: string | undefined) => {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const normalizeTransactionHashId = (transactionHashId: string | undefined) => {
  const normalized = cleanOptional(transactionHashId);
  if (!normalized) throw new Error("Transaction ID is required.");
  return normalized;
};

const normalizeAndValidateTeamMembers = <T extends RegistrationMemberFields>(
  args: T,
  minimumMembers: number = MIN_TEAM_MEMBERS
) => {
  const normalized = {
    ...args,
    team_name: args.team_name.trim(),
    college_name: args.college_name.trim(),
    member_1_name: args.member_1_name.trim(),
    member_1_college_id: args.member_1_college_id.trim(),
    member_1_email: args.member_1_email.trim(),
    member_1_phone: cleanOptional(args.member_1_phone),
    member_2_name: cleanOptional(args.member_2_name),
    member_2_college_id: cleanOptional(args.member_2_college_id),
    member_2_email: cleanOptional(args.member_2_email),
    member_2_phone: cleanOptional(args.member_2_phone),
    member_3_name: cleanOptional(args.member_3_name),
    member_3_college_id: cleanOptional(args.member_3_college_id),
    member_3_email: cleanOptional(args.member_3_email),
    member_3_phone: cleanOptional(args.member_3_phone),
    member_4_name: cleanOptional(args.member_4_name),
    member_4_college_id: cleanOptional(args.member_4_college_id),
    member_4_email: cleanOptional(args.member_4_email),
    member_4_phone: cleanOptional(args.member_4_phone),
  };

  const requiredFields: Array<{ label: string; value: string }> = [
    { label: "Team name", value: normalized.team_name },
    { label: "College name", value: normalized.college_name },
    { label: "Member 1 name", value: normalized.member_1_name },
    { label: "Member 1 college ID", value: normalized.member_1_college_id },
    { label: "Member 1 email", value: normalized.member_1_email },
  ];

  for (const field of requiredFields) {
    if (!field.value) throw new Error(`${field.label} is required.`);
  }

  const optionalMembers = [
    {
      index: 2,
      name: normalized.member_2_name,
      collegeId: normalized.member_2_college_id,
      email: normalized.member_2_email,
      phone: normalized.member_2_phone,
    },
    {
      index: 3,
      name: normalized.member_3_name,
      collegeId: normalized.member_3_college_id,
      email: normalized.member_3_email,
      phone: normalized.member_3_phone,
    },
    {
      index: 4,
      name: normalized.member_4_name,
      collegeId: normalized.member_4_college_id,
      email: normalized.member_4_email,
      phone: normalized.member_4_phone,
    },
  ];

  let optionalMemberCount = 0;
  let previousMemberIsComplete = true;

  for (const member of optionalMembers) {
    const fields = [member.name, member.collegeId, member.email, member.phone];
    const filled = fields.filter(Boolean).length;

    if (filled === 0) {
      previousMemberIsComplete = false;
      continue;
    }
    if (filled !== fields.length) {
      throw new Error(`Member ${member.index} details are incomplete. Fill name, college ID, email, and phone.`);
    }
    if (!previousMemberIsComplete) {
      throw new Error(`Member ${member.index} cannot be added before completing Member ${member.index - 1} details.`);
    }
    optionalMemberCount += 1;
    previousMemberIsComplete = true;
  }

  const teamMemberCount = LEAD_MEMBER_COUNT + optionalMemberCount;
  if (teamMemberCount < minimumMembers || teamMemberCount > MAX_TEAM_MEMBERS) {
    throw new Error(`Team size must be between ${minimumMembers} and ${MAX_TEAM_MEMBERS} members.`);
  }

  return { ...normalized, teamMemberCount };
};

const findRegistrationByTeamName = async (db: DatabaseReader | DatabaseWriter, teamName: string) => {
  const normalizedTeamName = normalizeTeamName(teamName);
  const normalizedMatch = await db
    .query("registrations")
    .withIndex("by_team_name_normalized", (q) => q.eq("team_name_normalized", normalizedTeamName))
    .first();
  if (normalizedMatch) return { normalizedTeamName, registration: normalizedMatch };
  const exactMatch = await db
    .query("registrations")
    .withIndex("by_team_name", (q) => q.eq("team_name", teamName))
    .first();
  return { normalizedTeamName, registration: exactMatch ?? null };
};

// ─── QR URL ───────────────────────────────────────────────────────────────────
const buildQrUrl = (text: string) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(text)}`;

const EMAIL_FROM = process.env.EMAIL_FROM ?? "NEXGEN AI 2K27 Symposium <noreply@ramcoad.com>";
const EMAIL_REPLY_TO = process.env.EMAIL_REPLY_TO ?? "noreply@ramcoad.com";
const EMAIL_UNSUBSCRIBE_URL = process.env.EMAIL_UNSUBSCRIBE_URL ?? "https://ramcoad.com/unsubscribe";

const parseSender = (from: string) => {
  const match = from.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/);
  if (!match) return { name: "NEXGEN AI 2K27 Symposium", email: from.trim() };
  return { name: (match[1] || "NEXGEN AI 2K27 Symposium").trim(), email: match[2].trim() };
};

const EMAIL_SENDER = parseSender(EMAIL_FROM);

const htmlToPlainText = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|tr|h1|h2|h3|li|br|hr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&mdash;/g, "-")
    .replace(/&amp;/g, "&")
    .replace(/\n\s+\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// ─── Low-level providers ──────────────────────────────────────────────────────

async function trySendViaResend(opts: {
  to: string; toName: string; subject: string; html: string; text: string;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { ok: false, reason: "RESEND_API_KEY not set" };
  try {
    const { Resend } = await import("resend");
    const { data, error } = await new Resend(resendKey).emails.send({
      from: EMAIL_FROM,
      to: opts.to,
      replyTo: EMAIL_REPLY_TO,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      headers: {
        "List-Unsubscribe": `<mailto:${EMAIL_REPLY_TO}?subject=unsubscribe>, <${EMAIL_UNSUBSCRIBE_URL}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    if (error) {
      // Resend returns error as an object with name + message
      const name = (error as Record<string, unknown>).name ?? "unknown";
      const msg  = (error as Record<string, unknown>).message ?? JSON.stringify(error);
      return { ok: false, reason: `Resend API [${name}]: ${msg}` };
    }
    if (!data?.id) return { ok: false, reason: "Resend returned no id and no error" };
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: `Resend threw: ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function trySendViaBrevo(opts: {
  to: string; toName: string; subject: string; html: string; text: string;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const brevoKey = process.env.BREVO_API_KEY;
  if (!brevoKey) return { ok: false, reason: "BREVO_API_KEY not set" };
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": brevoKey },
      body: JSON.stringify({
        sender: { name: EMAIL_SENDER.name, email: EMAIL_SENDER.email },
        to: [{ email: opts.to, name: opts.toName }],
        replyTo: { email: EMAIL_REPLY_TO, name: EMAIL_SENDER.name },
        subject: opts.subject,
        htmlContent: opts.html,
        textContent: opts.text,
        headers: {
          "List-Unsubscribe": `<mailto:${EMAIL_REPLY_TO}?subject=unsubscribe>, <${EMAIL_UNSUBSCRIBE_URL}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => res.statusText);
      return { ok: false, reason: `Brevo HTTP ${res.status}: ${body}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: `Brevo threw: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// ─── Dual-provider sender: Resend first, Brevo fallback ───────────────────────
// Returns which provider succeeded.
// Throws only if BOTH providers fail — with full error details from each.
async function sendEmailWithFallback(opts: {
  to: string; toName: string; subject: string; html: string; text: string;
}): Promise<"resend" | "brevo"> {
  const resendResult = await trySendViaResend(opts);
  if (resendResult.ok) return "resend";

  console.warn(`[email] Resend failed (${resendResult.reason}) — trying Brevo`);

  const brevoResult = await trySendViaBrevo(opts);
  if (brevoResult.ok) return "brevo";

  // Both failed — throw with full details
  throw new Error(
    `Email delivery failed for ${opts.to}.\n` +
    `  Resend: ${resendResult.reason}\n` +
    `  Brevo:  ${brevoResult.reason}`
  );
}

// ─── Email HTML: Registration Confirmation ────────────────────────────────────
const confirmationEmailHtml = (args: {
  team_name: string; member_1_name: string; member_2_name?: string;
  member_3_name?: string; member_4_name?: string;
  college_name: string; technical_event: string[]; non_technical_event: string[];
  optional_events: string[]; recipient_name: string;
}) => {
  const optionalList = args.optional_events.length > 0 ? args.optional_events.join(", ") : "None";
  const member2Row = args.member_2_name
    ? '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Member 2</td><td style="padding:8px;">' + args.member_2_name + "</td></tr>"
    : "";
  const member3Row = args.member_3_name
    ? '<tr><td style="padding:8px;color:#94a3b8;">Member 3</td><td style="padding:8px;">' + args.member_3_name + "</td></tr>"
    : "";
  const member4Row = args.member_4_name
    ? '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Member 4</td><td style="padding:8px;">' + args.member_4_name + "</td></tr>"
    : "";
  return (
    '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;background:#0f0f1a;color:#e2e8f0;border-radius:12px;">' +
    '<h1 style="color:#818cf8;margin-bottom:4px;">NEXGEN AI<br>2K27</h1>' +
    '<p style="color:#94a3b8;margin-top:0;">National Level Technical Symposium</p>' +
    '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
    '<h2 style="color:#e2e8f0;">Registration Confirmed</h2>' +
    '<p>Hi <strong>' + args.recipient_name + '</strong>, your team has been successfully registered!</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-top:16px;">' +
      '<tr><td style="padding:8px;color:#94a3b8;">Team Name</td><td style="padding:8px;font-weight:bold;">' + args.team_name + '</td></tr>' +
      '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">College</td><td style="padding:8px;">' + args.college_name + '</td></tr>' +
      '<tr><td style="padding:8px;color:#94a3b8;">Lead Member</td><td style="padding:8px;">' + args.member_1_name + '</td></tr>' +
      member2Row +
      member3Row +
      member4Row +
      '<tr><td style="padding:8px;color:#94a3b8;">Technical Events</td><td style="padding:8px;">' + args.technical_event.join(", ") + '</td></tr>' +
      '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Non-Technical Events</td><td style="padding:8px;">' + (args.non_technical_event.join(", ") || "None") + '</td></tr>' +
      '<tr><td style="padding:8px;color:#94a3b8;">Optional Events</td><td style="padding:8px;">' + optionalList + '</td></tr>' +
    '</table>' +
    '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
    '<p style="color:#94a3b8;font-size:13px;">Payment is under review. You will be notified once confirmed. See you at the event!</p>' +
    '<p style="color:#94a3b8;font-size:12px;line-height:1.5;margin-top:16px;">You are receiving this email because your team registered for NEXGEN AI 2K27 via ramcoad.com.</p>' +
    '<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:8px;">NEXGEN AI 2K27 Symposium &mdash; ramcoad.com</p>' +
    '</div>'
  );
};

// ─── Email HTML: Payment Verified / Rejected ──────────────────────────────────
const verificationEmailHtml = (args: {
  team_name: string; member_1_name: string; member_1_email: string;
  member_2_name?: string; member_2_email?: string; college_name: string;
  member_3_name?: string; member_3_email?: string;
  member_4_name?: string; member_4_email?: string;
  technical_event: string[]; non_technical_event: string[];
  optional_events: string[]; recipient_name: string; payment_verified: boolean;
}) => {
  const optionalList = args.optional_events.length > 0 ? args.optional_events.join(", ") : "None";
  const statusLabel  = args.payment_verified ? "VERIFIED \u2705" : "REJECTED \u274C";
  const statusColor  = args.payment_verified ? "#00e5ff" : "#ff4d6d";
  const member2Line = args.member_2_name && args.member_2_email
    ? "MEMBER 2: " + args.member_2_name + " (" + args.member_2_email + ")"
    : null;
  const member3Line = args.member_3_name && args.member_3_email
    ? "MEMBER 3: " + args.member_3_name + " (" + args.member_3_email + ")"
    : null;
  const member4Line = args.member_4_name && args.member_4_email
    ? "MEMBER 4: " + args.member_4_name + " (" + args.member_4_email + ")"
    : null;
  const member2Row = args.member_2_name
    ? '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Member 2</td><td style="padding:8px;">' + args.member_2_name + "</td></tr>"
    : "";
  const member3Row = args.member_3_name
    ? '<tr><td style="padding:8px;color:#94a3b8;">Member 3</td><td style="padding:8px;">' + args.member_3_name + "</td></tr>"
    : "";
  const member4Row = args.member_4_name
    ? '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Member 4</td><td style="padding:8px;">' + args.member_4_name + "</td></tr>"
    : "";

  const qrText = [
    "TEAM: " + args.team_name,
    "COLLEGE: " + args.college_name,
    "MEMBER 1: " + args.member_1_name + " (" + args.member_1_email + ")",
    ...(member2Line ? [member2Line] : []),
    ...(member3Line ? [member3Line] : []),
    ...(member4Line ? [member4Line] : []),
    "TECHNICAL: " + args.technical_event.join(", "),
    "NON-TECHNICAL: " + (args.non_technical_event.join(", ") || "None"),
    "OPTIONAL: " + optionalList,
    "PAYMENT: " + (args.payment_verified ? "VERIFIED" : "REJECTED"),
  ].join("\n");

  const qrUrl = buildQrUrl(qrText);

  const qrBlock = args.payment_verified
    ? (
      '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
      '<div style="text-align:center;">' +
        '<p style="color:#94a3b8;font-size:13px;margin-bottom:12px;">Scan this QR code at the event entrance. It contains your full team details and payment status.</p>' +
        '<img src="' + qrUrl + '" alt="Team Entry QR Code" width="220" height="220" style="border-radius:12px;border:2px solid #818cf8;background:#fff;padding:8px;" />' +
        '<p style="color:#818cf8;font-size:11px;margin-top:8px;letter-spacing:0.1em;font-family:monospace;">TEAM: ' + args.team_name + '</p>' +
      '</div>'
    )
    : (
      '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
      '<p style="color:#ff4d6d;font-size:13px;">Your payment was not verified. Please contact the organizers if you believe this is an error.</p>'
    );

  return (
    '<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;background:#0f0f1a;color:#e2e8f0;border-radius:12px;">' +
    '<h1 style="color:#818cf8;margin-bottom:4px;">NEXGEN AI<br>2K27</h1>' +
    '<p style="color:#94a3b8;margin-top:0;">National Level Technical Symposium</p>' +
    '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
    '<h2 style="color:' + statusColor + ';">Payment ' + statusLabel + '</h2>' +
    '<p>Hi <strong>' + args.recipient_name + '</strong>, your payment status has been updated.</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-top:16px;">' +
      '<tr><td style="padding:8px;color:#94a3b8;">Team Name</td><td style="padding:8px;font-weight:bold;">' + args.team_name + '</td></tr>' +
      '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">College</td><td style="padding:8px;">' + args.college_name + '</td></tr>' +
      '<tr><td style="padding:8px;color:#94a3b8;">Lead Member</td><td style="padding:8px;">' + args.member_1_name + '</td></tr>' +
      member2Row +
      member3Row +
      member4Row +
      '<tr><td style="padding:8px;color:#94a3b8;">Technical Events</td><td style="padding:8px;">' + args.technical_event.join(", ") + '</td></tr>' +
      '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Non-Technical Events</td><td style="padding:8px;">' + (args.non_technical_event.join(", ") || "None") + '</td></tr>' +
      '<tr><td style="padding:8px;color:#94a3b8;">Optional Events</td><td style="padding:8px;">' + optionalList + '</td></tr>' +
      '<tr style="background:#1e1e3a;"><td style="padding:8px;color:#94a3b8;">Payment Status</td>' +
        '<td style="padding:8px;font-weight:bold;color:' + statusColor + ';">' + statusLabel + '</td></tr>' +
    '</table>' +
    qrBlock +
    '<hr style="border-color:#1e1e3a;margin:24px 0;" />' +
    '<p style="color:#94a3b8;font-size:12px;line-height:1.5;margin-bottom:8px;">You are receiving this email because your team registered for NEXGEN AI 2K27 via ramcoad.com.</p>' +
    '<p style="color:#94a3b8;font-size:12px;text-align:center;">NEXGEN AI 2K27 Symposium &mdash; ramcoad.com</p>' +
    '</div>'
  );
};

// ─── Mutations ────────────────────────────────────────────────────────────────

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const submitRegistration = mutation({
  args: {
    team_name: v.string(), college_name: v.string(),
    member_1_name: v.string(), member_1_college_id: v.string(),
    member_1_email: v.string(), member_1_phone: v.optional(v.string()),
    member_2_name: v.optional(v.string()), member_2_college_id: v.optional(v.string()),
    member_2_email: v.optional(v.string()), member_2_phone: v.optional(v.string()),
    member_3_name: v.optional(v.string()), member_3_college_id: v.optional(v.string()),
    member_3_email: v.optional(v.string()), member_3_phone: v.optional(v.string()),
    member_4_name: v.optional(v.string()), member_4_college_id: v.optional(v.string()),
    member_4_email: v.optional(v.string()), member_4_phone: v.optional(v.string()),
    accommodation_required: v.optional(v.boolean()),
    technical_event: v.array(v.string()), non_technical_event: v.array(v.string()),
    optional_events: v.array(v.string()),
    is_ramco_team: v.optional(v.boolean()),
    payment_proof_storage_id: v.optional(v.id("_storage")),
    transaction_hash_id: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const isRamcoTeam = args.is_ramco_team === true;
    const onSpot = false;
    const paymentRequired = requiresPaymentForRegistration(isRamcoTeam, onSpot);
    const transactionHashId = paymentRequired
      ? normalizeTransactionHashId(args.transaction_hash_id)
      : undefined;
    if (paymentRequired && !args.payment_proof_storage_id) {
      throw new Error("Payment proof screenshot is required.");
    }
    const { teamMemberCount, ...normalizedArgs } = normalizeAndValidateTeamMembers(args);
    const normalizedCollegeName = isRamcoTeam ? RAMCO_COLLEGE_NAME : normalizedArgs.college_name;
    const { normalizedTeamName, registration: existing } = await findRegistrationByTeamName(ctx.db, normalizedArgs.team_name);
    if (existing) throw new Error("A team with this name is already registered. Please use a different team name.");
    assertValidEventSelection(normalizedArgs.technical_event, normalizedArgs.non_technical_event);
    const feePerMember = getFeePerMember(isRamcoTeam, onSpot);
    const registrationFeeTotal = getRegistrationFeeTotal(teamMemberCount, isRamcoTeam, onSpot);
    return await ctx.db.insert("registrations", {
      ...normalizedArgs,
      college_name: normalizedCollegeName,
      accommodation_required: args.accommodation_required === true,
      is_ramco_team: isRamcoTeam,
      on_spot: onSpot,
      payment_proof_storage_id: args.payment_proof_storage_id,
      transaction_hash_id: transactionHashId,
      team_member_count: teamMemberCount,
      fee_per_member: feePerMember,
      registration_fee_total: registrationFeeTotal,
      payment_verified: undefined,
      team_name_normalized: normalizedTeamName,
      created_at: Date.now(),
    });
  },
});

export const submitOnSpotRegistration = mutation({
  args: {
    team_name: v.string(), college_name: v.string(),
    member_1_name: v.string(), member_1_college_id: v.string(),
    member_1_email: v.string(), member_1_phone: v.optional(v.string()),
    member_2_name: v.optional(v.string()), member_2_college_id: v.optional(v.string()),
    member_2_email: v.optional(v.string()), member_2_phone: v.optional(v.string()),
    member_3_name: v.optional(v.string()), member_3_college_id: v.optional(v.string()),
    member_3_email: v.optional(v.string()), member_3_phone: v.optional(v.string()),
    member_4_name: v.optional(v.string()), member_4_college_id: v.optional(v.string()),
    member_4_email: v.optional(v.string()), member_4_phone: v.optional(v.string()),
    accommodation_required: v.optional(v.boolean()),
    technical_event: v.array(v.string()), non_technical_event: v.array(v.string()),
    optional_events: v.array(v.string()),
    is_ramco_team: v.optional(v.boolean()),
    transaction_hash_id: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const isRamcoTeam = args.is_ramco_team === true;
    const onSpot = true;
    const transactionHashId = isRamcoTeam
      ? undefined
      : normalizeTransactionHashId(args.transaction_hash_id);
    const { teamMemberCount, ...normalizedArgs } = normalizeAndValidateTeamMembers(args);
    const normalizedCollegeName = isRamcoTeam ? RAMCO_COLLEGE_NAME : normalizedArgs.college_name;
    const { normalizedTeamName, registration: existing } = await findRegistrationByTeamName(ctx.db, normalizedArgs.team_name);
    if (existing) throw new Error("A team with this name is already registered. Please use a different team name.");
    assertValidEventSelection(normalizedArgs.technical_event, normalizedArgs.non_technical_event);
    const feePerMember = getFeePerMember(isRamcoTeam, onSpot);
    const registrationFeeTotal = getRegistrationFeeTotal(teamMemberCount, isRamcoTeam, onSpot);
    const id = await ctx.db.insert("registrations", {
      ...normalizedArgs,
      college_name: normalizedCollegeName,
      accommodation_required: args.accommodation_required === true,
      is_ramco_team: isRamcoTeam,
      on_spot: onSpot,
      payment_proof_storage_id: undefined,
      transaction_hash_id: transactionHashId,
      team_member_count: teamMemberCount,
      fee_per_member: feePerMember,
      registration_fee_total: registrationFeeTotal,
      payment_verified: true,
      team_name_normalized: normalizedTeamName,
      created_at: Date.now(),
    });

    await ctx.scheduler.runAfter(0, api.registrations.sendVerificationEmail, {
      team_name: normalizedArgs.team_name,
      member_1_name: normalizedArgs.member_1_name, member_1_email: normalizedArgs.member_1_email,
      member_2_name: normalizedArgs.member_2_name, member_2_email: normalizedArgs.member_2_email,
      member_3_name: normalizedArgs.member_3_name, member_3_email: normalizedArgs.member_3_email,
      member_4_name: normalizedArgs.member_4_name, member_4_email: normalizedArgs.member_4_email,
      college_name: normalizedCollegeName,
      technical_event: normalizedArgs.technical_event, non_technical_event: normalizedArgs.non_technical_event,
      optional_events: normalizedArgs.optional_events, payment_verified: true,
    });

    return id;
  },
});

// verifyPayment: patches DB then schedules sendVerificationEmail via Convex scheduler
export const verifyPayment = mutation({
  args: { id: v.id("registrations"), verified: v.boolean() },
  handler: async (ctx, args) => {
    const reg = await ctx.db.get(args.id);
    if (!reg) return;
    await ctx.db.patch(args.id, { payment_verified: args.verified });
    await ctx.scheduler.runAfter(0, api.registrations.sendVerificationEmail, {
      team_name: reg.team_name,
      member_1_name: reg.member_1_name, member_1_email: reg.member_1_email,
      member_2_name: reg.member_2_name, member_2_email: reg.member_2_email,
      member_3_name: reg.member_3_name, member_3_email: reg.member_3_email,
      member_4_name: reg.member_4_name, member_4_email: reg.member_4_email,
      college_name: reg.college_name,
      technical_event: reg.technical_event, non_technical_event: reg.non_technical_event,
      optional_events: reg.optional_events, payment_verified: args.verified,
    });
  },
});

export const updateRegistration = mutation({
  args: {
    id: v.id("registrations"), team_name: v.string(), college_name: v.string(),
    member_1_name: v.string(), member_1_college_id: v.string(),
    member_1_email: v.string(), member_1_phone: v.optional(v.string()),
    member_2_name: v.optional(v.string()), member_2_college_id: v.optional(v.string()),
    member_2_email: v.optional(v.string()), member_2_phone: v.optional(v.string()),
    member_3_name: v.optional(v.string()), member_3_college_id: v.optional(v.string()),
    member_3_email: v.optional(v.string()), member_3_phone: v.optional(v.string()),
    member_4_name: v.optional(v.string()), member_4_college_id: v.optional(v.string()),
    member_4_email: v.optional(v.string()), member_4_phone: v.optional(v.string()),
    accommodation_required: v.optional(v.boolean()),
    technical_event: v.array(v.string()), non_technical_event: v.array(v.string()),
    is_ramco_team: v.optional(v.boolean()),
    on_spot: v.optional(v.boolean()),
    optional_events: v.array(v.string()), transaction_hash_id: v.optional(v.string()),
    payment_verified: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const current = await ctx.db.get(args.id);
    if (!current) throw new Error("Registration not found.");

    // Admin edits still accept older single-member teams; new registrations require MIN_TEAM_MEMBERS.
    const { id, teamMemberCount, ...normalizedFields } = normalizeAndValidateTeamMembers(args, LEAD_MEMBER_COUNT);
    const isRamcoTeam = normalizedFields.is_ramco_team ?? current.is_ramco_team ?? false;
    const isOnSpot = normalizedFields.on_spot ?? current.on_spot ?? false;
    const paymentRequired = requiresPaymentForRegistration(isRamcoTeam, isOnSpot);
    const normalizedCollegeName = isRamcoTeam ? RAMCO_COLLEGE_NAME : normalizedFields.college_name;
    const normalizedTransactionHashId = paymentRequired
      ? normalizeTransactionHashId(normalizedFields.transaction_hash_id ?? current.transaction_hash_id)
      : undefined;
    const paymentProofStorageId = current.payment_proof_storage_id;
    if (paymentRequired && !paymentProofStorageId) {
      throw new Error("Payment proof screenshot is required for paid event registrations.");
    }
    const { normalizedTeamName, registration: existing } = await findRegistrationByTeamName(ctx.db, normalizedFields.team_name);
    if (existing && existing._id !== args.id)
      throw new Error("Another team is already using this name. Please choose a different team name.");
    // Admin edits keep the earlier rules so older registrations can still be edited.
    assertValidEventSelection(normalizedFields.technical_event, normalizedFields.non_technical_event, false);
    const feePerMember = getFeePerMember(isRamcoTeam, isOnSpot);
    const registrationFeeTotal = getRegistrationFeeTotal(teamMemberCount, isRamcoTeam, isOnSpot);
    await ctx.db.patch(id, {
      ...normalizedFields,
      college_name: normalizedCollegeName,
      accommodation_required: normalizedFields.accommodation_required === true,
      is_ramco_team: isRamcoTeam,
      on_spot: isOnSpot,
      transaction_hash_id: normalizedTransactionHashId,
      team_member_count: teamMemberCount,
      fee_per_member: feePerMember,
      registration_fee_total: registrationFeeTotal,
      payment_verified: normalizedFields.payment_verified,
      team_name_normalized: normalizedTeamName,
    });
  },
});

export const deleteRegistration = mutation({
  args: { id: v.id("registrations") },
  handler: async (ctx, args) => {
    const reg = await ctx.db.get(args.id);
    if (reg?.payment_proof_storage_id) await ctx.storage.delete(reg.payment_proof_storage_id);
    await ctx.db.delete(args.id);
  },
});

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getAllRegistrations = query({
  args: {},
  handler: async (ctx) => ctx.db.query("registrations").order("desc").collect(),
});

export const getRegistrationByTeamName = query({
  args: { team_name: v.string() },
  handler: async (ctx, args) =>
    (await findRegistrationByTeamName(ctx.db, args.team_name)).registration,
});

export const isTeamNameAvailable = query({
  args: { team_name: v.string() },
  handler: async (ctx, args) =>
    (await findRegistrationByTeamName(ctx.db, args.team_name)).registration === null,
});

export const getPaymentProofUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => ctx.storage.getUrl(args.storageId),
});

export const adminLogin = query({
  args: { email: v.string(), password_hash: v.string() },
  handler: async (ctx, args) => {
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (!admin || admin.password_hash !== args.password_hash) return null;
    return { name: admin.name, email: admin.email };
  },
});

export const registrationDeskLogin = query({
  args: { email: v.string(), password_hash: v.string() },
  handler: async (ctx, args) => {
    if (args.email !== REGISTRATION_DESK_EMAIL) return null;
    const account = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", REGISTRATION_DESK_EMAIL))
      .first();
    if (!account || account.password_hash !== args.password_hash) return null;
    return { name: account.name, email: account.email };
  },
});

export const seedAdmin = mutation({
  args: { email: v.string(), password_hash: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (existing) return existing._id;
    return await ctx.db.insert("admins", { ...args, created_at: Date.now() });
  },
});

export const ensureRegistrationDeskAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", REGISTRATION_DESK_EMAIL))
      .first();
    if (existing) {
      if (
        existing.name !== REGISTRATION_DESK_NAME ||
        existing.password_hash !== REGISTRATION_DESK_PASSWORD_HASH
      ) {
        await ctx.db.patch(existing._id, {
          name: REGISTRATION_DESK_NAME,
          password_hash: REGISTRATION_DESK_PASSWORD_HASH,
        });
      }
      return existing._id;
    }
    return await ctx.db.insert("admins", {
      name: REGISTRATION_DESK_NAME,
      email: REGISTRATION_DESK_EMAIL,
      password_hash: REGISTRATION_DESK_PASSWORD_HASH,
      created_at: Date.now(),
    });
  },
});

// ─── Actions ─────────────────────────────────────────────────────────────────

// Confirmation email on registration submit — Resend first, Brevo fallback
export const sendConfirmationEmail = action({
  args: {
    team_name: v.string(), member_1_name: v.string(), member_1_email: v.string(),
    member_2_name: v.optional(v.string()), member_2_email: v.optional(v.string()),
    member_3_name: v.optional(v.string()), member_3_email: v.optional(v.string()),
    member_4_name: v.optional(v.string()), member_4_email: v.optional(v.string()),
    college_name: v.string(), technical_event: v.array(v.string()),
    non_technical_event: v.array(v.string()), optional_events: v.array(v.string()),
  },
  handler: async (_ctx, args) => {
    const subject = `Registration Confirmed - Team ${args.team_name} | NEXGEN AI 2K27`;
    const recipients = [
      { email: args.member_1_email, name: args.member_1_name },
      ...(args.member_2_email ? [{ email: args.member_2_email, name: args.member_2_name || "Team Member" }] : []),
      ...(args.member_3_email ? [{ email: args.member_3_email, name: args.member_3_name || "Team Member" }] : []),
      ...(args.member_4_email ? [{ email: args.member_4_email, name: args.member_4_name || "Team Member" }] : []),
    ];
    // Sequential so quota exhaustion on early recipients routes later recipients to Brevo too
    for (const { email, name } of recipients) {
      const html = confirmationEmailHtml({ ...args, recipient_name: name });
      await sendEmailWithFallback({
        to: email, toName: name, subject,
        html,
        text: htmlToPlainText(html),
      });
    }
  },
});

// Verification / rejection email — triggered by verifyPayment via Convex scheduler
// Resend first, Brevo fallback. Sequential so all members use the same provider.
export const sendVerificationEmail = action({
  args: {
    team_name: v.string(), member_1_name: v.string(), member_1_email: v.string(),
    member_2_name: v.optional(v.string()), member_2_email: v.optional(v.string()), college_name: v.string(),
    member_3_name: v.optional(v.string()), member_3_email: v.optional(v.string()),
    member_4_name: v.optional(v.string()), member_4_email: v.optional(v.string()),
    technical_event: v.array(v.string()), non_technical_event: v.array(v.string()),
    optional_events: v.array(v.string()), payment_verified: v.boolean(),
  },
  handler: async (_ctx, args) => {
    const subject = args.payment_verified
      ? `Payment Verified - Team ${args.team_name} | NEXGEN AI 2K27`
      : `Payment Rejected - Team ${args.team_name} | NEXGEN AI 2K27`;

    const recipients = [
      { email: args.member_1_email, name: args.member_1_name },
      ...(args.member_2_email ? [{ email: args.member_2_email, name: args.member_2_name || "Team Member" }] : []),
      ...(args.member_3_email ? [{ email: args.member_3_email, name: args.member_3_name || "Team Member" }] : []),
      ...(args.member_4_email ? [{ email: args.member_4_email, name: args.member_4_name || "Team Member" }] : []),
    ];

    // Track which provider succeeded for early recipients so later recipients skip Resend
    // if it already failed (quota exhausted mid-batch).
    let providerOverride: "brevo" | null = null;

    for (const { email, name } of recipients) {
      const html = verificationEmailHtml({ ...args, recipient_name: name });
      const text = htmlToPlainText(html);

      if (providerOverride === "brevo") {
        // Resend already failed for this batch — go straight to Brevo
        const brevoResult = await trySendViaBrevo({ to: email, toName: name, subject, html, text });
        if (!brevoResult.ok) throw new Error(`Brevo failed for ${email}: ${brevoResult.reason}`);
      } else {
        const provider = await sendEmailWithFallback({ to: email, toName: name, subject, html, text });
        if (provider === "brevo") providerOverride = "brevo";
      }
    }
  },
});
