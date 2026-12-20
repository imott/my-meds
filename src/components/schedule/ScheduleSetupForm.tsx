import { useState, type FormEvent } from "react";
import { SafetyNotice } from "./SafetyNotice";
import type {
  ScheduleMode,
  ScheduleSetupValues,
} from "./types";
import type { ScheduleValidationError } from "../../domain/scheduleTypes";
import "./schedule-presentation.css";

interface ScheduleSetupFormProps {
  initialValues?: Partial<ScheduleSetupValues>;
  errors?: ScheduleValidationError[];
  onSubmit: (values: ScheduleSetupValues) => void;
}

const emptyValues: ScheduleSetupValues = {
  direction: "increase",
  mode: "fixed-daily-change",
  startDate: "",
  startQuantity: "",
  quantityIncrement: "",
  dailyChange: "",
  endQuantity: "",
  targetDate: "",
  targetQuantity: "",
  clinicianApproved: false,
};

export function ScheduleSetupForm({
  initialValues,
  errors = [],
  onSubmit,
}: ScheduleSetupFormProps) {
  const [values, setValues] = useState<ScheduleSetupValues>({
    ...emptyValues,
    ...initialValues,
  });

  function update<K extends keyof ScheduleSetupValues>(
    key: K,
    value: ScheduleSetupValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  const isFixedChange = values.mode === "fixed-daily-change";
  const errorsFor = (field: string) =>
    errors.filter((error) => error.field === field);
  const describedBy = (field: string, helpId?: string) =>
    [helpId, errorsFor(field).length > 0 ? `schedule-${field}-errors` : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <main className="schedule-page">
      <div className="schedule-content">
        <header className="schedule-page-header">
          <p className="schedule-eyebrow">Medication schedule calculator</p>
          <h1>Enter clinician-approved schedule parameters</h1>
          <p>
            Enter values prescribed or explicitly approved by your healthcare
            professional. This tool calculates a schedule; it does not
            recommend a regimen.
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
              Correct these values before generating a schedule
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
            <legend>Schedule method</legend>
            <div className="schedule-form-grid">
              <label className="schedule-field" htmlFor="schedule-direction">
                <span>Schedule direction</span>
                <select
                  id="schedule-direction"
                  name="direction"
                  value={values.direction}
                  aria-invalid={errorsFor("direction").length > 0}
                  aria-describedby={describedBy("direction")}
                  onChange={(event) => {
                    const direction =
                      event.currentTarget.value === "decrease"
                        ? "decrease"
                        : "increase";
                    update("direction", direction);
                  }}
                >
                  <option value="increase">Increase</option>
                  <option value="decrease">Decrease</option>
                </select>
                <FieldErrors errors={errorsFor("direction")} />
              </label>

              <label className="schedule-field" htmlFor="schedule-mode">
                <span>Calculation method</span>
                <select
                  id="schedule-mode"
                  name="mode"
                  value={values.mode}
                  aria-invalid={errorsFor("mode").length > 0}
                  aria-describedby={describedBy(
                    "mode",
                    "schedule-method-description",
                  )}
                  onChange={(event) => {
                    const mode: ScheduleMode =
                      event.currentTarget.value === "target-date"
                        ? "target-date"
                        : "fixed-daily-change";
                    update("mode", mode);
                  }}
                >
                  <option value="fixed-daily-change">
                    Fixed daily change
                  </option>
                  <option value="target-date">
                    Reach a target quantity on a target date
                  </option>
                </select>
                <FieldErrors errors={errorsFor("mode")} />
              </label>
            </div>
            <p className="schedule-help-text" id="schedule-method-description">
              {isFixedChange
                ? "Fixed daily change applies the same entered amount once per calendar day."
                : "Target-date mode distributes the entered start and target quantities mathematically. A mathematical progression is not a clinical recommendation."}
            </p>
          </fieldset>

          <fieldset className="schedule-fieldset">
            <legend>Starting values</legend>
            <div className="schedule-form-grid">
              <label className="schedule-field" htmlFor="schedule-start-date">
                <span>Start date</span>
                <input
                  id="schedule-start-date"
                  name="startDate"
                  type="date"
                  required
                  value={values.startDate}
                  aria-invalid={errorsFor("startDate").length > 0}
                  aria-describedby={describedBy("startDate")}
                  onChange={(event) =>
                    update("startDate", event.currentTarget.value)
                  }
                />
                <FieldErrors errors={errorsFor("startDate")} />
              </label>
              <label
                className="schedule-field"
                htmlFor="schedule-start-quantity"
              >
                <span>Starting quantity (tablets per day)</span>
                <input
                  id="schedule-start-quantity"
                  name="startQuantity"
                  type="number"
                  min="0"
                  step="any"
                  required
                  inputMode="decimal"
                  value={values.startQuantity}
                  aria-invalid={errorsFor("startQuantity").length > 0}
                  aria-describedby={describedBy("startQuantity")}
                  onChange={(event) =>
                    update("startQuantity", event.currentTarget.value)
                  }
                />
                <FieldErrors errors={errorsFor("startQuantity")} />
              </label>
              <label
                className="schedule-field"
                htmlFor="schedule-quantity-increment"
              >
                <span>Permitted quantity increment (tablets)</span>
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
                <FieldErrors errors={errorsFor("quantityIncrement")} />
              </label>
            </div>
          </fieldset>

          <fieldset className="schedule-fieldset">
            <legend>{isFixedChange ? "Daily change" : "Target values"}</legend>
            <div className="schedule-form-grid">
              {isFixedChange ? (
                <>
                  <label
                    className="schedule-field"
                    htmlFor="schedule-daily-change"
                  >
                    <span>Daily change amount (tablets per day)</span>
                    <input
                      id="schedule-daily-change"
                      name="dailyChange"
                      type="number"
                      min="0"
                      step="any"
                      required
                      inputMode="decimal"
                      value={values.dailyChange}
                      aria-invalid={errorsFor("dailyChange").length > 0}
                      aria-describedby={describedBy("dailyChange")}
                      onChange={(event) =>
                        update("dailyChange", event.currentTarget.value)
                      }
                    />
                    <FieldErrors errors={errorsFor("dailyChange")} />
                  </label>
                  <label
                    className="schedule-field"
                    htmlFor="schedule-end-quantity"
                  >
                    <span>End quantity (tablets per day)</span>
                    <input
                      id="schedule-end-quantity"
                      name="endQuantity"
                      type="number"
                      min="0"
                      step="any"
                      required
                      inputMode="decimal"
                      value={values.endQuantity}
                      aria-invalid={errorsFor("endQuantity").length > 0}
                      aria-describedby={describedBy("endQuantity")}
                      onChange={(event) =>
                        update("endQuantity", event.currentTarget.value)
                      }
                    />
                    <FieldErrors errors={errorsFor("endQuantity")} />
                    <span className="schedule-help-text">
                      Enter an explicit end quantity. Zero is not assumed.
                    </span>
                  </label>
                </>
              ) : (
                <>
                  <label
                    className="schedule-field"
                    htmlFor="schedule-target-date"
                  >
                    <span>Target date</span>
                    <input
                      id="schedule-target-date"
                      name="targetDate"
                      type="date"
                      required
                      value={values.targetDate}
                      aria-invalid={errorsFor("targetDate").length > 0}
                      aria-describedby={describedBy("targetDate")}
                      onChange={(event) =>
                        update("targetDate", event.currentTarget.value)
                      }
                    />
                    <FieldErrors errors={errorsFor("targetDate")} />
                  </label>
                  <label
                    className="schedule-field"
                    htmlFor="schedule-target-quantity"
                  >
                    <span>Target quantity (tablets per day)</span>
                    <input
                      id="schedule-target-quantity"
                      name="targetQuantity"
                      type="number"
                      min="0"
                      step="any"
                      required
                      inputMode="decimal"
                      value={values.targetQuantity}
                      aria-invalid={errorsFor("targetQuantity").length > 0}
                      aria-describedby={describedBy("targetQuantity")}
                      onChange={(event) =>
                        update("targetQuantity", event.currentTarget.value)
                      }
                    />
                    <FieldErrors errors={errorsFor("targetQuantity")} />
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <label className="schedule-confirmation" htmlFor="schedule-approved">
            <input
              id="schedule-approved"
              name="clinicianApproved"
              type="checkbox"
              required
              checked={values.clinicianApproved}
              aria-invalid={errorsFor("clinicianApproved").length > 0}
              aria-describedby={describedBy("clinicianApproved")}
              onChange={(event) =>
                update("clinicianApproved", event.currentTarget.checked)
              }
            />
            <span>
              I confirm these parameters were prescribed or explicitly approved
              by a doctor or pharmacist.
            </span>
            <FieldErrors errors={errorsFor("clinicianApproved")} />
          </label>

          <button className="schedule-button" type="submit">
            Generate schedule
          </button>
        </form>
      </div>
    </main>
  );
}

function FieldErrors({ errors }: { errors: ScheduleValidationError[] }) {
  if (errors.length === 0) return null;

  return (
    <ul className="schedule-field-errors" id={`schedule-${errors[0].field}-errors`}>
      {errors.map((error) => (
        <li key={`${error.field}-${error.code}`}>{error.message}</li>
      ))}
    </ul>
  );
}
