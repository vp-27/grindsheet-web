import { useState } from "react";

/**
 * The latest non-empty value. A closing sheet keeps showing what it had, so it
 * can slide away instead of emptying first.
 */
export function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
