// Pure input validation for cancel-my-order (no network).

export interface CancelInput {
  order_id: string;
  reason: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function collapseText(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

export function validateCancelInput(
  body: Record<string, unknown>,
): { ok: true; value: CancelInput } | { ok: false; error: string } {
  const order_id = collapseText(body?.order_id).toLowerCase();
  if (!UUID.test(order_id)) {
    return { ok: false, error: "order_id must be a valid UUID." };
  }

  const reason = collapseText(body?.reason);
  if (reason.length < 3) {
    return { ok: false, error: "Please give a reason for cancelling (at least 3 characters)." };
  }
  if (reason.length > 300) {
    return { ok: false, error: "Cancel reason must be 300 characters or fewer." };
  }

  return {
    ok: true,
    value: {
      order_id,
      reason,
    },
  };
}
