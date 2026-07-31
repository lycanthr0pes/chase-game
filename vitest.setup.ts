import "@testing-library/jest-dom/vitest";
import { afterAll } from "vitest";

// Node exposes an experimental `localStorage` property in some releases. When
// that property exists but is unavailable, Vitest does not replace it with the
// jsdom implementation while populating globals. Point the test global at the
// actual jsdom Storage for the lifetime of each test file.
const jsdomInstance = Reflect.get(globalThis, "jsdom") as
  | { window: Window }
  | undefined;

if (jsdomInstance) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    enumerable: true,
    value: jsdomInstance.window.localStorage,
  });

  afterAll(() => {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, "localStorage", originalDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
}
