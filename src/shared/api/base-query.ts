import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import type { BaseQueryFn, FetchArgs } from "@reduxjs/toolkit/query";

import { unauthorizedReceived } from "./auth-events";
import { normalizeError } from "./errors";
import type { ApiError, RequestDescriptor } from "./errors";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
});

function describeRequest(args: string | FetchArgs): RequestDescriptor {
  const url = typeof args === "string" ? args : args.url;
  const method = typeof args === "string" ? "GET" : (args.method ?? "GET");
  return { method: method.toUpperCase(), path: url.split("?")[0] };
}

export const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (!result.error) return result;

  const error = normalizeError(result.error, describeRequest(args));
  if (error.kind === "unauthorized") api.dispatch(unauthorizedReceived());
  return { error, meta: result.meta };
};
