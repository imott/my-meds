import { addDays, format, isValid, parseISO } from "date-fns";
import { useState, type FormEvent } from "react";
import { getActiveMeals, isMeal, mealLabels, mealOrder } from "../../domain/mealUtils";
import type { Meal, ScheduleValidationError } from "../../domain/scheduleTypes";
import { SafetyNotice } from "./SafetyNotice";
import type { ScheduleSetupValues } from "./types";
import "./schedule-presentation.css";

interface ScheduleSetupFormProps {
  initialValues?: Partial<ScheduleSetupValues>;
  errors?: ScheduleValidationError[];
  onSubmit: (values: ScheduleSetupValues) => void;
}

function createDefaultValues(): ScheduleSetupValues {
  const today = new Date();
  const defaultEndDate = getSuggestedEndDate(
    format(today, "yyyy-MM-dd"),
  );
  return {
    startDate: format(today, "yyyy-MM-dd"),
    meals: ["breakfast", "dinner"],
    startingDoses: {
      breakfast: "0",
      lunch: "0",
      dinner: "0",
    },
    quantityIncrement: "0",
    increaseEnabled: true,
    increaseEndpoint: "target",
    increaseEveryDays: "1",
    increaseAmount: "1",
    increaseTargetTotal: "0",
    increaseEndDate: defaultEndDate,
    increaseStartMeal: "breakfast",
    decreaseEnabled: false,
    decreaseEndpoint: "target",
    decreaseEveryDays: "1",
    decreaseAmount: "1",
    decreaseTargetTotal: "0",
    decreaseEndDate: defaultEndDate,
    decreaseStartMeal: "breakfast",
    holdDays: "0",
  };
}

function getSuggestedEndDate(startDate: string): string {
  const parsedStart = parseISO(startDate);
  const baseDate = isValid(parsedStart) ? parsedStart : new Date();
  return format(addDays(baseDate, 7), "yyyy-MM-dd");
}

type PhaseName = "increase" | "decrease";

