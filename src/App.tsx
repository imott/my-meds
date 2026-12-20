import { useState } from "react";
import { ScheduleResults } from "./components/schedule/ScheduleResults";
import { ScheduleSetupForm } from "./components/schedule/ScheduleSetupForm";
import type {
  SchedulePresentation,
  ScheduleSetupValues,
} from "./components/schedule/types";
import { calculateSchedule } from "./domain/scheduleCalculator";
import type { ScheduleValidationError } from "./domain/scheduleTypes";
import {
  toScheduleInput,
  toSchedulePresentation,
} from "./scheduleAdapter";

export default function App() {
  const [schedule, setSchedule] = useState<SchedulePresentation | null>(null);
  const [initialValues, setInitialValues] = useState<
    ScheduleSetupValues | undefined
  >();
  const [errors, setErrors] = useState<ScheduleValidationError[]>([]);

  function handleSubmit(values: ScheduleSetupValues) {
    setInitialValues(values);
    const input = toScheduleInput(values);
    const result = calculateSchedule(input);

    if (!result.ok) {
      setSchedule(null);
      setErrors(result.errors);
      return;
    }

    setErrors([]);
    setSchedule(toSchedulePresentation(input, result.schedule));
  }

  if (schedule) {
    return (
      <ScheduleResults
        schedule={schedule}
        onEdit={() => setSchedule(null)}
        onStartAgain={() => {
          setSchedule(null);
          setInitialValues(undefined);
          setErrors([]);
        }}
      />
    );
  }

  return (
    <ScheduleSetupForm
      initialValues={initialValues}
      errors={errors}
      onSubmit={handleSubmit}
    />
  );
}
