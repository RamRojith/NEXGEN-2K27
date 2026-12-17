import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";
import { authComponent, createAuth } from "./betterAuth/auth";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

// CLIENT_ORIGIN should be set in Convex dashboard env vars.
const ALLOWED_ORIGIN =
  process.env.CLIENT_ORIGIN ??
  process.env.SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  "*";

// Handle preflight for /uploadPaymentProof
http.route({
  path: "/uploadPaymentProof",
  method: "OPTIONS",
  handler: httpAction(async (_, request) => {
    const headers = request.headers;
    if (
      headers.get("Origin") !== null &&
      headers.get("Access-Control-Request-Method") !== null &&
      headers.get("Access-Control-Request-Headers") !== null
    ) {
      return new Response(null, {
        status: 204,
        headers: new Headers({
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type, Digest",
          "Access-Control-Max-Age": "86400",
        }),
      });
    }
    return new Response(null, { status: 204 });
  }),
});

// Upload payment proof image → store in Convex storage → save registration
http.route({
  path: "/uploadPaymentProof",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    // Parse registration data from query params
    const url = new URL(request.url);
    const team_name = url.searchParams.get("team_name") ?? "";
    const college_name = url.searchParams.get("college_name") ?? "";
    const member_1_name = url.searchParams.get("member_1_name") ?? "";
    const member_1_college_id = url.searchParams.get("member_1_college_id") ?? "";
    const member_1_email = url.searchParams.get("member_1_email") ?? "";
    const member_1_phone = url.searchParams.get("member_1_phone") ?? undefined;
    const member_2_name = url.searchParams.get("member_2_name") ?? undefined;
    const member_2_college_id = url.searchParams.get("member_2_college_id") ?? undefined;
    const member_2_email = url.searchParams.get("member_2_email") ?? undefined;
    const member_2_phone = url.searchParams.get("member_2_phone") ?? undefined;
    const member_3_name = url.searchParams.get("member_3_name") ?? undefined;
    const member_3_college_id = url.searchParams.get("member_3_college_id") ?? undefined;
    const member_3_email = url.searchParams.get("member_3_email") ?? undefined;
    const member_3_phone = url.searchParams.get("member_3_phone") ?? undefined;
    const member_4_name = url.searchParams.get("member_4_name") ?? undefined;
    const member_4_college_id = url.searchParams.get("member_4_college_id") ?? undefined;
    const member_4_email = url.searchParams.get("member_4_email") ?? undefined;
    const member_4_phone = url.searchParams.get("member_4_phone") ?? undefined;
    const technical_event = JSON.parse(url.searchParams.get("technical_event") ?? "[]") as string[];
    const non_technical_event = JSON.parse(url.searchParams.get("non_technical_event") ?? "[]") as string[];
    const optional_events = JSON.parse(url.searchParams.get("optional_events") ?? "[]") as string[];
    const is_ramco_team = (url.searchParams.get("is_ramco_team") ?? "").toLowerCase() === "true";
    const transaction_hash_id = (url.searchParams.get("transaction_hash_id") ?? "").trim();

    if (!is_ramco_team && !transaction_hash_id) {
      return new Response(JSON.stringify({ success: false, error: "transaction_hash_id is required" }), {
        status: 400,
        headers: new Headers({
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          Vary: "origin",
        }),
      });
    }

    let storageId: Awaited<ReturnType<typeof ctx.storage.store>> | undefined;
    if (!is_ramco_team) {
      // Store the uploaded file
      const blob = await request.blob();
      storageId = await ctx.storage.store(blob);
    }

    // Save registration to DB
    await ctx.runMutation(api.registrations.submitRegistration, {
      team_name,
      college_name,
      member_1_name,
      member_1_college_id,
      member_1_email,
      member_1_phone,
      member_2_name,
      member_2_college_id,
      member_2_email,
      member_2_phone,
      member_3_name,
      member_3_college_id,
      member_3_email,
      member_3_phone,
      member_4_name,
      member_4_college_id,
      member_4_email,
      member_4_phone,
      technical_event,
      non_technical_event,
      optional_events,
      is_ramco_team,
      payment_proof_storage_id: storageId,
      transaction_hash_id: is_ramco_team ? undefined : transaction_hash_id,
    });

    return new Response(JSON.stringify({ success: true, storageId }), {
      status: 200,
      headers: new Headers({
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        Vary: "origin",
      }),
    });
  }),
});

export default http;
