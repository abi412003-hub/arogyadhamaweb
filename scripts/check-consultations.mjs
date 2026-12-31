// Checks the rules of online consultations: four a day of each kind, then only tomorrow, and what may be sent.
import assert from "node:assert/strict";
import {
  CONSULTATIONS_PER_DAY, ageOn, availability, fileKind, formErrors, freeSlots, indiaDay, slotName, storedName,
} from "../src/lib/consultation-rules.ts";

const today = "2026-12-31";
const tomorrow = "2027-01-01";
const row = (name, day) => ({ name, day });
const full = (kind, day) => Array.from({ length: CONSULTATIONS_PER_DAY }, (_, i) => row(slotName(kind, day, i + 1), day));

assert.equal(CONSULTATIONS_PER_DAY, 4);
for (const kind of ["didi", "doctor"]) {
  assert.equal(availability(kind, [], today).open, today);
  assert.equal(availability(kind, full(kind, today).slice(1), today).open, today, "a freed place opens today again");
  assert.deepEqual(availability(kind, full(kind, today), today), { today, tomorrow, todayFull: true, open: tomorrow });
  assert.equal(availability(kind, [...full(kind, today), ...full(kind, tomorrow)], today).open, null);
  // The first bookings, named without their kind, still count.
  const old = [1, 2, 3].map((n) => row(`OC-${today}-${n}`, today));
  assert.deepEqual(freeSlots(kind, old, today), [slotName(kind, today, 1)]);
  assert.deepEqual(freeSlots(kind, [...old, row(slotName(kind, today, 1), today)], today), []);
}
assert.notEqual(slotName("didi", today, 1), slotName("doctor", today, 1));
assert.equal(indiaDay(Date.parse("2026-12-31T18:30:00Z")), tomorrow, "the day turns at midnight in India");

assert.equal(ageOn("1990-12-31", today), 36);
assert.equal(ageOn("1991-01-01", today), 35);
assert.equal(ageOn("2001-02-31", today), null);
assert.equal(ageOn("2027-01-01", today), null);

const form = { name: "A Person", dob: "1990-01-15", phone: "+91 90000 00001", email: "a@b.in", address: "12 Test Street", concern: "" };
assert.deepEqual(formErrors(form, today), {});
assert.deepEqual(Object.keys(formErrors({ ...form, name: "", phone: "12", email: "x" }, today)), ["name", "phone", "email"]);

const text = (s) => new TextEncoder().encode(s);
assert.equal(fileKind(text("%PDF-1.7"))?.ext, "pdf");
assert.equal(fileKind(text("<script>")), null);
assert.equal(storedName("..\\x/My report (1).exe", "pdf"), "My report _1_.pdf");
console.log("all online consultation checks passed");
