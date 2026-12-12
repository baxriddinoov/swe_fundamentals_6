import { hoursSince } from "./format.js";
import { OVERDUE_AGE_HOURS } from "./policy.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const ageHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    return false;
  }

  return ageHours >= OVERDUE_AGE_HOURS;
}
