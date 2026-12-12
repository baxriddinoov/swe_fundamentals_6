# Refactoring Notes — Assignment 6

## 1. Baseline Diagnosis

Before any changes, `npm run lint` reported **0 errors and 9 warnings**, while `npm test` passed all 4 starter tests.

### Identified Code Smells & Exact Baseline Source Lines

1. **Duplicated date-difference logic (RF-01)**
   - [src/format.js](src/format.js) lines 1–10 (`hoursSince`): parses `createdAt` and `nowText` into `Date` objects, validates with `Number.isNaN`, and divides by `3600000` (ESLint warning at `9:68`).
   - [src/week.js](src/week.js) lines 6–13 (`isOverdueFor`): duplicates `new Date(createdAt)`, `new Date(nowText)`, `Number.isNaN(...)`, and `(b.getTime() - a.getTime()) / 3600000 >= 24` (ESLint warning at `13:40`).

2. **Long, high-complexity function (RF-02)**
   - [src/report.js](src/report.js) lines 28–118 (`buildMaintenanceReport`): mixes input validation, date parsing, status counting, overdue counting, priority classification, sorting, and report string formatting in a single function.
   - ESLint warnings on line `28:8`:
     - `max-lines-per-function`: 81 lines (max 40)
     - `max-statements`: 44 statements (max 18)
     - `complexity`: 17 (max 6)

3. **Hard-coded policy values & magic numbers (RF-03)**
   - [src/report.js](src/report.js) lines 4–26 (`statusRank`, `statusLabel`) and lines 68, 70, 79 (`72`, `24`, `3`): policy thresholds, priority ranks, status ranks, and display labels are embedded directly in report logic.
   - [src/week.js](src/week.js) line 13 (`24`): overdue threshold is hard-coded inside `isOverdueFor`.
   - ESLint `no-magic-numbers` warnings at `src/report.js:68:23`, `70:51`, `79:36` and `src/week.js:13:51`.

4. **Unclear names and nested branching (RF-04)**
   - [src/report.js](src/report.js) lines 12 (`st`), 33 (`d`), 34 (`n`), and 65 (`x`): cryptic single-letter/abbreviated identifiers obscure domain meaning.
   - [src/report.js](src/report.js) lines 65–74: inline `if / else if` chain mixes impact and age thresholds without named predicates.

---

## 2. Refactors Applied

### RF-01: Duplication Removal (`src/format.js`, `src/week.js`)
- **Change:** Extracted `MS_PER_HOUR = 3600000` in `src/format.js`, and updated `isOverdueFor` in `src/week.js` to call `hoursSince(createdAt, nowText)` instead of re-implementing date parsing and millisecond-to-hour conversion.
- **Benefit:** Single source of truth for date parsing, NaN handling, and hour calculation; eliminates `no-magic-numbers` warning in `src/format.js` and removes duplicated logic.

### RF-02: Function Decomposition (`src/report.js`)
- **Change:** Split `buildMaintenanceReport` into focused single-responsibility helpers:
  - `buildReportEntries` (entry construction and date validation)
  - `countRequests` (status and overdue counting)
  - `sortEntries` (priority, age, and status ordering)
  - `formatReport` (header, summary counts, and line formatting)
- **Benefit:** Reduces `buildMaintenanceReport` from 81 lines / 44 statements / complexity 17 down to well below ESLint limits (`max-lines-per-function <= 40`, `max-statements <= 18`, `complexity <= 6`), making each step independently readable and testable.

### RF-03: Policy Extraction (`src/policy.js`, `src/report.js`, `src/week.js`)
- **Change:** Created `src/policy.js` to centralize `HIGH_PRIORITY_AGE_HOURS` (72), `MEDIUM_PRIORITY_AGE_HOURS` (24), `OVERDUE_AGE_HOURS` (24), `PRIORITIES`, `PRIORITY_RANK`, `STATUS_RANK`, and `STATUS_LABELS`. Updated `src/report.js` and `src/week.js` to import these constants.
- **Benefit:** Separates business/SLA policy from calculation logic, eliminates all remaining `no-magic-numbers` warnings, and makes policy updates a single-file change.

### RF-04: Naming and Branching (`src/report.js`)
- **Change:** Renamed `d` to `reportEntries`, `n` to `counts.total`, `x` to `priority`, and `st` to `status`. Replaced the inline priority `if / else if` chain with named predicates `isHighPriority(request, ageHours)` and `isMediumPriority(request, ageHours)` used by `determinePriority(request, ageHours)`, and replaced the `statusLabel` `if` chain with a `STATUS_LABELS` lookup.
- **Benefit:** Code reads in domain terms, reduces branching complexity, and makes priority rules self-documenting.

---

## 3. Verification

- **Lint (`npm run lint`):** 0 errors, 0 warnings (down from 9 warnings). See `evidence/baseline-lint.txt` and `evidence/after-lint.txt`.
- **Tests (`npm test`):** All 4 starter tests pass after each commit and after the final edit. See `evidence/baseline-test.txt` and `evidence/after-test.txt`.
- **CLI Output (`npm start`):** Output matches `evidence/baseline-cli.txt` byte-for-byte (`evidence/after-cli.txt`).
