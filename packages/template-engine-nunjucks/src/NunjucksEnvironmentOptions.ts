/**
 * The Nunjucks environment options used for rendering. The precompile script
 * compiles templates with exactly these options, so a precompiled template is
 * interchangeable with one compiled at run time.
 */
export const NUNJUCKS_ENVIRONMENT_OPTIONS = {
  autoescape: false,
  throwOnUndefined: true,
} as const;
