import { z } from 'zod'

/** The rules every skill follows, whether it is defined in code or by a user. */
export const skillSchema = z.object({
  content: z
    .string()
    .max(20_000, 'at most 20000 characters')
    .refine(value => value.trim().length > 0, 'must not be empty'),
  description: z
    .string()
    .trim()
    .min(1, 'must not be empty')
    .max(1024, 'at most 1024 characters')
    .refine(value => !/[\r\n]/.test(value), 'must be a single line'),
  name: z
    .string()
    .max(64, 'at most 64 characters')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'only lowercase letters, digits and single hyphens'),
})
