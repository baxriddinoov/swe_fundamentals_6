import { hoursSince } from "./format.js";

const OVERDUE_HOURS = 24;

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const ageHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    return false;
  }

  return ageHours >= OVERDUE_HOURS;
}
