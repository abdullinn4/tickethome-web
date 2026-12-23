import { Suspense } from "react";
import type { Metadata } from "next";

import { LoginPage } from "@/pages/login";
import { safeReturnTo } from "@/shared/lib/return-to";
import { ListSkeleton } from "@/shared/ui";

export const metadata: Metadata = { title: "Вход" };

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const raw = (await searchParams).returnTo;
  const returnTo = safeReturnTo(Array.isArray(raw) ? raw[0] : raw);
  return <LoginPage returnTo={returnTo} />;
}

export default function Page({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<ListSkeleton count={1} />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
