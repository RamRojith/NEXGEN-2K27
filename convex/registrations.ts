import { internalMutation, internalQuery, mutation, query, type DatabaseReader, type DatabaseWriter, type MutationCtx, type QueryCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";

const normalizeTeamName = (teamName: string) =>
  teamName.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");

// Events offered to new registrations, stored under the names shown on the website.
const TECHNICAL_EVENT_OPTIONS = ["HACKXPRESS", "PROJECT EXPO", "GLITCH HUNTERS"];
// Older registrations may still hold the removed "Pixel Craft 2050" event; admin edits accept it.
const LEGACY_TECHNICAL_EVENT_OPTIONS = [...TECHNICAL_EVENT_OPTIONS, "Pixel Craft 2050"];
const NON_TECHNICAL_EVENT_OPTIONS = ["MYSTIQUE", "PIXEL BLEND", "FRAME FLIX", "FUN FRENZY"];

// Earlier event names -> current names. Old values sent in (or still stored) are converted.
const OLD_EVENT_NAMES: Record<string, string> = {
  "Paper Presentation": "HACKXPRESS",
  "Project Expo": "PROJECT EXPO",
  "Duo Leveling": "GLITCH HUNTERS",
  "Treasure Hunt": "MYSTIQUE",
  "Food Frenzy": "PIXEL BLEND",
  "Cursed Crown": "FRAME FLIX",
  "Auction Arena": "FUN FRENZY",
};
const toCurrentEventNames = (events: string[]) => events.map((event) => OLD_EVENT_NAMES[event] ?? event);
const withCurrentEventNames = <T extends { technical_event: string[]; non_technical_event: string[]; optional_events: string[] }>(
  args: T
): T => ({
  ...args,
  technical_event: toCurrentEventNames(args.technical_event),
  non_technical_event: toCurrentEventNames(args.non_technical_event),
  optional_events: toCurrentEventNames(args.optional_events),
});

const hasNoDuplicates = (events: string[]) => new Set(events).size === events.length;

// New registrations: exactly 1 technical event and up to 2 non-technical events.
// Admin edits keep the legacy technical option available, and all writes enforce the non-technical cap.
const assertValidEventSelection = (
  technicalEvents: string[],
  nonTechnicalEvents: string[],
  strict = true
) => {
  const knownTechnical = strict ? TECHNICAL_EVENT_OPTIONS : LEGACY_TECHNICAL_EVENT_OPTIONS;
  if (!technicalEvents.every((e) => knownTechnical.includes(e)) || !hasNoDuplicates(technicalEvents)) {
    throw new Error("Invalid technical event selection.");
  }
  if (
    !nonTechnicalEvents.every((e) => NON_TECHNICAL_EVENT_OPTIONS.includes(e)) ||
    !hasNoDuplicates(nonTechnicalEvents)
  ) {
    throw new Error("Invalid non-technical event selection.");
  }
  if (nonTechnicalEvents.length > 2) {
    throw new Error("You can select a maximum of 2 non-technical events.");
  }
  if (!strict) {
    if (technicalEvents.length > 2) throw new Error("A team can have at most 2 technical events.");
    return;
  }
  if (technicalEvents.length !== 1) {
    throw new Error(
      technicalEvents.length > 1 ? "Only 1 Technical Event can be selected." : "Select 1 Technical Event."
    );
  }
};

type MemberIdCardArgs = {
  member_1_id_card_storage_id?: Id<"_storage">;
  member_2_id_card_storage_id?: Id<"_storage">;
  member_3_id_card_storage_id?: Id<"_storage">;
  member_4_id_card_storage_id?: Id<"_storage">;
};

// Every team member who is part of the registration must have uploaded an ID card.
const collectMemberIdCards = (
  members: { member_2_name?: string; member_3_name?: string; member_4_name?: string },
  args: MemberIdCardArgs
) => {
  const present = [true, Boolean(members.member_2_name), Boolean(members.member_3_name), Boolean(members.member_4_name)];
  const ids = [
    args.member_1_id_card_storage_id,
    args.member_2_id_card_storage_id,
    args.member_3_id_card_storage_id,
    args.member_4_id_card_storage_id,
  ];
  present.forEach((isPresent, index) => {
    if (isPresent && !ids[index]) throw new Error(`Member ${index + 1} ID card upload is required.`);
  });
  return {
    member_1_id_card_storage_id: ids[0],
    member_2_id_card_storage_id: present[1] ? ids[1] : undefined,
    member_3_id_card_storage_id: present[2] ? ids[2] : undefined,
    member_4_id_card_storage_id: present[3] ? ids[3] : undefined,
  };
};

const LEAD_MEMBER_COUNT = 1; // Member 1 is always present
const MIN_TEAM_MEMBERS = 2;
const MAX_TEAM_MEMBERS = 4;
// Fee per member (student); one fee covers all events the team selects.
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

// Team total: members x fee per member. It does not depend on the number of events selected.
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

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const normalizeCollegeId = (collegeId: string) => collegeId.trim().replace(/\s+/g, "").toUpperCase();
const optionalEmail = (email: string | undefined) => {
  const cleaned = cleanOptional(email);
  return cleaned === undefined ? undefined : normalizeEmail(cleaned);
};
const optionalCollegeId = (collegeId: string | undefined) => {
  const cleaned = cleanOptional(collegeId);
  return cleaned === undefined ? undefined : normalizeCollegeId(cleaned);
};

const normalizeTransactionHashId = (transactionHashId: string | undefined) => {
  const normalized = cleanOptional(transactionHashId);
  if (!normalized) throw new Error("Transaction ID is required.");
  // Stored without spaces and in capitals so the same UTR is always recognised.
  return normalized.replace(/\s+/g, "").toUpperCase();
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
    member_1_college_id: normalizeCollegeId(args.member_1_college_id),
    member_1_email: normalizeEmail(args.member_1_email),
    member_1_phone: cleanOptional(args.member_1_phone),
    member_2_name: cleanOptional(args.member_2_name),
    member_2_college_id: optionalCollegeId(args.member_2_college_id),
    member_2_email: optionalEmail(args.member_2_email),
    member_2_phone: cleanOptional(args.member_2_phone),
    member_3_name: cleanOptional(args.member_3_name),
    member_3_college_id: optionalCollegeId(args.member_3_college_id),
    member_3_email: optionalEmail(args.member_3_email),
    member_3_phone: cleanOptional(args.member_3_phone),
    member_4_name: cleanOptional(args.member_4_name),
    member_4_college_id: optionalCollegeId(args.member_4_college_id),
    member_4_email: optionalEmail(args.member_4_email),
    member_4_phone: cleanOptional(args.member_4_phone),
  };

  const requiredFields: Array<{ label: string; value: string }> = [
    { label: "Team name", value: normalized.team_name },
    { label: "College name", value: normalized.college_name },
    { label: "Member 1 name", value: normalized.member_1_name },
    { label: "Member 1 Register Number", value: normalized.member_1_college_id },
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
      throw new Error(`Member ${member.index} details are incomplete. Fill name, Register Number, email, and phone.`);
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

// ─── Staff sessions (admin page + registration desk) ──────────────────────────
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;
type StaffRole = "admin" | "desk";

const createSessionToken = () => {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const findStaffSession = async (ctx: QueryCtx | MutationCtx, token: string) => {
  if (!token) return null;
  return await ctx.db
    .query("admin_sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
};

// Queries: a session is valid while it exists; expired sessions are removed by the hourly cleanup job.
const getStaffSession = async (ctx: QueryCtx, token: string, roles: StaffRole[]) => {
  const session = await findStaffSession(ctx, token);
  return session && roles.includes(session.role) ? session : null;
};

// Mutations: the session must exist, have an allowed role, and not be expired.
const requireStaffSession = async (ctx: MutationCtx, token: string, roles: StaffRole[]) => {
  const session = await findStaffSession(ctx, token);
  if (!session || !roles.includes(session.role) || session.expires_at <= Date.now()) {
    throw new ConvexError("Your session has expired. Please log in again.");
  }
  return session;
};

const startStaffSession = async (ctx: MutationCtx, account: Doc<"admins">, role: StaffRole) => {
  const token = createSessionToken();
  await ctx.db.insert("admin_sessions", {
    token,
    admin_id: account._id,
    email: account.email,
    role,
    expires_at: Date.now() + SESSION_DURATION_MS,
  });
  return { name: account.name, email: account.email, token };
};

// ─── Team members ─────────────────────────────────────────────────────────────
type TeamMember = { index: number; name: string; collegeId: string; email: string; phone: string };

// The members actually listed on a registration (a member exists when their name is filled in).
const getTeamMembers = (reg: RegistrationMemberFields): TeamMember[] => {
  const slots = [
    [reg.member_1_name, reg.member_1_college_id, reg.member_1_email, reg.member_1_phone],
    [reg.member_2_name, reg.member_2_college_id, reg.member_2_email, reg.member_2_phone],
    [reg.member_3_name, reg.member_3_college_id, reg.member_3_email, reg.member_3_phone],
    [reg.member_4_name, reg.member_4_college_id, reg.member_4_email, reg.member_4_phone],
  ];
  return slots.flatMap(([name, collegeId, email, phone], index) =>
    name ? [{ index: index + 1, name, collegeId: collegeId ?? "", email: email ?? "", phone: phone ?? "" }] : []
  );
};

// ─── One student, one team ────────────────────────────────────────────────────
const findTeamByMemberEmail = [
  (db: DatabaseReader, email: string) =>
    db.query("registrations").withIndex("by_member_1_email", (q) => q.eq("member_1_email", email)).first(),
  (db: DatabaseReader, email: string) =>
    db.query("registrations").withIndex("by_member_2_email", (q) => q.eq("member_2_email", email)).first(),
  (db: DatabaseReader, email: string) =>
    db.query("registrations").withIndex("by_member_3_email", (q) => q.eq("member_3_email", email)).first(),
  (db: DatabaseReader, email: string) =>
    db.query("registrations").withIndex("by_member_4_email", (q) => q.eq("member_4_email", email)).first(),
];
const findTeamByMemberCollegeId = [
  (db: DatabaseReader, collegeId: string) =>
    db.query("registrations").withIndex("by_member_1_college_id", (q) => q.eq("member_1_college_id", collegeId)).first(),
  (db: DatabaseReader, collegeId: string) =>
    db.query("registrations").withIndex("by_member_2_college_id", (q) => q.eq("member_2_college_id", collegeId)).first(),
  (db: DatabaseReader, collegeId: string) =>
    db.query("registrations").withIndex("by_member_3_college_id", (q) => q.eq("member_3_college_id", collegeId)).first(),
  (db: DatabaseReader, collegeId: string) =>
    db.query("registrations").withIndex("by_member_4_college_id", (q) => q.eq("member_4_college_id", collegeId)).first(),
];

// A student (same email or Register Number) can belong to only one team.
const assertStudentsNotInOtherTeams = async (db: DatabaseReader, members: TeamMember[]) => {
  const emails = new Set<string>();
  const collegeIds = new Set<string>();
  for (const member of members) {
    if (emails.has(member.email)) {
      throw new ConvexError(`Member ${member.index} has the same email as another member of this team.`);
    }
    if (collegeIds.has(member.collegeId)) {
      throw new ConvexError(`Member ${member.index} has the same Register Number as another member of this team.`);
    }
    emails.add(member.email);
    collegeIds.add(member.collegeId);
  }
  for (const member of members) {
    for (const find of findTeamByMemberEmail) {
      if (await find(db, member.email)) {
        throw new ConvexError(
          `Member ${member.index} (${member.email}) is already registered in another team. A student can join only one team.`
        );
      }
    }
    for (const find of findTeamByMemberCollegeId) {
      if (await find(db, member.collegeId)) {
        throw new ConvexError(
          `Member ${member.index} (Register Number ${member.collegeId}) is already registered in another team. A student can join only one team.`
        );
      }
    }
  }
};

// ─── Payment checks ───────────────────────────────────────────────────────────
// One payment (transaction ID / UTR) can be used by only one team.
const assertTransactionIdNotUsed = async (db: DatabaseReader, transactionHashId: string | undefined) => {
  if (!transactionHashId) return;
  const usedBy = await db
    .query("registrations")
    .withIndex("by_transaction_hash_id", (q) => q.eq("transaction_hash_id", transactionHashId))
    .first();
  if (usedBy) {
    throw new ConvexError(
      "This transaction ID (UTR) has already been used by another team. Each team must submit its own payment."
    );
  }
};

// Uploaded screenshots and ID cards must be real image files of a sensible size.
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MIN_IMAGE_BYTES = 5 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const assertValidImageUpload = async (ctx: MutationCtx, storageId: Id<"_storage"> | undefined, label: string) => {
  if (!storageId) return;
  const file = await ctx.db.system.get("_storage", storageId);
  if (!file) throw new ConvexError(`${label} upload was not found. Please upload it again.`);
  if (!file.contentType || !ALLOWED_IMAGE_TYPES.has(file.contentType)) {
    throw new ConvexError(`${label} must be a JPG, PNG or WebP image.`);
  }
  if (file.size < MIN_IMAGE_BYTES) {
    throw new ConvexError(`${label} is too small to read. Please upload a clear screenshot or photo.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ConvexError(`${label} is larger than 10 MB. Please upload a smaller image.`);
  }
};

// ─── Event names and admin reports ────────────────────────────────────────────
// Events in the order shown on the site.
const EVENT_CATALOG: Array<{ key: string; name: string; category: "Technical" | "Non-Technical" }> = [
  ...TECHNICAL_EVENT_OPTIONS.map((name) => ({ key: name, name, category: "Technical" as const })),
  ...NON_TECHNICAL_EVENT_OPTIONS.map((name) => ({ key: name, name, category: "Non-Technical" as const })),
];
// Upper bound on registrations read by one admin report.
const MAX_REGISTRATIONS_READ = 5000;

// Public status check shows emails only partly.
const maskEmail = (email: string | undefined) => {
  if (!email) return undefined;
  const [local, domain] = email.split("@");
  return domain ? `${local.slice(0, 2)}***@${domain}` : "***";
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
    member_1_id_card_storage_id: v.optional(v.id("_storage")),
    member_2_id_card_storage_id: v.optional(v.id("_storage")),
    member_3_id_card_storage_id: v.optional(v.id("_storage")),
    member_4_id_card_storage_id: v.optional(v.id("_storage")),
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
    const { teamMemberCount, ...normalizedArgs } = normalizeAndValidateTeamMembers(withCurrentEventNames(args));
    const normalizedCollegeName = isRamcoTeam ? RAMCO_COLLEGE_NAME : normalizedArgs.college_name;
    const { normalizedTeamName, registration: existing } = await findRegistrationByTeamName(ctx.db, normalizedArgs.team_name);
    if (existing) throw new Error("A team with this name is already registered. Please use a different team name.");
    assertValidEventSelection(normalizedArgs.technical_event, normalizedArgs.non_technical_event);
    const memberIdCards = collectMemberIdCards(normalizedArgs, args);
    await assertStudentsNotInOtherTeams(ctx.db, getTeamMembers(normalizedArgs));
    await assertTransactionIdNotUsed(ctx.db, transactionHashId);
    if (paymentRequired) await assertValidImageUpload(ctx, args.payment_proof_storage_id, "Payment screenshot");
    const idCardIds = [
      memberIdCards.member_1_id_card_storage_id,
      memberIdCards.member_2_id_card_storage_id,
      memberIdCards.member_3_id_card_storage_id,
      memberIdCards.member_4_id_card_storage_id,
    ];
    for (const [index, idCardId] of idCardIds.entries()) {
      await assertValidImageUpload(ctx, idCardId, `Member ${index + 1} ID card`);
    }
    const feePerMember = getFeePerMember(isRamcoTeam, onSpot);
    const registrationFeeTotal = getRegistrationFeeTotal(teamMemberCount, isRamcoTeam, onSpot);
    return await ctx.db.insert("registrations", {
      ...normalizedArgs,
      college_name: normalizedCollegeName,
      accommodation_required: args.accommodation_required === true,
      is_ramco_team: isRamcoTeam,
      on_spot: onSpot,
      payment_proof_storage_id: paymentRequired ? args.payment_proof_storage_id : undefined,
      ...memberIdCards,
      transaction_hash_id: transactionHashId,
      team_member_count: teamMemberCount,
      fee_per_member: feePerMember,
      registration_fee_total: registrationFeeTotal,
      // RIT teams pay nothing, so there is no payment for the admin to verify.
      payment_verified: isRamcoTeam ? true : undefined,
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
    token: v.string(),
  },
  handler: async (ctx, { token, ...args }) => {
    await requireStaffSession(ctx, token, ["desk", "admin"]);
    const isRamcoTeam = args.is_ramco_team === true;
    const onSpot = true;
    const transactionHashId = isRamcoTeam
      ? undefined
      : normalizeTransactionHashId(args.transaction_hash_id);
    const { teamMemberCount, ...normalizedArgs } = normalizeAndValidateTeamMembers(withCurrentEventNames(args));
    const normalizedCollegeName = isRamcoTeam ? RAMCO_COLLEGE_NAME : normalizedArgs.college_name;
    const { normalizedTeamName, registration: existing } = await findRegistrationByTeamName(ctx.db, normalizedArgs.team_name);
    if (existing) throw new Error("A team with this name is already registered. Please use a different team name.");
    assertValidEventSelection(normalizedArgs.technical_event, normalizedArgs.non_technical_event);
    await assertStudentsNotInOtherTeams(ctx.db, getTeamMembers(normalizedArgs));
    await assertTransactionIdNotUsed(ctx.db, transactionHashId);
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

    return id;
  },
});

// verifyPayment: marks a team's payment as verified or rejected.
export const verifyPayment = mutation({
  args: { id: v.id("registrations"), verified: v.boolean(), token: v.string() },
  handler: async (ctx, args) => {
    await requireStaffSession(ctx, args.token, ["admin"]);
    const reg = await ctx.db.get(args.id);
    if (!reg) return;
    await ctx.db.patch(args.id, { payment_verified: args.verified });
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
    token: v.string(),
  },
  handler: async (ctx, { token, ...args }) => {
    await requireStaffSession(ctx, token, ["admin"]);
    const current = await ctx.db.get(args.id);
    if (!current) throw new Error("Registration not found.");

    // Admin edits still accept older single-member teams; new registrations require MIN_TEAM_MEMBERS.
    const { id, teamMemberCount, ...normalizedFields } = normalizeAndValidateTeamMembers(withCurrentEventNames(args), LEAD_MEMBER_COUNT);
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
  args: { id: v.id("registrations"), token: v.string() },
  handler: async (ctx, args) => {
    await requireStaffSession(ctx, args.token, ["admin"]);
    const reg = await ctx.db.get(args.id);
    const storedFiles = [
      reg?.payment_proof_storage_id,
      reg?.member_1_id_card_storage_id,
      reg?.member_2_id_card_storage_id,
      reg?.member_3_id_card_storage_id,
      reg?.member_4_id_card_storage_id,
    ];
    for (const storageId of storedFiles) {
      // Skip files that are already gone, so the registration can still be deleted.
      if (storageId && (await ctx.db.system.get("_storage", storageId))) await ctx.storage.delete(storageId);
    }
    await ctx.db.delete(args.id);
  },
});

// ─── Queries ──────────────────────────────────────────────────────────────────

// Admin only: returns null when the session is missing or expired.
export const getAllRegistrations = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!(await getStaffSession(ctx, args.token, ["admin"]))) return null;
    return await ctx.db.query("registrations").order("desc").take(MAX_REGISTRATIONS_READ);
  },
});

// Public status check: returns only what the status screen shows, with emails partly hidden.
export const getRegistrationByTeamName = query({
  args: { team_name: v.string() },
  handler: async (ctx, args) => {
    const reg = (await findRegistrationByTeamName(ctx.db, args.team_name)).registration;
    if (!reg) return null;
    return {
      team_name: reg.team_name,
      college_name: reg.college_name,
      accommodation_required: reg.accommodation_required,
      is_ramco_team: reg.is_ramco_team,
      payment_verified: reg.payment_verified,
      on_spot: reg.on_spot,
      fee_per_member: reg.fee_per_member,
      registration_fee_total: reg.registration_fee_total,
      technical_event: reg.technical_event,
      non_technical_event: reg.non_technical_event,
      member_1_name: reg.member_1_name,
      member_1_email: maskEmail(reg.member_1_email),
      member_2_name: reg.member_2_name,
      member_2_email: maskEmail(reg.member_2_email),
      member_3_name: reg.member_3_name,
      member_3_email: maskEmail(reg.member_3_email),
      member_4_name: reg.member_4_name,
      member_4_email: maskEmail(reg.member_4_email),
    };
  },
});

export const isTeamNameAvailable = query({
  args: { team_name: v.string() },
  handler: async (ctx, args) =>
    (await findRegistrationByTeamName(ctx.db, args.team_name)).registration === null,
});

// Admin only: link to an uploaded payment screenshot or ID card.
export const getPaymentProofUrl = query({
  args: { storageId: v.id("_storage"), token: v.string() },
  handler: async (ctx, args) => {
    if (!(await getStaffSession(ctx, args.token, ["admin"]))) return null;
    return await ctx.storage.getUrl(args.storageId);
  },
});

// Admin login: returns a session token used by every admin function.
export const adminLogin = mutation({
  args: { email: v.string(), password_hash: v.string() },
  handler: async (ctx, args) => {
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", args.email.trim().toLowerCase()))
      .first();
    // The registration desk account cannot open the admin page.
    if (!admin || admin.email.toLowerCase() === REGISTRATION_DESK_EMAIL || admin.password_hash !== args.password_hash) return null;
    return await startStaffSession(ctx, admin, "admin");
  },
});

// Registration desk login: returns a desk session token.
export const registrationDeskLogin = mutation({
  args: { email: v.string(), password_hash: v.string() },
  handler: async (ctx, args) => {
    if (args.email !== REGISTRATION_DESK_EMAIL) return null;
    const account = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", REGISTRATION_DESK_EMAIL))
      .first();
    if (!account || account.password_hash !== args.password_hash) return null;
    return await startStaffSession(ctx, account, "desk");
  },
});

export const logoutSession = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await findStaffSession(ctx, args.token);
    if (session) await ctx.db.delete(session._id);
    return null;
  },
});

// Lets the admin page and the desk check that a saved login is still valid.
export const validateStaffSession = query({
  args: { token: v.string(), role: v.union(v.literal("admin"), v.literal("desk")) },
  handler: async (ctx, args) => {
    const session = await getStaffSession(ctx, args.token, [args.role]);
    return session ? { email: session.email, role: session.role } : null;
  },
});

// Removes expired login sessions (runs hourly, see crons.ts).
export const cleanupExpiredSessions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query("admin_sessions")
      .withIndex("by_expires_at", (q) => q.lt("expires_at", Date.now()))
      .take(500);
    for (const session of expired) await ctx.db.delete(session._id);
    return expired.length;
  },
});

// ─── Event-wise statistics (admin) ────────────────────────────────────────────
// Counts come from the saved registrations: a team counts once per event it selected,
// and its students are the members listed on the registration.
export const getEventStatistics = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!(await getStaffSession(ctx, args.token, ["admin"]))) return null;
    const registrations = await ctx.db.query("registrations").order("asc").take(MAX_REGISTRATIONS_READ);

    type EventTeam = {
      id: Id<"registrations">;
      team_name: string;
      college_name: string;
      is_ramco_team: boolean;
      on_spot: boolean;
      payment_verified: boolean | null;
      member_count: number;
      members: Array<{ index: number; name: string; college_id: string; email: string; phone: string }>;
    };
    type EventEntry = {
      key: string;
      name: string;
      category: "Technical" | "Non-Technical";
      legacy: boolean;
      teams: EventTeam[];
    };
    const events = new Map<string, EventEntry>(
      EVENT_CATALOG.map((event) => [event.key, { ...event, legacy: false, teams: [] }])
    );

    for (const reg of registrations) {
      const members = getTeamMembers(reg).map((member) => ({
        index: member.index,
        name: member.name,
        college_id: member.collegeId,
        email: member.email,
        phone: member.phone,
      }));
      const team: EventTeam = {
        id: reg._id,
        team_name: reg.team_name,
        college_name: reg.college_name,
        is_ramco_team: reg.is_ramco_team === true,
        on_spot: reg.on_spot === true,
        payment_verified: reg.payment_verified ?? null,
        member_count: members.length,
        members,
      };
      // A Set so a team is never counted twice for the same event.
      for (const eventKey of new Set(toCurrentEventNames([...reg.technical_event, ...reg.non_technical_event]))) {
        let entry = events.get(eventKey);
        if (!entry) {
          entry = {
            key: eventKey,
            name: eventKey.toUpperCase(),
            category: reg.technical_event.includes(eventKey) ? "Technical" : "Non-Technical",
            legacy: true,
            teams: [],
          };
          events.set(eventKey, entry);
        }
        entry.teams.push(team);
      }
    }

    return {
      truncated: registrations.length === MAX_REGISTRATIONS_READ,
      events: [...events.values()].map((entry) => ({
        ...entry,
        team_count: entry.teams.length,
        participant_count: entry.teams.reduce((sum, team) => sum + team.member_count, 0),
      })),
    };
  },
});

// Event-wise name list for the Convex dashboard (Functions > registrations:eventWiseNameList > Run).
// Internal, so the website cannot call it. verifiedOnly: true lists only verified teams.
export const eventWiseNameList = internalQuery({
  args: { verifiedOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const registrations = await ctx.db.query("registrations").order("asc").take(MAX_REGISTRATIONS_READ);
    type ListedTeam = { team: string; college: string; status: string; members: string[] };
    const lists = new Map<string, ListedTeam[]>(EVENT_CATALOG.map((event) => [event.name, []]));
    for (const reg of registrations) {
      if (args.verifiedOnly === true && reg.payment_verified !== true) continue;
      const team: ListedTeam = {
        team: reg.team_name,
        college: reg.college_name,
        status: reg.payment_verified === true ? "Verified" : reg.payment_verified === false ? "Rejected" : "Pending",
        members: getTeamMembers(reg).map((member) => `${member.name} (${member.collegeId})`),
      };
      for (const event of new Set(toCurrentEventNames([...reg.technical_event, ...reg.non_technical_event]))) {
        const teams = lists.get(event) ?? [];
        teams.push(team);
        lists.set(event, teams);
      }
    }
    return [...lists].map(([event, teams]) => ({
      event,
      team_count: teams.length,
      student_count: teams.reduce((sum, team) => sum + team.members.length, 0),
      teams,
    }));
  },
});

// One-off: rewrites stored event names to the current website names.
// Run: npx convex run registrations:renameStoredEvents (add --prod for the live deployment).
export const renameStoredEvents = internalMutation({
  args: {},
  handler: async (ctx) => {
    let updated = 0;
    for await (const reg of ctx.db.query("registrations")) {
      const renamed = withCurrentEventNames(reg);
      const changed = (["technical_event", "non_technical_event", "optional_events"] as const).some(
        (field) => renamed[field].join("|") !== reg[field].join("|")
      );
      if (!changed) continue;
      await ctx.db.patch(reg._id, {
        technical_event: renamed.technical_event,
        non_technical_event: renamed.non_technical_event,
        optional_events: renamed.optional_events,
      });
      updated += 1;
    }
    return { updated };
  },
});

// ─── Data integrity report (admin, read-only) ─────────────────────────────────
// Lists inconsistencies in saved registrations. It never changes any data.
export const getDataIntegrityReport = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!(await getStaffSession(ctx, args.token, ["admin"]))) return null;
    const registrations = await ctx.db.query("registrations").take(MAX_REGISTRATIONS_READ);
    const knownEvents = new Set([...TECHNICAL_EVENT_OPTIONS, ...NON_TECHNICAL_EVENT_OPTIONS]);
    const issues: Array<{ type: string; teams: string[]; detail: string }> = [];
    const teamsByName = new Map<string, Set<string>>();
    const teamsByEmail = new Map<string, Set<string>>();
    const teamsByCollegeId = new Map<string, Set<string>>();
    const teamsByTransactionId = new Map<string, Set<string>>();
    const teamsByScreenshot = new Map<string, Set<string>>();
    const addTo = (map: Map<string, Set<string>>, key: string, teamName: string) => {
      if (!key) return;
      const teams = map.get(key) ?? new Set<string>();
      teams.add(teamName);
      map.set(key, teams);
    };

    for (const reg of registrations) {
      const members = getTeamMembers(reg);
      if (reg.team_member_count === undefined) {
        issues.push({ type: "Team size missing", teams: [reg.team_name], detail: `No team size is stored; ${members.length} members are listed.` });
      } else if (reg.team_member_count !== members.length) {
        issues.push({
          type: "Team size mismatch",
          teams: [reg.team_name],
          detail: `Stored team size is ${reg.team_member_count}, but ${members.length} members are listed.`,
        });
      }
      const allEvents = [...reg.technical_event, ...reg.non_technical_event];
      const repeated = [...new Set(allEvents.filter((event, index) => allEvents.indexOf(event) !== index))];
      if (repeated.length > 0) {
        issues.push({ type: "Duplicate event", teams: [reg.team_name], detail: `Selected more than once: ${repeated.join(", ")}.` });
      }
      const unknown = [...new Set(allEvents.filter((event) => !knownEvents.has(event)))];
      if (unknown.length > 0) {
        issues.push({ type: "Removed or unknown event", teams: [reg.team_name], detail: `Not a current event: ${unknown.join(", ")}.` });
      }
      for (const member of members) {
        if (!member.email || !member.collegeId || !member.phone) {
          issues.push({
            type: "Incomplete member details",
            teams: [reg.team_name],
            detail: `Member ${member.index} (${member.name}) is missing an email, Register Number or phone.`,
          });
        }
        addTo(teamsByEmail, member.email ? normalizeEmail(member.email) : "", reg.team_name);
        addTo(teamsByCollegeId, member.collegeId ? normalizeCollegeId(member.collegeId) : "", reg.team_name);
      }
      addTo(teamsByName, reg.team_name_normalized ?? normalizeTeamName(reg.team_name), reg.team_name);
      if (reg.transaction_hash_id) {
        addTo(teamsByTransactionId, reg.transaction_hash_id.replace(/\s+/g, "").toUpperCase(), reg.team_name);
      }
      if (reg.payment_proof_storage_id) {
        // Identical files have the same SHA-256 fingerprint in Convex storage.
        const proof = await ctx.db.system.get("_storage", reg.payment_proof_storage_id);
        if (proof) addTo(teamsByScreenshot, proof.sha256, reg.team_name);
      }
    }

    for (const [, teams] of teamsByName) {
      if (teams.size > 1) issues.push({ type: "Duplicate team name", teams: [...teams], detail: "These team names are the same apart from spacing or capitals." });
    }
    for (const [email, teams] of teamsByEmail) {
      if (teams.size > 1) issues.push({ type: "Student in more than one team", teams: [...teams], detail: `Email ${email} is listed in ${teams.size} teams.` });
    }
    for (const [transactionId, teams] of teamsByTransactionId) {
      if (teams.size > 1) issues.push({ type: "Same transaction ID in more than one team", teams: [...teams], detail: `Transaction ID ${transactionId} is used by ${teams.size} teams.` });
    }
    for (const [, teams] of teamsByScreenshot) {
      if (teams.size > 1) issues.push({ type: "Same payment screenshot in more than one team", teams: [...teams], detail: `${teams.size} teams uploaded an identical payment screenshot.` });
    }
    for (const [collegeId, teams] of teamsByCollegeId) {
      if (teams.size > 1) issues.push({ type: "Student in more than one team", teams: [...teams], detail: `Register Number ${collegeId} is listed in ${teams.size} teams.` });
    }

    return { checked_teams: registrations.length, truncated: registrations.length === MAX_REGISTRATIONS_READ, issues };
  },
});

// Internal: run from the CLI or dashboard only.
export const seedAdmin = internalMutation({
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
