/** Разделы только для вошедших. Права по ролям проверяет сервер (кабинеты: `RoleGate`). */
export const PROTECTED_PREFIXES = [
  "/tickets",
  "/profile",
  "/checkout",
  "/organizer",
  "/admin",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
