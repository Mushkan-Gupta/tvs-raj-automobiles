import { validateCancelInput } from "./cancel_input.ts";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error("FAIL: " + msg);
}

const ID = "aaaaaaaa-0000-0000-0000-000000000001";

Deno.test("valid input trims and collapses spaces", () => {
  const res = validateCancelInput({
    order_id: "AAAAAAAA-0000-0000-0000-000000000001",
    reason: "  Ordered   by   mistake  ",
  });
  assert(
    res.ok &&
      res.value.order_id === ID &&
      res.value.reason === "Ordered by mistake",
    "valid input normalized",
  );

  const exact300 = validateCancelInput({
    order_id: ID,
    reason: " " + "a".repeat(300) + " ",
  });
  assert(exact300.ok && exact300.value.reason.length === 300, "exact 300 chars allowed");
});

Deno.test("bad uuid rejected", () => {
  assert(!validateCancelInput({ order_id: "not-a-uuid", reason: "Changed mind" }).ok, "bad uuid");
  assert(!validateCancelInput({ order_id: "", reason: "Changed mind" }).ok, "empty uuid");
  assert(!validateCancelInput({ reason: "Changed mind" }).ok, "missing uuid");
});

Deno.test("short reason rejected", () => {
  assert(!validateCancelInput({ order_id: ID }).ok, "missing reason");
  assert(!validateCancelInput({ order_id: ID, reason: "  " }).ok, "blank reason");
  assert(!validateCancelInput({ order_id: ID, reason: "ab" }).ok, "2 chars rejected");
  assert(!validateCancelInput({ order_id: ID, reason: "  a   b " }).ok, "collapsed < 3 rejected");
});

Deno.test("long reason rejected", () => {
  const tooLong = "a".repeat(301);
  assert(!validateCancelInput({ order_id: ID, reason: tooLong }).ok, "301 chars rejected");
});
