import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Remove expired admin and registration-desk login sessions.
crons.interval("remove expired staff sessions", { hours: 1 }, internal.registrations.cleanupExpiredSessions, {});

export default crons;
