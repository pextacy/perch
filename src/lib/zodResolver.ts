import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';

// Minimal react-hook-form resolver for zod, so we get RHF + zod validation without
// pulling in @hookform/resolvers (no new dependency — CLAUDE §1, §9). The schema is
// left untyped so forms whose raw field shape differs from the validated output
// (e.g. a select that starts empty) still type cleanly at the field level.
export function zodResolver<T extends FieldValues>(schema: ZodType): Resolver<T> {
  return async (values) => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data as T, errors: {} };
    }

    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      // Field-level issues key off path[0]; a root/object-level refine has an empty
      // path — surface it as a form-level `root` error instead of silently dropping
      // it (which would let RHF treat an invalid form as valid).
      const key = typeof issue.path[0] === 'string' ? issue.path[0] : 'root';
      const existing = errors[key];
      if (existing) {
        // Surface every problem for a field, not just the first (e.g. "Numbers
        // only" + "Must be 70 or less"), so the user fixes them in one pass.
        if (!existing.message.includes(issue.message)) {
          existing.message = `${existing.message}\n${issue.message}`;
        }
      } else {
        errors[key] = { type: issue.code, message: issue.message };
      }
    }
    return { values: {}, errors: errors as FieldErrors<T> };
  };
}
