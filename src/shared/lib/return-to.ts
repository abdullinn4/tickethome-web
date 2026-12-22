const FALLBACK = "/";

/**
 * `returnTo` из URL принимаем только как путь внутри сайта, иначе возможен open redirect.
 * Отклоняем: абсолютные адреса, `//host`, `/\host`, схемы (`javascript:`), управляющие символы.
 */
export function safeReturnTo(value: string | null | undefined, fallback: string = FALLBACK): string {
  if (!value || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if ([...value].some((char) => char === "\\" || char <= "\u001f" || char === "\u007f")) return fallback;
  return value;
}
