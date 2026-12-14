import { z } from "zod";

import { isReservedUsername } from "./reserved-usernames";
import type { LoginFieldErrors, RegisterFieldErrors } from "./types";

const emailSchema = z
  .string({ error: "Escribe tu correo electrónico." })
  .trim()
  .toLowerCase()
  .max(254, "El correo electrónico es demasiado largo.")
  .pipe(z.email({ error: "Escribe un correo electrónico válido." }));

const usernameSchema = z
  .string({ error: "Escribe un nombre de usuario." })
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    "El nombre de usuario debe tener entre 3 y 20 caracteres y solo puede usar letras minúsculas, números y guiones bajos.",
  )
  .refine(
    (value) => !isReservedUsername(value),
    "Ese nombre de usuario no está disponible.",
  );

export const registerSchema = z
  .object({
    email: emailSchema,
    username: usernameSchema,
    password: z
      .string({ error: "Escribe una contraseña." })
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(72, "La contraseña no puede tener más de 72 caracteres."),
  })
  .superRefine((data, ctx) => {
    const password = data.password.toLowerCase();

    if (password === data.email.toLowerCase()) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "La contraseña no puede ser igual a tu correo electrónico.",
      });
    }

    if (password === data.username.toLowerCase()) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "La contraseña no puede ser igual a tu nombre de usuario.",
      });
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Escribe tu contraseña." })
    .min(1, "Escribe tu contraseña.")
    .max(72, "La contraseña no puede tener más de 72 caracteres."),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Convierte los issues de Zod en el shape que consume la UI. Si un campo tiene
 * varios problemas, se queda con el primero para no duplicar mensajes.
 */
function firstErrorByField<Field extends string>(
  error: z.ZodError,
  fields: readonly Field[],
): Partial<Record<Field, string>> {
  const fieldErrors: Partial<Record<Field, string>> = {};

  for (const issue of error.issues) {
    const issueField = issue.path[0];

    if (typeof issueField !== "string") {
      continue;
    }

    const field = fields.find((allowedField) => allowedField === issueField);

    if (field === undefined) {
      continue;
    }

    if (fieldErrors[field] === undefined) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
}

export function fieldErrorsFromZod(error: z.ZodError): RegisterFieldErrors {
  return firstErrorByField(error, ["email", "username", "password"] as const);
}

export function loginFieldErrorsFromZod(error: z.ZodError): LoginFieldErrors {
  return firstErrorByField(error, ["email", "password"] as const);
}
