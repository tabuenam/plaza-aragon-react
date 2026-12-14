import { shiftPeriod, todayInHonduras, type Period } from "./format.ts";
import type { Lease, Payment, Space, SpaceVacancy } from "./types.ts";

export const AUTO_VACANCY_CUTOFF_DAY = 15;
export const AUTO_VACANCY_DEFAULT_NOTE =
  "Registro automático: local disponible sin pago de renta al día 15";

export type VacancyEvaluationSpace = Pick<Space, "id" | "status">;
export type VacancyEvaluationLease = Pick<Lease, "id" | "space_id">;
export type VacancyEvaluationPayment = Pick<
  Payment,
  "lease_id" | "payment_type" | "period_year" | "period_month" | "status"
>;
export type VacancyEvaluationExisting = Pick<
  SpaceVacancy,
  "space_id" | "period_year" | "period_month"
>;

export type AutomaticVacancyCandidate = {
  space_id: string;
  period_year: number;
  period_month: number;
  source: "auto";
  note: string;
};

export type AutomaticVacancyEvaluation = {
  eligible: boolean;
  cutoffDay: number;
  currentDay: number;
  targetPeriod: Period | null;
  candidates: AutomaticVacancyCandidate[];
};

function parseIsoDateParts(
  referenceDateIso: string
): { year: number; month: number; day: number } | null {
  const match = referenceDateIso.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Returns the immediately preceding calendar period when the Honduras day of month
 * has reached the mid-month cutoff (>= 15). Returns `null` before day 15 or on malformed dates.
 */
export function getAutomaticVacancyTargetPeriod(
  referenceDateIso: string = todayInHonduras()
): Period | null {
  const parts = parseIsoDateParts(referenceDateIso);
  if (!parts || parts.day < AUTO_VACANCY_CUTOFF_DAY) {
    return null;
  }
  return shiftPeriod({ year: parts.year, month: parts.month }, -1);
}

/**
 * Evaluates which spaces qualify for automatic vacancy registration for the previous month.
 * A space is eligible iff:
 * 1. `referenceDateIso` day >= 15 (mid-month cutoff in Honduras)
 * 2. `space.status === "available"` (excludes `"occupied"` and `"construction"`)
 * 3. No non-rejected `"rent"` payment (`status !== "rejected"`) exists for any lease of that space in `targetPeriod`
 * 4. No `space_vacancies` row already exists for `(space.id, targetPeriod.year, targetPeriod.month)`
 */
export function evaluateAutomaticVacancies(input: {
  spaces: readonly VacancyEvaluationSpace[];
  leases: readonly VacancyEvaluationLease[];
  payments: readonly VacancyEvaluationPayment[];
  existingVacancies: readonly VacancyEvaluationExisting[];
  referenceDateIso?: string;
}): AutomaticVacancyEvaluation {
  const refDate = input.referenceDateIso ?? todayInHonduras();
  const parts = parseIsoDateParts(refDate);
  const currentDay = parts?.day ?? 0;
  const targetPeriod = getAutomaticVacancyTargetPeriod(refDate);

  if (!targetPeriod) {
    return {
      eligible: false,
      cutoffDay: AUTO_VACANCY_CUTOFF_DAY,
      currentDay,
      targetPeriod: null,
      candidates: [],
    };
  }

  const leaseToSpace = new Map<string, string>();
  for (const lease of input.leases) {
    leaseToSpace.set(lease.id, lease.space_id);
  }

  const spacesWithRentPayment = new Set<string>();
  for (const payment of input.payments) {
    if ((payment.payment_type ?? "rent") !== "rent") continue;
    if (payment.status === "rejected") continue;
    if (
      payment.period_year !== targetPeriod.year ||
      payment.period_month !== targetPeriod.month
    ) {
      continue;
    }
    const spaceId = leaseToSpace.get(payment.lease_id);
    if (spaceId) {
      spacesWithRentPayment.add(spaceId);
    }
  }

  const existingSpaceIds = new Set<string>();
  for (const vacancy of input.existingVacancies) {
    if (
      vacancy.period_year === targetPeriod.year &&
      vacancy.period_month === targetPeriod.month
    ) {
      existingSpaceIds.add(vacancy.space_id);
    }
  }

  const candidates: AutomaticVacancyCandidate[] = [];
  for (const space of input.spaces) {
    if (space.status !== "available") continue;
    if (spacesWithRentPayment.has(space.id)) continue;
    if (existingSpaceIds.has(space.id)) continue;

    candidates.push({
      space_id: space.id,
      period_year: targetPeriod.year,
      period_month: targetPeriod.month,
      source: "auto",
      note: AUTO_VACANCY_DEFAULT_NOTE,
    });
  }

  return {
    eligible: true,
    cutoffDay: AUTO_VACANCY_CUTOFF_DAY,
    currentDay,
    targetPeriod,
    candidates,
  };
}

export function sortVacanciesDesc<
  T extends Pick<SpaceVacancy, "period_year" | "period_month" | "created_at">,
>(vacancies: readonly T[]): T[] {
  return [...vacancies].sort(
    (a, b) =>
      b.period_year - a.period_year ||
      b.period_month - a.period_month ||
      b.created_at.localeCompare(a.created_at)
  );
}
