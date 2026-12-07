import assert from "node:assert/strict";
import { monthSeries } from "../components/records/ActivityHoursChart";

const now = new Date("2026-12-07T12:00:00");
const points = monthSeries(
  [
    { date: "2026-04-02", hours: 4 },
    { date: "2026-09-15", hours: 2, activity: true },
    { date: "2026-12-07", hours: 6, activity: true },
  ],
  now,
);

assert.deepEqual(
  points.map((point) => point.key),
  ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"],
);
assert.equal(points.find((point) => point.key === "2026-09")?.hours, 2);
assert.equal(points.find((point) => point.key === "2026-12")?.hours, 6);
assert.equal(points.find((point) => point.key === "2026-12")?.activities, 1);
assert.equal(points.some((point) => point.key === "2026-04"), false);

console.log("activity-chart.verify ok");
