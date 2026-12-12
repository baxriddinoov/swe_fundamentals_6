import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITIES,
  PRIORITY_RANK,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return STATUS_LABELS[st] ?? "Open";
}

function assignPriority(item, age) {
  let x = PRIORITIES.LOW;
  if (item.impact === "high" || age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITIES.HIGH;
  } else if (item.impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITIES.MEDIUM;
  }

  return {
    priority: x,
    priorityRank: PRIORITY_RANK[x],
  };
}

function buildEntries(requests, nowText) {
  const d = [];
  for (const item of requests) {
    const age = hoursSince(item.createdAt, nowText);
    if (Number.isNaN(age)) {
      throw new Error(`Invalid date in request ${item.id}`);
    }

    const { priority, priorityRank } = assignPriority(item, age);
    d.push({
      id: item.id,
      priority,
      priorityRank,
      age,
      status: item.status,
      title: item.title,
    });
  }
  return d;
}

function countRequests(requests, nowText) {
  const counts = {
    n: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const item of requests) {
    counts.n += 1;
    if (Object.hasOwn(counts, item.status)) {
      counts[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function sortEntries(d) {
  return [...d].sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });
}

function formatReport(counts, d) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.n}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];

  for (const item of d) {
    lines.push(
      [
        item.id,
        item.priority,
        statusLabel(item.status),
        formatAge(item.age),
        item.title,
      ].join(" | "),
    );
  }

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = buildEntries(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sorted = sortEntries(d);
  return formatReport(counts, sorted);
}
