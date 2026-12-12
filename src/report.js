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

function statusLabel(status) {
  return STATUS_LABELS[status] ?? "Open";
}

function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

function determinePriority(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITIES.HIGH;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITIES.MEDIUM;
  }
  return PRIORITIES.LOW;
}

function buildReportEntries(requests, nowText) {
  const reportEntries = [];
  for (const request of requests) {
    const ageHours = hoursSince(request.createdAt, nowText);
    if (Number.isNaN(ageHours)) {
      throw new Error(`Invalid date in request ${request.id}`);
    }

    const priority = determinePriority(request, ageHours);
    reportEntries.push({
      id: request.id,
      priority,
      priorityRank: PRIORITY_RANK[priority],
      age: ageHours,
      status: request.status,
      title: request.title,
    });
  }
  return reportEntries;
}

function countRequests(requests, nowText) {
  const counts = {
    total: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const request of requests) {
    counts.total += 1;
    if (Object.hasOwn(counts, request.status)) {
      counts[request.status] += 1;
    }
    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function sortEntries(reportEntries) {
  return [...reportEntries].sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });
}

function formatReport(counts, sortedEntries) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];

  for (const entry of sortedEntries) {
    lines.push(
      [
        entry.id,
        entry.priority,
        statusLabel(entry.status),
        formatAge(entry.age),
        entry.title,
      ].join(" | "),
    );
  }

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const reportEntries = buildReportEntries(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sortedEntries = sortEntries(reportEntries);
  return formatReport(counts, sortedEntries);
}
