import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export type ApiErrorKind =
  | "network"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "validation"
  | "server"
  | "unknown"
  | "invalid-credentials"
  | "account-blocked"
  | "email-taken"
  | "seat-conflict"
  | "order-expired"
  | "payment-declined";

export interface ApiError {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  serverMessage?: string;
}

export interface RequestDescriptor {
  method: string;
  path: string;
}

const MESSAGES: Record<ApiErrorKind, string> = {
  network: "Нет связи с сервером. Проверьте интернет и повторите.",
  unauthorized: "Нужно войти в аккаунт.",
  forbidden: "Нет доступа к этому разделу.",
  "not-found": "Ничего не найдено.",
  validation: "Проверьте введённые данные.",
  server: "Сервер временно недоступен. Повторите позже.",
  unknown: "Что-то пошло не так. Повторите попытку.",
  "invalid-credentials": "Неверная почта или пароль.",
  "account-blocked": "Учётная запись заблокирована.",
  "email-taken": "Эта почта уже зарегистрирована.",
  "seat-conflict": "Одно из выбранных мест уже недоступно.",
  "order-expired": "Время брони истекло. Выберите места заново.",
  "payment-declined": "Оплата отклонена.",
};

interface EndpointErrorRule {
  method: string;
  path: RegExp;
  status: number;
  kind: ApiErrorKind;
}

// Бэкенд отдаёт только `{ "message": "..." }` без кода ошибки (docs/backend/*.md),
// поэтому доменные ошибки различаем по методу, пути и статусу.
export const ENDPOINT_ERROR_RULES: EndpointErrorRule[] = [
  { method: "POST", path: /^\/api\/auth\/login$/, status: 401, kind: "invalid-credentials" },
  { method: "POST", path: /^\/api\/auth\/login$/, status: 403, kind: "account-blocked" },
  { method: "POST", path: /^\/api\/auth\/register$/, status: 409, kind: "email-taken" },
  { method: "POST", path: /^\/api\/orders$/, status: 409, kind: "seat-conflict" },
  { method: "POST", path: /^\/api\/orders\/[^/]+\/pay$/, status: 409, kind: "order-expired" },
  { method: "POST", path: /^\/api\/orders\/[^/]+\/pay$/, status: 402, kind: "payment-declined" },
];

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  400: "validation",
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
};

function makeError(kind: ApiErrorKind, status?: number, serverMessage?: string): ApiError {
  return { kind, status, serverMessage, message: MESSAGES[kind] };
}

function readServerMessage(data: unknown): string | undefined {
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }
  return undefined;
}

function findRuleKind(
  rules: EndpointErrorRule[],
  request: RequestDescriptor,
  status: number,
): ApiErrorKind | undefined {
  return rules.find(
    (rule) =>
      rule.method === request.method && rule.status === status && rule.path.test(request.path),
  )?.kind;
}

export function normalizeError(
  error: FetchBaseQueryError | SerializedError,
  request?: RequestDescriptor,
  rules: EndpointErrorRule[] = ENDPOINT_ERROR_RULES,
): ApiError {
  if (!("status" in error)) return makeError("unknown");

  const { status } = error;
  if (status === "FETCH_ERROR" || status === "TIMEOUT_ERROR") return makeError("network");
  if (typeof status !== "number") return makeError("unknown");

  const serverMessage = readServerMessage(error.data);
  const kind =
    (request && findRuleKind(rules, request, status)) ??
    KIND_BY_STATUS[status] ??
    (status >= 500 ? "server" : "unknown");
  return makeError(kind, status, serverMessage);
}
