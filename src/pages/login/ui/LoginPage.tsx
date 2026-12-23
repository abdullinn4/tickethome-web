import Link from "next/link";

import { AuthCard, LoginForm } from "@/features/auth";

interface LoginPageProps {
  /** Уже проверен `safeReturnTo` на серверной странице. */
  returnTo: string;
}

export function LoginPage({ returnTo }: LoginPageProps) {
  return (
    <AuthCard
      title="Вход"
      footer={
        <>
          Нет аккаунта?{" "}
          <Link href={`/register?returnTo=${encodeURIComponent(returnTo)}`}>Зарегистрироваться</Link>
        </>
      }
    >
      <LoginForm returnTo={returnTo} />
    </AuthCard>
  );
}
