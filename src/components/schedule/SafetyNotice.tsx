export function SafetyNotice() {
  return (
    <aside className="schedule-safety-notice" aria-labelledby="schedule-safety-title">
      <h2 id="schedule-safety-title">Clinician review required</h2>
      <p>
        This tool is intended for clinician use, not patient self-service. It
        organizes clinician-entered dosing instructions into a calendar; it
        does not recommend doses or determine whether a medication plan is
        appropriate. Verify every meal, amount, date, and transition before
        sharing the calendar with a patient.
      </p>
    </aside>
  );
}
