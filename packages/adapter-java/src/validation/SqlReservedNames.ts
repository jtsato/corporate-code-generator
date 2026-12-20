/** PostgreSQL 17 reserved table identifiers and H2 2.x keywords, including
 * context- and mode-sensitive words conservatively. Sources:
 * https://www.postgresql.org/docs/17/sql-keywords-appendix.html
 * https://h2database.com/html/advanced.html#keywords
 * This versioned snapshot does not claim coverage of other databases or future releases.
 */
export const RESERVED_TABLE_NAMES: ReadonlySet<string> = new Set(`all analyse analyze and any array as asc asymmetric authorization binary both case cast check collate collation column concurrently constraint create cross current_catalog current_date current_path current_role current_schema current_time current_timestamp current_user day default deferrable desc distinct do else end except exists false fetch for foreign freeze from full grant group groups having hour if ilike in initially inner intersect interval into is isnull join key lateral leading left like limit localtime localtimestamp minus minute month natural not notnull null offset on only or order outer over overlaps partition placing primary qualify range references regexp returning right row rownum rows second select session_user set similar some symmetric system_user table tablesample then to top trailing true uescape union unique unknown user using value values variadic verbose when where window with year _rowid_`.split(" "));
