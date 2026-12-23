export interface MongoDocument {
  id?: string;
  _id?: string | { $oid?: string };
}

/**
 * Safely extract a string ID from a MongoDB/Spring Boot document
 * that may expose `id`, `_id` string, or Extended JSON `{ $oid }`.
 */
export function getDocumentId(doc: unknown): string {
  if (!doc || typeof doc !== "object") return "";
  const record = doc as Record<string, unknown>;
  if (typeof record.id === "string" && record.id.trim()) return record.id;
  if (typeof record._id === "string" && record._id.trim()) return record._id;
  if (record._id && typeof record._id === "object") {
    const oid = (record._id as Record<string, unknown>).$oid;
    if (typeof oid === "string" && oid.trim()) return oid;
  }
  return "";
}

/**
 * Ensure a normalized `id` property exists on any MongoDB/Spring Boot document.
 */
export function withNormalizedId<T extends object>(doc: T): T & { id: string } {
  const id = getDocumentId(doc);
  return { ...doc, id };
}

/**
 * Normalize array responses from Spring Boot (raw arrays, Page `{ content: [] }`,
 * or wrapper `{ data: [] }` / `{ items: [] }`).
 */
export function extractArray<T extends object>(payload: unknown): Array<T & { id: string }> {
  let list: unknown[] = [];
  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.content)) list = obj.content;
    else if (Array.isArray(obj.data)) list = obj.data;
    else if (Array.isArray(obj.items)) list = obj.items;
    else if (Array.isArray(obj.results)) list = obj.results;
  }
  return list
    .filter((item): item is T => Boolean(item && typeof item === "object"))
    .map((item) => withNormalizedId(item));
}

/**
 * Safely parse a date string without throwing on invalid/null values.
 */
export function safeParseDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
