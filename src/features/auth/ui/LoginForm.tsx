"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";

import { useLoginMutation } from "@/shared/api";

import { loginSchema } from "../model/schema";
import type { LoginValues } from "../model/schema";
import styles from "./AuthCard.module.scss";

interface LoginFormProps {
  /** Куда вернуться после входа. Уже проверен `safeReturnTo` — только путь внутри сайта. */
  returnTo: string;
}

/**
 * Вход по почте и паролю. Мутация идёт на `/api/auth/login`: в разработке отвечает MSW,
 * в проде — route handler Next, который кладёт токен в httpOnly-cookie (T1.5).
 * Кнопка блокируется на время запроса — это единственная защита от двойной отправки (AGENTS.md, раздел 10).
 */
export function LoginForm({ returnTo }: LoginFormProps) {
  const router = useRouter();
  const [login, loginState] = useLoginMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    try {
      // Успешная мутация инвалидирует тег Me — SessionBootstrap сам подхватит сессию.
      await login({ credentials: values }).unwrap();
      router.push(returnTo);
    } catch {
      // Ошибка показывается под формой из loginState.error, действие можно повторить.
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {loginState.error && "message" in loginState.error && (
        <p className={styles.error} role="alert">
          {loginState.error.message}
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
        autoComplete="current-password"
        fullWidth
        error={!!errors.password}
        helperText={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" variant="contained" loading={loginState.isLoading}>
        Войти
      </Button>
    </form>
  );
}
