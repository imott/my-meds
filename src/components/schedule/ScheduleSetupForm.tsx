import { useState, type FormEvent } from "react";
import { getActiveMeals, mealLabels } from "../../domain/mealUtils";
import type { Meal, SchedulePlan, ScheduleValidationError } from "../../domain/scheduleTypes";
import { SafetyNotice } from "./SafetyNotice";
import type { ScheduleSetupValues } from "./types";
import "./schedule-presentation.css";

interface ScheduleSetupFormProps {
  initialValues?: Partial<ScheduleSetupValues>;
  errors?: ScheduleValidationError[];
  onSubmit: (values: ScheduleSetupValues) => void;
}

const emptyValues: ScheduleSetupValues = {
  plan: "increase",
  startDate: "",
  dosesPerDay: "1",
  singleDailyMeal: "breakfast",
  startingDoses: {
    breakfast: "",
    lunch: "",
    dinner: "",
  },
  quantityIncrement: "",
  increaseEveryDays: "",
  increaseAmount: "",
  increaseTargetTotal: "",
  increaseEndDate: "",
  increaseStartMeal: "breakfast",
  holdDays: "",
  decreaseEveryDays: "",
  decreaseAmount: "",
  decreaseTargetTotal: "",
  decreaseStartMeal: "breakfast",
};

const phaseFields = {
  increase: {
    everyDays: "increaseEveryDays",
    amount: "increaseAmount",
    targetTotal: "increaseTargetTotal",
    startMeal: "increaseStartMeal",
  },
  decrease: {
    everyDays: "decreaseEveryDays",
    amount: "decreaseAmount",
    targetTotal: "decreaseTargetTotal",
    startMeal: "decreaseStartMeal",
  },
} as const;

type PhaseName = keyof typeof phaseFields;
type FlatField = Exclude<keyof ScheduleSetupValues, "startingDoses">;

