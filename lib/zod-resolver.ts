import { toNestErrors } from "@hookform/resolvers"
import type { FieldError, FieldValues, Resolver } from "react-hook-form"
import type { z } from "zod"

// O zodResolver do @hookform/resolvers 3 só reconhece erros do zod 3 (`error.errors`).
// Com o zod 4 ele relança o ZodError (unhandledRejection) e o erro do campo nunca aparece.
export function zodResolver<T extends FieldValues>(schema: z.ZodType<T, any>): Resolver<T> {
  return async (values, _context, options) => {
    const result = await schema.safeParseAsync(values)
    if (result.success) return { values: result.data, errors: {} }

    const errors: Record<string, FieldError> = {}
    for (const issue of result.error.issues) {
      const path = issue.path.join(".")
      if (!errors[path]) errors[path] = { type: issue.code, message: issue.message }
    }
    return { values: {}, errors: toNestErrors(errors, options) }
  }
}
