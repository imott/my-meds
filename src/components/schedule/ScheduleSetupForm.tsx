import { useState, type FormEvent } from "react";
import { SafetyNotice } from "./SafetyNotice";
import type {
  ScheduleMode,
  ScheduleSetupValues,
} from "./types";
import "./schedule-presentation.css";

interface ScheduleSetupFormProps {
  initialValues?: Partial<ScheduleSetupValues>;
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

  return (
    <main className="schedule-page">
      <div className="schedule-content">
        <header className="schedule-page-header">
          <p className="schedule-eyebrow">Medication schedule calculator</p>
          <h1>Enter clinician-approved schedule parameters</h1>
          <p>
            This form collects values for review. It does not calculate or
            recommend a medication schedule.
          </p>
        </header>

        <SafetyNotice />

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
              </label>

              <label className="schedule-field" htmlFor="schedule-mode">
                <span>Calculation method</span>
                <select
                  id="schedule-mode"
                  name="mode"
                  value={values.mode}
                  onChange={(event) => {
                    const mode: ScheduleMode =
                      event.currentTarget.value === "target-date"
                        ? "target-date"
                        : "fixed-daily-change";
                    update("mode", mode);
                  }}
                  aria-describedby="schedule-method-description"
                >
                  <option value="fixed-daily-change">
                    Fixed daily change
                  </option>
                  <option value="target-date">
                    Reach a target quantity on a target date
                  </option>
                </select>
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
                  onChange={(event) =>
                    update("startDate", event.currentTarget.value)
                  }
                />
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
                  onChange={(event) =>
                    update("startQuantity", event.currentTarget.value)
                  }
                />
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
                  onChange={(event) =>
                    update("quantityIncrement", event.currentTarget.value)
                  }
                />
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
                      onChange={(event) =>
                        update("dailyChange", event.currentTarget.value)
                      }
                    />
                  </label>
                  <label
                    className="schedule-field"
                    htmlFor="schedule-end-quantity"
                  >
                    <span>Optional end quantity (tablets per day)</span>
                    <input
                      id="schedule-end-quantity"
                      name="endQuantity"
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={values.endQuantity}
                      onChange={(event) =>
                        update("endQuantity", event.currentTarget.value)
                      }
                    />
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
                      onChange={(event) =>
                        update("targetDate", event.currentTarget.value)
                      }
                    />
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
                      onChange={(event) =>
                        update("targetQuantity", event.currentTarget.value)
                      }
                    />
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
              onChange={(event) =>
                update("clinicianApproved", event.currentTarget.checked)
              }
            />
            <span>
              I confirm these parameters were prescribed or explicitly approved
              by a doctor or pharmacist.
            </span>
          </label>

          <button className="schedule-button" type="submit">
            Review entered values
          </button>
        </form>
      </div>
    </main>
  );
}
