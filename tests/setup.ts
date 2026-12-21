import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

// Component tests run in jsdom; unmount between tests (Vitest globals are off).
afterEach(async () => {
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
