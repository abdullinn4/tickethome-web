import { redirect } from "next/navigation";
import Button from "@mui/material/Button";

import { getCurrentUser } from "@/shared/api/server";
import type { CurrentUser } from "@/shared/api/server";
import { EmptyState } from "@/shared/ui";

interface RoleGateProps {
  roles: CurrentUser["role"][];
  children: React.ReactNode;
}

/**
 * Серверная проверка роли для кабинетов (UI-часть NFR-05, права всё равно проверяет бэкенд).
 * Не вошёл или токен устарел: на вход. Вошёл, но роль не та: страница «Нет доступа» (403), без тихого редиректа.
 */
export async function RoleGate({ roles, children }: RoleGateProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.blocked || !roles.includes(user.role)) {
    return (
      <EmptyState
        title="Нет доступа"
        description="У вашей учётной записи нет прав на этот раздел."
        action={
          <Button href="/" variant="contained">
            На главную
          </Button>
        }
      />
    );
  }
  return children;
}
