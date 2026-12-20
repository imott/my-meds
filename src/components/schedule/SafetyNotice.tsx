export function SafetyNotice() {
  return (
    <aside className="schedule-safety-notice" aria-labelledby="schedule-safety-title">
      <h2 id="schedule-safety-title">Important medication safety information</h2>
      <p>
        This tool only calculates a schedule from values entered by the user. It
        does not recommend or validate a medication regimen. Use only a
        schedule prescribed or explicitly approved by a doctor or pharmacist.
        If any value is uncertain, do not use the generated schedule; confirm it
        with the healthcare professional.
      </p>
      <p>
        The target-date mode distributes the entered start and target quantities
        mathematically. A mathematical progression is not a clinical
        recommendation.
      </p>
    </aside>
  );
}
