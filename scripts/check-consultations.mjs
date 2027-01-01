// Checks the rules of online consultations: four a day of each kind, then tomorrow once today is completed, and what may be sent.
import assert from "node:assert/strict";
import {
  CONSULTATIONS_PER_DAY, ageOn, availability, fileKind, formErrors, freeSlots, indiaDay, slotName, storedName,
} from "../src/lib/consultation-rules.ts";

const today = "2026-12-31";
const tomorrow = "2027-01-01";
const row = (name, day, more) => ({ name, day, ...more });
const full = (kind, day, more) => Array.from({ length: CONSULTATIONS_PER_DAY }, (_, i) => row(slotName(kind, day, i + 1), day, more));

assert.equal(CONSULTATIONS_PER_DAY, 4);
for (const kind of ["didi", "doctor"]) {
  assert.equal(availability(kind, [], today).open, today);
  assert.equal(availability(kind, full(kind, today).slice(1), today).open, today, "a freed place opens today again");
  const done = full(kind, today, { completed: true });
  assert.deepEqual(availability(kind, full(kind, today), today), { today, tomorrow, todayFull: true, cancelled: false, waiting: true, open: null });
  assert.equal(availability(kind, [...done.slice(1), full(kind, today)[0]], today).open, null, "one is still waiting");
  assert.equal(availability(kind, done, today).open, tomorrow);
  assert.equal(availability(kind, done.slice(1), today).open, today, "today has a place left");
  assert.equal(availability(kind, [...done, ...full(kind, tomorrow)], today).open, null);
  // Cancelled: closed today, and tomorrow has only the places the moved patients leave.
  const moved = full(kind, today).slice(0, 3).map((r) => ({ ...r, day: tomorrow, movedFrom: today }));
  assert.equal(availability(kind, moved, today).open, null);
  assert.equal(availability(kind, moved, today).cancelled, true);
  assert.equal(availability(kind, moved, tomorrow).open, tomorrow);
  assert.equal(freeSlots(kind, moved, tomorrow).length, 1);
  // On the carry-over day the moved patients count against its four, and the next day still waits for all four.
  const dayAfter = "2027-01-02";
  const carried = [...moved, row(freeSlots(kind, moved, tomorrow)[0], tomorrow)];
  assert.equal(new Set(carried.map((r) => r.name)).size, 4, "a new booking never takes a moved patient's name");
  assert.deepEqual(availability(kind, carried, tomorrow), { today: tomorrow, tomorrow: dayAfter, todayFull: true, cancelled: false, waiting: true, open: null });
  const carriedDone = carried.map((r) => ({ ...r, completed: true }));
  assert.equal(availability(kind, carriedDone, tomorrow).open, dayAfter);
  // Cancelled again on the carry-over day: the same patients move once more, and that day closes too.
  const movedTwice = carried.map((r) => ({ ...r, day: dayAfter, movedFrom: tomorrow }));
  assert.equal(availability(kind, movedTwice, tomorrow).open, null);
  assert.equal(availability(kind, movedTwice, dayAfter).open, null, "four carried over fill the next day");
  assert.equal(availability(kind, movedTwice.map((r) => ({ ...r, completed: true })), dayAfter).open, "2027-01-03");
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
