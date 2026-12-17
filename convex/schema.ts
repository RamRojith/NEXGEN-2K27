import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { tables as authTables } from "./betterAuth/schema";

export default defineSchema({
  ...authTables,
  registrations: defineTable({
    team_name: v.string(),
    team_name_normalized: v.optional(v.string()),
    college_name: v.string(),
    accommodation_required: v.optional(v.boolean()),
    member_1_name: v.string(),
    member_1_college_id: v.string(),
    member_1_email: v.string(),
    member_1_phone: v.optional(v.string()),
    member_2_name: v.optional(v.string()),
    member_2_college_id: v.optional(v.string()),
    member_2_email: v.optional(v.string()),
    member_2_phone: v.optional(v.string()),
    member_3_name: v.optional(v.string()),
    member_3_college_id: v.optional(v.string()),
    member_3_email: v.optional(v.string()),
    member_3_phone: v.optional(v.string()),
    member_4_name: v.optional(v.string()),
    member_4_college_id: v.optional(v.string()),
    member_4_email: v.optional(v.string()),
    member_4_phone: v.optional(v.string()),
    technical_event: v.array(v.string()),
    non_technical_event: v.array(v.string()),
    optional_events: v.array(v.string()),
    is_ramco_team: v.optional(v.boolean()),
    on_spot: v.optional(v.boolean()),
    payment_proof_storage_id: v.optional(v.id("_storage")),
    transaction_hash_id: v.optional(v.string()),
    team_member_count: v.optional(v.number()),
    fee_per_member: v.optional(v.number()),
    registration_fee_total: v.optional(v.number()),
    payment_verified: v.optional(v.boolean()),
    created_at: v.number(),
  })
    .index("by_team_name", ["team_name"])
    .index("by_team_name_normalized", ["team_name_normalized"])
    .index("by_college", ["college_name"]),
  admins: defineTable({
    email: v.string(),
    password_hash: v.string(),
    name: v.string(),
    created_at: v.number(),
  }).index("by_email", ["email"]),
});
