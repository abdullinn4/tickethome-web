import type { NextRequest } from "next/server";

import { handleAuth } from "@/shared/api/server";

export const POST = (request: NextRequest) => handleAuth(request, "/api/auth/register");
