// Checks the rules of online consultations: four a day, then only tomorrow, and what may be sent.
import assert from "node:assert/strict";
import {
  CONSULTATIONS_PER_DAY, ageOn, availability, fileKind, formErrors, freeSlots, indiaDay, slotName, storedName,
} from "../src/lib/consultation-rules.ts";

const today = "2026-12-31";
const tomorrow = "2027-01-01";
const full = (day) => Array.from({ length: CONSULTATIONS_PER_DAY }, (_, i) => slotName(day, i + 1));

assert.equal(CONSULTATIONS_PER_DAY, 4);
assert.equal(availability(new Set(), today).open, today);
assert.equal(availability(new Set(full(today).slice(1)), today).open, today, "a freed place opens today again");
assert.deepEqual(availability(new Set(full(today)), today), { today, tomorrow, todayFull: true, open: tomorrow });
assert.equal(availability(new Set([...full(today), ...full(tomorrow)]), today).open, null);
assert.deepEqual(freeSlots(new Set([slotName(today, 1)]), today), full(today).slice(1));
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
