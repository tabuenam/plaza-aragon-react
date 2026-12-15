"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { createVacancyAction, deleteVacancyAction } from "@/app/admin/actions";
import { AdminDialog } from "@/app/admin/admin-dialog";
import { useAdminToast } from "@/app/admin/admin-toast";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { currentPeriod, MONTHS, shiftPeriod, shortMonth } from "@/lib/format";
import type { FormState, SpaceVacancy } from "@/lib/types";
import { MAX_VACANCY_NOTE_LENGTH } from "@/lib/validation";

const initialState: FormState = { ok: true, message: "" };

function VacancyItemRow({ vacancy }: { vacancy: SpaceVacancy }) {
  const { notify } = useAdminToast();
  const [isPending, startTransition] = useTransition();

  const [, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await deleteVacancyAction(prev, formData);
    if (result.message) {
      notify(result.message, result.ok ? "success" : "error");
    }
    return result;
  }, initialState);

  const periodLabel = `${MONTHS[vacancy.period_month - 1]} ${vacancy.period_year}`;
  const isAuto = vacancy.source === "auto";

  function handleDelete() {
    if (!window.confirm(`¿Eliminar el registro de vacancia de ${periodLabel}?`)) {
      return;
    }
    const fd = new FormData();
    fd.set("vacancy_id", vacancy.id);
    startTransition(async () => {
      await formAction(fd);
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-crema/90 bg-arena/40 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-bold text-tinta">
            {shortMonth(vacancy.period_month)} {vacancy.period_year}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              isAuto
                ? "bg-maiz-claro text-[#734d08] ring-1 ring-maiz/35"
                : "bg-barro-claro text-barro ring-1 ring-barro/25"
            }`}
          >
            {isAuto ? "Auto" : "Manual"}
          </span>
        </div>
        {vacancy.note && (
          <p className="text-xs leading-snug text-piedra break-words">{vacancy.note}</p>
        )}
      </div>

      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        aria-label={`Eliminar vacancia de ${periodLabel}`}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-barro/20 bg-white px-3 text-xs font-semibold text-barro transition hover:bg-barro-claro/60 disabled:opacity-50 cursor-pointer"
      >
        {isPending ? "Eliminando…" : "Eliminar"}
      </button>
    </li>
  );
}

export function VacancyManagerModal({
  spaceId,
  spaceName,
  vacancies,
  occupancyRate,
  occupiedMonths,
  trackedMonths,
}: {
  spaceId: string;
  spaceName: string;
  vacancies: SpaceVacancy[];
  occupancyRate: number | null;
  occupiedMonths: number;
  trackedMonths: number;
}) {
  const { notify } = useAdminToast();
  const dialogTitleId = useId();
  const monthInputId = useId();
  const yearInputId = useId();
  const noteInputId = useId();

  const defaultPeriod = shiftPeriod(currentPeriod(), -1);
  const [isOpen, setIsOpen] = useState(false);
  const [periodMonth, setPeriodMonth] = useState(String(defaultPeriod.month));
  const [periodYear, setPeriodYear] = useState(String(defaultPeriod.year));
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleOpen() {
    const fallback = shiftPeriod(currentPeriod(), -1);
    setPeriodMonth(String(fallback.month));
    setPeriodYear(String(fallback.year));
    setNote("");
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
  }

  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await createVacancyAction(prev, formData);
    if (result.message) {
      notify(result.message, result.ok ? "success" : "error");
    }
    if (result.ok) {
      setNote("");
    }
    return result;
  }, initialState);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("space_id", spaceId);
    startTransition(async () => {
      await formAction(fd);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="btn-ghost min-h-11 px-3 py-2 text-xs font-semibold"
      >
        <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span>
          Vacancias{vacancies.length > 0 ? ` (${vacancies.length})` : ""}
        </span>
      </button>

      <AdminDialog open={isOpen} onClose={handleClose} labelledBy={dialogTitleId} className="max-w-lg">
        <div className="flex max-h-[92vh] w-full flex-col overflow-hidden bg-white">
          <header className="flex items-start justify-between gap-3 border-b border-crema px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-widest text-turquesa">
                {spaceName}
              </span>
              <h2 id={dialogTitleId} className="mt-0.5 font-display text-lg font-bold text-azul sm:text-xl">
                Registro de vacancias
              </h2>
              <p className="mt-0.5 text-xs text-piedra">
                {occupancyRate !== null
                  ? `Ocupación histórica: ${occupancyRate.toFixed(0)}% (${occupiedMonths}/${trackedMonths} meses)`
                  : "Sin historial de ocupación aún"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-piedra transition hover:bg-arena hover:text-tinta cursor-pointer"
              aria-label="Cerrar ventana"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            <div className="rounded-2xl border border-azul/15 bg-arena/40 p-3.5 text-xs leading-relaxed text-piedra">
              <strong className="text-tinta">Regla automática (día 15):</strong> cada día 15 del mes, los locales en estado{" "}
              <strong className="text-tinta">Disponible</strong> sin pago de renta del mes anterior se registran automáticamente. Si entra un pago de renta para ese mes, la vacancia automática se limpia sola.
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-crema bg-white p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-azul">
                Agregar mes de vacancia manual
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={monthInputId} className="label">
                    Mes
                  </label>
                  <select
                    id={monthInputId}
                    name="period_month"
                    value={periodMonth}
                    onChange={(e) => setPeriodMonth(e.target.value)}
                    className="field min-h-11 text-sm"
                  >
                    {MONTHS.map((label, idx) => (
                      <option key={label} value={idx + 1}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={yearInputId} className="label">
                    Año
                  </label>
                  <input
                    id={yearInputId}
                    name="period_year"
                    type="number"
                    min={2020}
                    max={2100}
                    required
                    value={periodYear}
                    onChange={(e) => setPeriodYear(e.target.value)}
                    className="field min-h-11 font-display font-bold tabular-nums text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={noteInputId} className="label">
                  Nota <span className="font-normal text-piedra">(opcional)</span>
                </label>
                <input
                  id={noteInputId}
                  name="note"
                  type="text"
                  maxLength={MAX_VACANCY_NOTE_LENGTH}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ej: Remodelación previa a nuevo contrato"
                  className="field min-h-11 text-sm"
                />
              </div>

              <FormMessage state={state} />

              <div className="flex justify-end pt-1">
                <SubmitButton
                  pendingText={isPending ? "Registrando…" : "Guardando…"}
                  disabled={isPending}
                  className="btn-primary min-h-11 px-4 py-2 text-xs sm:text-sm"
                >
                  Registrar vacancia
                </SubmitButton>
              </div>
            </form>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-piedra">
                  Historial registrado ({vacancies.length})
                </h3>
              </div>

              {vacancies.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-crema bg-arena/30 p-4 text-center text-xs text-piedra">
                  No hay meses de vacancia registrados para este módulo.
                </p>
              ) : (
                <ul className="space-y-2">
                  {vacancies.map((v) => (
                    <VacancyItemRow key={v.id} vacancy={v} />
                  ))}
                </ul>
              )}
            </section>
          </div>

          <footer className="flex justify-end border-t border-crema px-5 py-3.5 sm:px-6">
            <button type="button" onClick={handleClose} className="btn-ghost min-h-11 px-4 py-2 text-sm">
              Cerrar
            </button>
          </footer>
        </div>
      </AdminDialog>
    </>
  );
}
