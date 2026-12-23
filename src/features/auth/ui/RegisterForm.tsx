"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";

import { useRegisterMutation } from "@/shared/api" ;

import { registerSchema } from "../model/schema";
import type { RegisterValues } from "../model/schema";
import styles from "./AuthCard.module.scss";

interface RegisterFormProps {
  /** Куда вернуться после регистрации. Уже проверен `safeReturnTo`. */
  returnTo: string;
}

/**
 * Регистрация покупателя (бэкенд сам ставит роль PURCHASER). По контракту ответ — тот же
 * токен, что при входе: отдельно входить после регистрации не нужно.
 */
export function RegisterForm({ returnTo }: RegisterFormProps) {
  const router = useRouter();
  const [registerUser, registerState] = useRegisterMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    try {
      // Подтверждение пароля на сервер не уходит — оно нужно только для проверки на клиенте.
      await registerUser({
        credentials: { email: values.email, password: values.password },
      }).unwrap();
      router.push(returnTo);
    } catch {
      // Ошибка показывается под формой, действие можно повторить.
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {registerState.error && "message" in registerState.error && (
        <p className={styles.error} role="alert">
          {registerState.error.message}
        </p>
      )}
      <TextField
        label="Почта"
        type="email"
        autoComplete="email"
        fullWidth
        error={!!errors.email}
        helperText={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Пароль"
        type="password"
        autoComplete="new-password"
        fullWidth
        error={!!errors.password}
        helperText={errors.password?.message ?? "Не короче 8 символов"}
        {...register("password")}
      />
      <TextField
        label="Пароль ещё раз"
        type="password"
        autoComplete="new-password"
        fullWidth
        error={!!errors.confirmPassword}
        helperText={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" variant="contained" loading={registerState.isLoading}>
        Зарегистрироваться
      </Button>
    </form>
  );
}
