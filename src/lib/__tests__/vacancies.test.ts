import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AUTO_VACANCY_CUTOFF_DAY,
  AUTO_VACANCY_DEFAULT_NOTE,
  evaluateAutomaticVacancies,
  getAutomaticVacancyTargetPeriod,
  sortVacanciesDesc,
} from "../vacancies.ts";

describe("automatic monthly vacancy tracking", () => {
  describe("getAutomaticVacancyTargetPeriod", () => {
    it("returns null before day 15 of the month", () => {
      assert.equal(getAutomaticVacancyTargetPeriod("2026-12-01"), null);
      assert.equal(getAutomaticVacancyTargetPeriod("2026-12-14"), null);
    });

    it("returns the immediately preceding calendar month on day 15 or later", () => {
      assert.deepEqual(getAutomaticVacancyTargetPeriod("2026-12-15"), { year: 2026, month: 11 });
      assert.deepEqual(getAutomaticVacancyTargetPeriod("2026-12-28"), { year: 2026, month: 11 });
      assert.deepEqual(getAutomaticVacancyTargetPeriod("2026-03-31"), { year: 2026, month: 2 });
    });

    it("handles January year rollover cleanly", () => {
      assert.deepEqual(getAutomaticVacancyTargetPeriod("2027-01-15"), { year: 2026, month: 12 });
    });

    it("returns null for malformed date strings", () => {
      assert.equal(getAutomaticVacancyTargetPeriod("not-a-date"), null);
      assert.equal(getAutomaticVacancyTargetPeriod("2026-13-20"), null);
    });
  });

  describe("evaluateAutomaticVacancies", () => {
    const spaces = [
      { id: "space-avail-no-pay", status: "available" as const },
      { id: "space-avail-verified", status: "available" as const },
      { id: "space-avail-pending", status: "available" as const },
      { id: "space-avail-rejected", status: "available" as const },
      { id: "space-avail-elec-only", status: "available" as const },
      { id: "space-avail-existing", status: "available" as const },
      { id: "space-occupied", status: "occupied" as const },
      { id: "space-construction", status: "construction" as const },
    ];

    const leases = [
      { id: "l-verified", space_id: "space-avail-verified" },
      { id: "l-pending", space_id: "space-avail-pending" },
      { id: "l-rejected", space_id: "space-avail-rejected" },
      { id: "l-elec", space_id: "space-avail-elec-only" },
    ];

    const payments = [
      {
        lease_id: "l-verified",
        payment_type: "rent" as const,
        period_year: 2026,
        period_month: 11,
        status: "verified" as const,
      },
      {
        lease_id: "l-pending",
        payment_type: "rent" as const,
        period_year: 2026,
        period_month: 11,
        status: "pending" as const,
      },
      {
        lease_id: "l-rejected",
        payment_type: "rent" as const,
        period_year: 2026,
        period_month: 11,
        status: "rejected" as const,
      },
      {
        lease_id: "l-elec",
        payment_type: "electricity" as const,
        period_year: 2026,
        period_month: 11,
        status: "verified" as const,
      },
      {
        lease_id: "l-elec",
        payment_type: "rent" as const,
        period_year: 2026,
        period_month: 10,
        status: "verified" as const,
      },
    ];

    const existingVacancies = [
      { space_id: "space-avail-existing", period_year: 2026, period_month: 11 },
    ];

    it("returns ineligible before the 15th cutoff day", () => {
      const result = evaluateAutomaticVacancies({
        spaces,
        leases,
        payments,
        existingVacancies,
        referenceDateIso: "2026-12-14",
      });

      assert.equal(result.eligible, false);
      assert.equal(result.cutoffDay, AUTO_VACANCY_CUTOFF_DAY);
      assert.equal(result.currentDay, 14);
      assert.equal(result.targetPeriod, null);
      assert.deepEqual(result.candidates, []);
    });

    it("registers only available spaces without non-rejected rent payments or existing vacancies for targetPeriod", () => {
      const result = evaluateAutomaticVacancies({
        spaces,
        leases,
        payments,
        existingVacancies,
        referenceDateIso: "2026-12-15",
      });

      assert.equal(result.eligible, true);
      assert.equal(result.currentDay, 15);
      assert.deepEqual(result.targetPeriod, { year: 2026, month: 11 });

      const eligibleIds = result.candidates.map((c) => c.space_id);
      assert.deepEqual(eligibleIds, [
        "space-avail-no-pay",
        "space-avail-rejected",
        "space-avail-elec-only",
      ]);

      for (const candidate of result.candidates) {
        assert.equal(candidate.period_year, 2026);
        assert.equal(candidate.period_month, 11);
        assert.equal(candidate.source, "auto");
        assert.equal(candidate.note, AUTO_VACANCY_DEFAULT_NOTE);
      }
    });
  });

  describe("sortVacanciesDesc", () => {
    it("sorts vacancy rows newest period first", () => {
      const sorted = sortVacanciesDesc([
        { period_year: 2025, period_month: 12, created_at: "2026-01-15T00:00:00Z" },
        { period_year: 2026, period_month: 3, created_at: "2026-04-15T00:00:00Z" },
        { period_year: 2026, period_month: 11, created_at: "2026-12-15T00:00:00Z" },
      ]);

      assert.deepEqual(
        sorted.map((v) => `${v.period_year}-${v.period_month}`),
        ["2026-11", "2026-3", "2025-12"]
      );
    });
  });
});
