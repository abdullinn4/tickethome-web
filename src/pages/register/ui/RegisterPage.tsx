import Link from "next/link";

import { AuthCard, RegisterForm } from "@/features/auth";

interface RegisterPageProps {
  /** Уже проверен `safeReturnTo` на серверной странице. */
  returnTo: string;
}

export function RegisterPage({ returnTo }: RegisterPageProps) {
  return (
    <AuthCard
      title="Регистрация"
      footer={
        <>
          Уже есть аккаунт?{" "}
          <Link href={`/login?returnTo=${encodeURIComponent(returnTo)}`}>Войти</Link>
        </>
      }
    >
      <RegisterForm returnTo={returnTo} />
    </AuthCard>
  );
}
