import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("application entry point", () => {
  it("renders clinician-facing medication calendar setup instead of a blank page", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain("Create a medication calendar");
    expect(markup).toContain("For prescribing clinicians");
    expect(markup).toContain("Generate calendar");
  });
});
