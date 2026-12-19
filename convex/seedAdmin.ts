import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

// Run once via Convex dashboard or CLI to create the admin user:
// npx convex run seedAdmin:run --name "Admin" --email "nexgenritad@ritrjpm.ac.in" --password_hash "<sha256 of your password>"
export const run = internalMutation({
  args: {
    name: v.string(),
    email: v.string(),
    password_hash: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (existing) {
      return { status: "already_exists", id: existing._id };
    }
    const id = await ctx.db.insert("admins", {
      name: args.name,
      email: args.email,
      password_hash: args.password_hash,
      created_at: Date.now(),
    });
    return { status: "created", id };
  },
});

// Change the admin login (email and/or password). Internal: only runs from the CLI or dashboard.
// npx convex run seedAdmin:changeLogin '{"oldEmail":"<current email>","email":"<new email>","password_hash":"<sha256 of new password>"}'
export const changeLogin = internalMutation({
  args: {
    oldEmail: v.string(),
    email: v.string(),
    password_hash: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim();
    const current = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", args.oldEmail.trim()))
      .first();
    const target = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (current) {
      if (target && target._id !== current._id) {
        // New email already has an account: update it and remove the old login.
        await ctx.db.patch(target._id, { password_hash: args.password_hash });
        await ctx.db.delete(current._id);
        return { status: "merged", id: target._id };
      }
      await ctx.db.patch(current._id, { email, password_hash: args.password_hash });
      return { status: "changed", id: current._id };
    }
    if (target) {
      await ctx.db.patch(target._id, { password_hash: args.password_hash });
      return { status: "password_updated", id: target._id };
    }
    const id = await ctx.db.insert("admins", {
      name: "Admin",
      email,
      password_hash: args.password_hash,
      created_at: Date.now(),
    });
    return { status: "created", id };
  },
});
