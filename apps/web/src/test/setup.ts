import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom replaces AbortSignal, but Request comes from Node (undici), which rejects
// jsdom's signal. React Router builds a Request on each navigation, so in tests we
// drop the signal. Test-only; browsers don't have this mismatch.
const NodeRequest = globalThis.Request;
class TestRequest extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input, init?.signal ? { ...init, signal: undefined } : init);
  }
}
globalThis.Request = TestRequest as typeof Request;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
