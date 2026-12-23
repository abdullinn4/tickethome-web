import { Suspense } from "react";
import type { Metadata } from "next";

import { RegisterPage } from "@/pages/register";
import { safeReturnTo } from "@/shared/lib/return-to";
import { ListSkeleton } from "@/shared/ui";

export const metadata: Metadata = { title: "Регистрация" };

async function RegisterContent({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const raw = (await searchParams).returnTo;
  const returnTo = safeReturnTo(Array.isArray(raw) ? raw[0] : raw);
  return <RegisterPage returnTo={returnTo} />;
}

export default function Page({ searchParams }: PageProps<"/register">) {
  return (
    <Suspense fallback={<ListSkeleton count={1} />}>
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}
