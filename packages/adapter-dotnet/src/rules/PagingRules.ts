/**
 * The paging contract of the generated Core and web API (ADR-107). Core owns the
 * rules (`PageRequest.Violations` is their single implementation); the REST
 * layer only parses text into numbers. Keys are stable identifiers an outer
 * layer can localize; texts are only what the response carries without
 * localization. None of them contains a value from the request.
 */
export const DEFAULT_PAGE = 0;

export const DEFAULT_SIZE = 20;

export const MAX_SIZE = 100;

/** The query keys, and the field a paging violation is reported under. */
export const PAGE_FIELD = "page";

export const SIZE_FIELD = "size";

export const PAGE_INVALID_MESSAGE_KEY = "common.paging.page.invalid";

export const PAGE_INVALID_DEFAULT_MESSAGE = "Page index must be greater than or equal to zero.";

export const SIZE_INVALID_MESSAGE_KEY = "common.paging.size.invalid";

export const SIZE_INVALID_DEFAULT_MESSAGE = "Page size must be greater than zero.";

export const SIZE_TOO_LARGE_MESSAGE_KEY = "common.paging.size.too-large";

/** `Page size must be less than or equal to 100.`; follows MAX_SIZE. */
export const SIZE_TOO_LARGE_DEFAULT_MESSAGE = `Page size must be less than or equal to ${MAX_SIZE}.`;
