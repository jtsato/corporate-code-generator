/**
 * Message keys and texts of the generated web API's own failures. The key is a
 * stable identifier an outer layer can localize; the text is only what the
 * response carries without localization. None of them contains a value from the
 * request or from the failure.
 */
export const INVALID_VALUE_MESSAGE_KEY = "common.error.invalid-value";

/** Reported for a field whose value is of the wrong type or format, and for a malformed identifier. */
export const INVALID_VALUE_DEFAULT_MESSAGE = "Invalid value.";

/** The key of the 500 response's message, so that the response can be localized like any other. */
export const INTERNAL_SERVER_ERROR_MESSAGE_KEY = "common.error.internal-server-error";

/** The message of the 500 response; the exception that caused it is only logged. */
export const INTERNAL_SERVER_ERROR_MESSAGE = "Internal server error.";

/** The log entry written for an exception no mapping handles. */
export const UNHANDLED_EXCEPTION_LOG_MESSAGE = "Unhandled exception.";
