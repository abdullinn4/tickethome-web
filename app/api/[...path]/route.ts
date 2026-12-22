import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/shared/api/server";

export const GET = (request: NextRequest) => proxyToBackend(request);
export const POST = (request: NextRequest) => proxyToBackend(request);
export const PUT = (request: NextRequest) => proxyToBackend(request);
export const PATCH = (request: NextRequest) => proxyToBackend(request);
export const DELETE = (request: NextRequest) => proxyToBackend(request);
