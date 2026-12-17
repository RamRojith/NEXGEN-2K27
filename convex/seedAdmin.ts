import { mutation } from "./_generated/server";
import { v } from "convex/values";

// Run once via Convex dashboard or CLI to create the admin user:
// npx convex run seedAdmin:run --name "Admin" --email "admin@nexgenai.com" --password_hash "<sha256 of your password>"
export const run = mutation({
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
