/**
 * Pomoćne funkcije za Firestore.
 */

/**
 * Rekurzivno uklanja `undefined` vrednosti iz objekta/array-a pre upisa u Firestore.
 *
 * Firestore baca grešku "Unsupported field value: undefined" ako objekat sadrži
 * `undefined` vrednosti (npr. opcioni field-ovi u Material tipu: quantity, unit, notes).
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeForFirestore) as unknown as T;
  }

  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        result[key] = sanitizeForFirestore(val);
      }
    }
    return result as T;
  }

  return value;
}