export function ScheduleSetupForm({
  initialValues,
  errors = [],
  onSubmit,
}: ScheduleSetupFormProps) {
  const [values, setValues] = useState<ScheduleSetupValues>(() => {
    const defaults = createDefaultValues();
    return {
      ...defaults,
      ...initialValues,
      meals: initialValues?.meals
        ? [...initialValues.meals]
        : [...defaults.meals],
      startingDoses: {
        ...defaults.startingDoses,
        ...initialValues?.startingDoses,
      },
    };
  });

  function update<K extends keyof ScheduleSetupValues>(
    key: K,
    value: ScheduleSetupValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateStartDate(startDate: string) {
    setValues((current) => {
      const suggestedDate = getSuggestedEndDate(startDate);
      return {
        ...current,
        startDate,
        increaseEndDate:
          current.increaseEndDate <= startDate
            ? suggestedDate
            : current.increaseEndDate,
        decreaseEndDate:
          current.decreaseEndDate <= startDate
            ? suggestedDate
            : current.decreaseEndDate,
      };
    });
  }

  function updateMeals(meal: Meal, checked: boolean) {
    setValues((current) => {
      const selectedMeals = checked
        ? [...current.meals, meal]
        : current.meals.filter((selected) => selected !== meal);
      const activeMeals = getActiveMeals(selectedMeals);
      const nextMeal = activeMeals[0] ?? "breakfast";
      return {
        ...current,
        meals: selectedMeals,
        increaseStartMeal: activeMeals.includes(current.increaseStartMeal)
          ? current.increaseStartMeal
          : nextMeal,
        decreaseStartMeal: activeMeals.includes(current.decreaseStartMeal)
          ? current.decreaseStartMeal
          : nextMeal,
      };
    });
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

  const activeMeals = getActiveMeals(values.meals);
  const errorsFor = (field: string) =>
    errors.filter((error) => error.field === field);
  const fieldId = (field: string) =>
    `schedule-${field.replaceAll(".", "-")}`;
  const describedBy = (field: string, helpId?: string) =>
    [helpId, errorsFor(field).length > 0 ? `${fieldId(field)}-errors` : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  function renderPhase(phase: PhaseName) {
    const title = phase === "increase" ? "Increase" : "Decrease";
    const endpoint = values[`${phase}Endpoint`];
    const everyField = `${phase}EveryDays` as const;
    const amountField = `${phase}Amount` as const;
    const targetField = `${phase}TargetTotal` as const;
    const endDateField = `${phase}EndDate` as const;
    const mealField = `${phase}StartMeal` as const;
    const startMeal = values[mealField];
    const mealHelpId = `${fieldId(phase)}-meal-order-help`;

    return (
      <fieldset className="schedule-fieldset" key={phase}>
        <legend>{title} settings</legend>
        <div className="schedule-form-grid">
          <label className="schedule-field" htmlFor={fieldId(everyField)}>
            <span>{title} every (days)</span>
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
            <FieldErrors
              field={everyField}
              errors={errorsFor(everyField)}
              id={fieldId(everyField)}
            />
          </label>

          <label className="schedule-field" htmlFor={fieldId(amountField)}>
            <span>Pills to {phase === "increase" ? "add" : "remove"} each time</span>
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
            <FieldErrors
              field={amountField}
              errors={errorsFor(amountField)}
              id={fieldId(amountField)}
            />
          </label>

          <fieldset className="schedule-choice-group">
            <legend>{title} ends</legend>
            <div className="schedule-choice-options">
              <label className="schedule-choice">
                <input
                  type="radio"
                  name={`${phase}Endpoint`}
                  value="target"
                  checked={endpoint === "target"}
                  onChange={() => update(`${phase}Endpoint`, "target")}
                />
                <span>At a daily total</span>
              </label>
              <label className="schedule-choice">
                <input
                  type="radio"
                  name={`${phase}Endpoint`}
                  value="date"
                  checked={endpoint === "date"}
                  onChange={() => update(`${phase}Endpoint`, "date")}
                />
                <span>On a date</span>
              </label>
            </div>
          </fieldset>

          {endpoint === "target" ? (
            <label className="schedule-field" htmlFor={fieldId(targetField)}>
              <span>{title} to this daily total (pills across meals)</span>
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
          ) : (
            <label className="schedule-field" htmlFor={fieldId(endDateField)}>
              <span>{title} through this date</span>
              <input
                id={fieldId(endDateField)}
                name={endDateField}
                type="date"
                required
                value={values[endDateField]}
                aria-invalid={errorsFor(endDateField).length > 0}
                aria-describedby={describedBy(endDateField)}
                onChange={(event) => update(endDateField, event.currentTarget.value)}
              />
              <span className="schedule-help-text">
                {phase === "decrease"
                  ? "Changes happen at the selected interval. This is a cutoff; the calendar keeps the last calculated dose through this date."
                  : "Increases happen at the selected interval. The calendar continues through this date at the latest calculated dose."}
              </span>
              <FieldErrors
                field={endDateField}
                errors={errorsFor(endDateField)}
                id={fieldId(endDateField)}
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
              aria-describedby={describedBy(mealField, mealHelpId)}
              onChange={(event) => {
                if (isMeal(event.currentTarget.value)) {
                  update(mealField, event.currentTarget.value);
                }
              }}
            >
              {activeMeals.length === 0 && <option value="">Select a meal</option>}
              {activeMeals.map((meal) => (
                <option key={meal} value={meal}>
                  {mealLabels[meal]}
                </option>
              ))}
            </select>
            <span className="schedule-help-text" id={mealHelpId}>
              Each change rotates through selected meals from this starting
              meal; decreases skip meals already at zero.
            </span>
            <FieldErrors
              field={mealField}
              errors={errorsFor(mealField)}
              id={fieldId(mealField)}
            />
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
            amount to take at each selected meal; review it before sharing.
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
            <legend>Schedule</legend>
            <div className="schedule-form-grid">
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
                  onChange={(event) => updateStartDate(event.currentTarget.value)}
                />
                <FieldErrors
                  field="startDate"
                  errors={errorsFor("startDate")}
                  id={fieldId("startDate")}
                />
              </label>

              <fieldset className="schedule-choice-group">
                <legend>Schedule phases (select one or both)</legend>
                <div className="schedule-choice-options">
                  <label className="schedule-choice">
                    <input
                      type="checkbox"
                      name="increaseEnabled"
                      checked={values.increaseEnabled}
                      onChange={(event) =>
                        update("increaseEnabled", event.currentTarget.checked)
                      }
                    />
                    <span>Increase</span>
                  </label>
                  <label className="schedule-choice">
                    <input
                      type="checkbox"
                      name="decreaseEnabled"
                      checked={values.decreaseEnabled}
                      onChange={(event) =>
                        update("decreaseEnabled", event.currentTarget.checked)
                      }
                    />
                    <span>Decrease</span>
                  </label>
                </div>
                <FieldErrors
                  field="phases"
                  errors={errorsFor("phases")}
                  id={fieldId("phases")}
                />
              </fieldset>
            </div>
          </fieldset>

          <fieldset className="schedule-fieldset">
            <legend>When to take the medication</legend>
            <p className="schedule-help-text">
              Select any meal times that apply. You can choose one, two, or all
              three.
            </p>
            <div className="schedule-choice-grid">
              {mealOrder.map((meal) => (
                <label className="schedule-choice schedule-choice-card" key={meal}>
                  <input
                    type="checkbox"
                    name="meals"
                    value={meal}
                    checked={values.meals.includes(meal)}
                    onChange={(event) =>
                      updateMeals(meal, event.currentTarget.checked)
                    }
                  />
                  <span>{mealLabels[meal]}</span>
                </label>
              ))}
            </div>
            <FieldErrors
              field="meals"
              errors={errorsFor("meals")}
              id={fieldId("meals")}
            />

            <div className="schedule-form-grid schedule-starting-doses">
              {activeMeals.map((meal) => {
                const field = `startingDose${meal[0].toUpperCase()}${meal.slice(1)}`;
                return (
                  <label className="schedule-field" htmlFor={fieldId(field)} key={meal}>
                    <span>{mealLabels[meal]} starting dose (pills)</span>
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
                    <FieldErrors
                      field={field}
                      errors={errorsFor(field)}
                      id={fieldId(field)}
                    />
                  </label>
                );
              })}

              <label
                className="schedule-field"
                htmlFor="schedule-quantity-increment"
              >
                <span>Dose step size (pills)</span>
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
                <span className="schedule-help-text">
                  Smallest amount added or removed per change, such as 0.5 for
                  half-pill steps.
                </span>
                <FieldErrors
                  field="quantityIncrement"
                  errors={errorsFor("quantityIncrement")}
                  id={fieldId("quantityIncrement")}
                />
              </label>
            </div>
            <p className="schedule-help-text">
              Daily total means the sum of the doses at all selected meals. For
              example, 1 pill at breakfast plus 2 at dinner is 3 pills per day.
            </p>
            {activeMeals.length === 0 && (
              <p className="schedule-help-text">
                Select at least one meal time to enter starting doses.
              </p>
            )}
          </fieldset>

          {values.increaseEnabled && renderPhase("increase")}

          {values.increaseEnabled && values.decreaseEnabled && (
            <fieldset className="schedule-fieldset">
              <legend>Hold at the increase level</legend>
              <label className="schedule-field" htmlFor="schedule-hold-days">
                <span>Additional days to hold before decreasing</span>
                <input
                  id="schedule-hold-days"
                  name="holdDays"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={values.holdDays}
                  aria-invalid={errorsFor("holdDays").length > 0}
                  aria-describedby={describedBy("holdDays")}
                  onChange={(event) => update("holdDays", event.currentTarget.value)}
                />
                <FieldErrors
                  field="holdDays"
                  errors={errorsFor("holdDays")}
                  id={fieldId("holdDays")}
                />
              </label>
            </fieldset>
          )}

          {values.decreaseEnabled && renderPhase("decrease")}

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
