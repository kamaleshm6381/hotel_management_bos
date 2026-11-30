import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";
import { z } from "zod";

function setNestedError(
  target: Record<string, any>,
  path: (string | number)[],
  error: { type: string; message: string }
) {
  if (!path || path.length === 0) {
    target.root = error;
    return;
  }

  // Set dot-path directly for immediate single-key lookup
  const dotPath = path.join(".");
  target[dotPath] = error;

  // Build deep nested object hierarchy for react-hook-form path resolution
  let current = target;
  for (let i = 0; i < path.length; i++) {
    const key = String(path[i]);
    if (i === path.length - 1) {
      current[key] = error;
    } else {
      if (!current[key] || typeof current[key] !== "object") {
        current[key] = {};
      }
      current = current[key];
    }
  }
}

/**
 * Custom lightweight Zod resolver for react-hook-form.
 * Parses and validates form input data asynchronously against a Zod schema.
 */
export function zodResolver<TFieldValues extends FieldValues = FieldValues>(
  schema: z.ZodType<any, any, any>
): Resolver<TFieldValues> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);

    if (result.success) {
      return {
        values: result.data as any,
        errors: {} as Record<string, never>,
      };
    }

    const errors: Record<string, any> = {};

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

