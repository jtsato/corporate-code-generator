import { describe, expect, it } from "vitest";

import {
  INTERNAL_SERVER_ERROR_MESSAGE,
  INTERNAL_SERVER_ERROR_MESSAGE_KEY,
  INVALID_VALUE_DEFAULT_MESSAGE,
  INVALID_VALUE_MESSAGE_KEY,
  UNHANDLED_EXCEPTION_LOG_MESSAGE,
} from "../src/rules/WebMessageRules.js";

describe("WebMessageRules", () => {
  it("fixes the key and text of the invalid-value failure, which never carry a value", () => {
    expect(INVALID_VALUE_MESSAGE_KEY).toBe("common.error.invalid-value");
    expect(INVALID_VALUE_DEFAULT_MESSAGE).toBe("Invalid value.");
  });

  it("fixes the response text of an unhandled failure and the text that is only logged", () => {
    expect(INTERNAL_SERVER_ERROR_MESSAGE_KEY).toBe("common.error.internal-server-error");
    expect(INTERNAL_SERVER_ERROR_MESSAGE).toBe("Internal server error.");
    expect(UNHANDLED_EXCEPTION_LOG_MESSAGE).toBe("Unhandled exception.");
  });
});
