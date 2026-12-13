// =============================================================================
// cancel-my-order/index.ts
// Supabase Edge Function — customer cancels their own order (new or packed)
//
// Auth: any signed-in user (requireUser), verified as owner in SQL. Method: POST
// Body (JSON): { order_id (uuid), reason (3..300 chars) }
// Response 200: { order_no, new_status, no_change, sheet }
// =============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";
import { CORS_HEADERS, requireUser } from "../_shared/auth.ts";
import { validateCancelInput } from "../_shared/cancel_input.ts";
import { upsertOrderRow } from "../_shared/orders_sheet.ts";
import { updatePartStockCells } from "../_shared/parts_sheet.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "Invalid JSON in request body." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON in request body." }, 400);
  }

  const checked = validateCancelInput(body);
  if (!checked.ok) return jsonResponse({ error: checked.error }, 400);
  const input = checked.value;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Server configuration error." }, 500);
  }
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.rpc("customer_cancel_order", {
    p_order_id: input.order_id,
    p_user_id: auth.userId,
    p_reason: input.reason,
  });

  if (error) {
    const msg = error.message ?? "";
    if (msg === "Order not found") {
      return jsonResponse({ error: "Order not found." }, 404);
    }
    if (msg === "TOO_LATE") {
      return jsonResponse({
        error: "This order can no longer be cancelled online. Please call the shop.",
        code: "too_late",
      }, 409);
    }
    if (msg === "Cancel reason is required") {
      return jsonResponse({ error: "Cancel reason is required." }, 400);
    }
    console.error("cancel-my-order: rpc failed", msg);
    return jsonResponse({ error: "Could not cancel the order. Please try again." }, 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return jsonResponse({ error: "Could not cancel the order. Please try again." }, 500);
  }

  // Sheet copy (best effort; a Sheet problem never undoes the cancel)
  let sheet: { ok: boolean; error?: string } = { ok: true };
  if (!row.no_change) {
    const orderRes = await upsertOrderRow(input.order_id);
    const partIds: string[] = Array.isArray(row.changed_part_ids) ? row.changed_part_ids : [];
    const stockRes = partIds.length > 0 ? await updatePartStockCells(partIds) : { ok: true };
    sheet = {
      ok: orderRes.ok && stockRes.ok,
      error: [orderRes.error, stockRes.error].filter(Boolean).join(" | ") || undefined,
    };
    if (!sheet.ok) console.error("cancel-my-order: sheet sync problem", sheet.error);
  }

  return jsonResponse({
    order_no: row.order_no,
    new_status: row.new_status,
    no_change: row.no_change === true,
    sheet,
  });
});
