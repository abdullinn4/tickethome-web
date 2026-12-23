import { z } from "zod";

const email = z.string().min(1, "Введите почту")
  .email("Похоже, в почте опечатка");

/** Правила в контракте не заданы. Проверки здесь — только UX, реальные ограничения на бэкенде. */
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Введите пароль"),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email,
    password: z.string().min(8, "Придумайте пароль не короче 8 символов"),
    confirmPassword: z.string().min(1, "Повторите пароль"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  });

export type RegisterValues = z.infer<typeof registerSchema>;
