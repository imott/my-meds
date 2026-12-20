import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("application entry point", () => {
  it("renders the schedule setup instead of a blank page", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain("Enter clinician-approved schedule parameters");
    expect(markup).toContain("Important medication safety information");
    expect(markup).toContain("Generate schedule");
  });
});
