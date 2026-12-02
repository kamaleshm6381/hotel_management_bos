import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";
import { z } from "zod";

function setNestedError(
  target: Record<string, unknown>,
  path: readonly PropertyKey[],
  error: { type: string; message: string }
) {
  if (!path || path.length === 0) {
    target.root = error;
    return;
  }

  // Set dot-path directly for immediate single-key lookup
  const dotPath = path.map((segment) => String(segment)).join(".");
  target[dotPath] = error;

  // Build deep nested object hierarchy for react-hook-form path resolution
  let current: Record<string, unknown> = target;
  for (let i = 0; i < path.length; i++) {
    const key = String(path[i]);
    if (i === path.length - 1) {
      current[key] = error;
    } else {
      const existing = current[key];
      if (!existing || typeof existing !== "object") {
        current[key] = {};
      }
      current = current[key] as Record<string, unknown>;
    }
  }
}

/**
 * Custom lightweight Zod resolver for react-hook-form.
 * Parses and validates form input data asynchronously against a Zod schema.
 */
export function zodResolver<TFieldValues extends FieldValues = FieldValues>(
  schema: z.ZodType<TFieldValues, unknown>
): Resolver<TFieldValues> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);

    if (result.success) {
      return {
        values: result.data,
        errors: {} as Record<string, never>,
      };
    }

    const errors: Record<string, unknown> = {};

    for (const issue of result.error.issues) {
      const errorObj = {
        type: issue.code || "validation",
        message: issue.message || "Invalid value",
      };
      setNestedError(errors, issue.path, errorObj);
    }

    return {
      values: {} as Record<string, never>,
      errors: errors as FieldErrors<TFieldValues>,
    };
  };
}