export function ScheduleSetupForm({
  initialValues,
  errors = [],
  onSubmit,
}: ScheduleSetupFormProps) {
  const [values, setValues] = useState<ScheduleSetupValues>({
    ...emptyValues,
    ...initialValues,
    startingDoses: {
      ...emptyValues.startingDoses,
      ...initialValues?.startingDoses,
    },
  });

  function update<K extends FlatField>(key: K, value: ScheduleSetupValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateFrequency(dosesPerDay: ScheduleSetupValues["dosesPerDay"]) {
    setValues((current) => {
      const activeMeals = getActiveMeals(
        Number(dosesPerDay),
        current.singleDailyMeal,
      );
      return {
        ...current,
        dosesPerDay,
        increaseStartMeal: activeMeals.includes(current.increaseStartMeal)
          ? current.increaseStartMeal
          : activeMeals[0],
        decreaseStartMeal: activeMeals.includes(current.decreaseStartMeal)
          ? current.decreaseStartMeal
          : activeMeals[0],
      };
    });
  }

  function updateSingleMeal(singleDailyMeal: Meal) {
    setValues((current) => ({
      ...current,
      singleDailyMeal,
      increaseStartMeal: singleDailyMeal,
      decreaseStartMeal: singleDailyMeal,
    }));
  }

  function updateStartingDose(meal: Meal, value: string) {
    setValues((current) => ({
      ...current,
      startingDoses: { ...current.startingDoses, [meal]: value },
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  const frequency = Number(values.dosesPerDay);
  const activeMeals = getActiveMeals(frequency, values.singleDailyMeal);
  const errorsFor = (field: string) =>
    errors.filter((error) => error.field === field);
  const fieldId = (field: string) =>
    `schedule-${field.replaceAll(".", "-")}`;
  const describedBy = (field: string, helpId?: string) =>
    [helpId, errorsFor(field).length > 0 ? `${fieldId(field)}-errors` : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  function renderPhase(
    phase: PhaseName,
    title: string,
    endOnDate = false,
  ) {
    const fields = phaseFields[phase];
    const everyField = fields.everyDays;
    const amountField = fields.amount;
    const targetField = fields.targetTotal;
    const mealField = fields.startMeal;
    const startMeal = values[mealField];
    const helpId = `${fieldId(phase)}-meal-order-help`;

    return (
      <fieldset className="schedule-fieldset" key={phase}>
        <legend>{title}</legend>
        <div className="schedule-form-grid">
          <label className="schedule-field" htmlFor={fieldId(everyField)}>
            <span>{phase === "increase" ? "Increase" : "Decrease"} every (days)</span>
            <input
              id={fieldId(everyField)}
              name={everyField}
              type="number"
              min="1"
              step="1"
              required
              value={values[everyField]}
              aria-invalid={errorsFor(everyField).length > 0}
              aria-describedby={describedBy(everyField)}
              onChange={(event) => update(everyField, event.currentTarget.value)}
            />
            <FieldErrors field={everyField} errors={errorsFor(everyField)} id={fieldId(everyField)} />
          </label>

          <label className="schedule-field" htmlFor={fieldId(amountField)}>
            <span>Change amount (pills)</span>
            <input
              id={fieldId(amountField)}
              name={amountField}
              type="number"
              min="0"
              step="any"
              required
              inputMode="decimal"
              value={values[amountField]}
              aria-invalid={errorsFor(amountField).length > 0}
              aria-describedby={describedBy(amountField)}
              onChange={(event) => update(amountField, event.currentTarget.value)}
            />
            <FieldErrors field={amountField} errors={errorsFor(amountField)} id={fieldId(amountField)} />
          </label>

          {endOnDate ? (
            <label className="schedule-field" htmlFor="schedule-increaseEndDate">
              <span>Last date to increase the dose</span>
              <input
                id="schedule-increaseEndDate"
                name="increaseEndDate"
                type="date"
                required
                value={values.increaseEndDate}
                aria-invalid={errorsFor("increaseEndDate").length > 0}
                aria-describedby={describedBy("increaseEndDate")}
                onChange={(event) =>
                  update("increaseEndDate", event.currentTarget.value)
                }
              />
              <span className="schedule-help-text">
                Dose changes occur at the entered interval through this date.
              </span>
              <FieldErrors
                field="increaseEndDate"
                errors={errorsFor("increaseEndDate")}
                id={fieldId("increaseEndDate")}
              />
            </label>
          ) : (
            <label className="schedule-field" htmlFor={fieldId(targetField)}>
              <span>Target total (pills per day)</span>
              <input
                id={fieldId(targetField)}
                name={targetField}
                type="number"
                min="0"
                step="any"
                required
                inputMode="decimal"
                value={values[targetField]}
                aria-invalid={errorsFor(targetField).length > 0}
                aria-describedby={describedBy(targetField)}
                onChange={(event) => update(targetField, event.currentTarget.value)}
              />
              <FieldErrors
                field={targetField}
                errors={errorsFor(targetField)}
                id={fieldId(targetField)}
              />
            </label>
          )}

          <label className="schedule-field" htmlFor={fieldId(mealField)}>
            <span>Start {phase === "increase" ? "adding" : "removing"} pills at</span>
            <select
              id={fieldId(mealField)}
              name={mealField}
              value={startMeal}
              aria-invalid={errorsFor(mealField).length > 0}
              aria-describedby={describedBy(mealField, helpId)}
              onChange={(event) =>
                update(mealField, event.currentTarget.value as Meal)
              }
            >
              {activeMeals.map((meal) => (
                <option key={meal} value={meal}>
                  {mealLabels[meal]}
                </option>
              ))}
            </select>
            <span className="schedule-help-text" id={helpId}>
              Each pill increment rotates through active meals from this starting
              meal; decreasing skips meals that are already at zero.
            </span>
            <FieldErrors field={mealField} errors={errorsFor(mealField)} id={fieldId(mealField)} />
          </label>
        </div>
      </fieldset>
    );
  }

  return (
    <main className="schedule-page">
      <div className="schedule-content">
        <header className="schedule-page-header">
          <p className="schedule-eyebrow">For prescribing clinicians</p>
          <h1>Create a medication calendar</h1>
          <p>
            Enter the clinician-defined dose plan. The calendar shows the
            amount to take at each meal; review it before sharing with a
            patient.
          </p>
        </header>

        <SafetyNotice />

        {errors.length > 0 && (
          <div
            className="schedule-error-summary"
            role="alert"
            aria-labelledby="schedule-error-heading"
          >
            <h2 id="schedule-error-heading">
              Correct these values before generating the calendar
            </h2>
            <ul>
              {errors.map((error, index) => (
                <li key={`${error.field}-${error.code}-${index}`}>
                  {error.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <form className="schedule-form" onSubmit={handleSubmit}>
          <fieldset className="schedule-fieldset">
            <legend>Schedule plan</legend>
            <div className="schedule-form-grid">
              <label className="schedule-field" htmlFor="schedule-plan">
                <span>Plan type</span>
                <select
                  id="schedule-plan"
                  name="plan"
                  value={values.plan}
                  aria-invalid={errorsFor("plan").length > 0}
                  aria-describedby={describedBy("plan")}
                  onChange={(event) =>
                    update("plan", event.currentTarget.value as SchedulePlan)
                  }
                >
                  <option value="increase-until-date">
                    Increase through a date
                  </option>
                  <option value="increase">Increase to a target dose</option>
                  <option value="decrease">Decrease to a target dose</option>
                  <option value="increase-hold-decrease">
                    Increase, hold, then decrease
                  </option>
                </select>
                <FieldErrors field="plan" errors={errorsFor("plan")} id={fieldId("plan")} />
              </label>
              <label className="schedule-field" htmlFor="schedule-start-date">
                <span>First date of this schedule</span>
                <input
                  id="schedule-start-date"
                  name="startDate"
                  type="date"
                  required
                  value={values.startDate}
                  aria-invalid={errorsFor("startDate").length > 0}
                  aria-describedby={describedBy("startDate")}
                  onChange={(event) => update("startDate", event.currentTarget.value)}
                />
                <FieldErrors field="startDate" errors={errorsFor("startDate")} id={fieldId("startDate")} />
              </label>
            </div>
          </fieldset>

          <fieldset className="schedule-fieldset">
            <legend>Dose times and starting amounts</legend>
            <div className="schedule-form-grid">
              <label className="schedule-field" htmlFor="schedule-doses-per-day">
                <span>Dose times per day</span>
                <select
                  id="schedule-doses-per-day"
                  name="dosesPerDay"
                  value={values.dosesPerDay}
                  aria-invalid={errorsFor("dosesPerDay").length > 0}
                  aria-describedby={describedBy("dosesPerDay")}
                  onChange={(event) =>
                    updateFrequency(event.currentTarget.value as "1" | "2" | "3")
                  }
                >
                  <option value="1">Once daily</option>
                  <option value="2">Twice daily (breakfast and dinner)</option>
                  <option value="3">Three times daily (breakfast, lunch, and dinner)</option>
                </select>
                <FieldErrors field="dosesPerDay" errors={errorsFor("dosesPerDay")} id={fieldId("dosesPerDay")} />
              </label>

              {frequency === 1 && (
                <label className="schedule-field" htmlFor="schedule-single-daily-meal">
                  <span>Time of day</span>
                  <select
                    id="schedule-single-daily-meal"
                    name="singleDailyMeal"
                    value={values.singleDailyMeal}
                    aria-invalid={errorsFor("singleDailyMeal").length > 0}
                    aria-describedby={describedBy("singleDailyMeal")}
                    onChange={(event) =>
                      updateSingleMeal(event.currentTarget.value as Meal)
                    }
                  >
                    {(["breakfast", "lunch", "dinner"] as const).map((meal) => (
                      <option key={meal} value={meal}>
                        {mealLabels[meal]}
                      </option>
                    ))}
                  </select>
                  <FieldErrors field="singleDailyMeal" errors={errorsFor("singleDailyMeal")} id={fieldId("singleDailyMeal")} />
                </label>
              )}

              {activeMeals.map((meal) => {
                const field = `startingDose${meal[0].toUpperCase()}${meal.slice(1)}`;
                return (
                  <label className="schedule-field" htmlFor={fieldId(field)} key={meal}>
                    <span>{mealLabels[meal]} starting dose (pills per day)</span>
                    <input
                      id={fieldId(field)}
                      name={field}
                      type="number"
                      min="0"
                      step="any"
                      required
                      inputMode="decimal"
                      value={values.startingDoses[meal]}
                      aria-invalid={errorsFor(field).length > 0}
                      aria-describedby={describedBy(field)}
                      onChange={(event) =>
                        updateStartingDose(meal, event.currentTarget.value)
                      }
                    />
                    <FieldErrors field={field} errors={errorsFor(field)} id={fieldId(field)} />
                  </label>
                );
              })}

              <label className="schedule-field" htmlFor="schedule-quantity-increment">
                <span>Smallest pill increment used (pills)</span>
                <input
                  id="schedule-quantity-increment"
                  name="quantityIncrement"
                  type="number"
                  min="0"
                  step="any"
                  required
                  inputMode="decimal"
                  value={values.quantityIncrement}
                  aria-invalid={errorsFor("quantityIncrement").length > 0}
                  aria-describedby={describedBy("quantityIncrement")}
                  onChange={(event) =>
                    update("quantityIncrement", event.currentTarget.value)
                  }
                />
                <FieldErrors field="quantityIncrement" errors={errorsFor("quantityIncrement")} id={fieldId("quantityIncrement")} />
              </label>
            </div>
            <p className="schedule-help-text">
              For twice-daily schedules, doses are at breakfast and dinner. For
              three times daily, doses are at breakfast, lunch, and dinner.
              Starting amounts are entered separately for each active meal.
            </p>
          </fieldset>

          {(values.plan === "increase" ||
            values.plan === "increase-until-date" ||
            values.plan === "increase-hold-decrease") &&
            renderPhase(
              "increase",
              "Increase phase",
              values.plan === "increase-until-date",
            )}

          {values.plan === "increase-hold-decrease" && (
            <fieldset className="schedule-fieldset">
              <legend>Hold at the increase target</legend>
              <label className="schedule-field" htmlFor="schedule-hold-days">
                <span>
                  Days at target before decreasing (including the day it is
                  reached)
                </span>
                <input
                  id="schedule-hold-days"
                  name="holdDays"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={values.holdDays}
                  aria-invalid={errorsFor("holdDays").length > 0}
                  aria-describedby={describedBy("holdDays")}
                  onChange={(event) => update("holdDays", event.currentTarget.value)}
                />
                <FieldErrors field="holdDays" errors={errorsFor("holdDays")} id={fieldId("holdDays")} />
              </label>
            </fieldset>
          )}

          {(values.plan === "decrease" ||
            values.plan === "increase-hold-decrease") &&
            renderPhase("decrease", "Decrease phase")}

          <button className="schedule-button" type="submit">
            Generate calendar
          </button>
        </form>
      </div>
    </main>
  );
}

function FieldErrors({
  field,
  errors,
  id,
}: {
  field: string;
  errors: ScheduleValidationError[];
  id: string;
}) {
  if (errors.length === 0) return null;

  return (
    <ul className="schedule-field-errors" id={`${id}-errors`}>
      {errors.map((error) => (
        <li key={`${field}-${error.code}`}>{error.message}</li>
      ))}
    </ul>
  );
}
