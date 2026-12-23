import { Suspense } from "react";

import { HomePage, buildHomeMetadata } from "@/pages/home";
import { ListSkeleton } from "@/shared/ui";

export function generateMetadata({ searchParams }: PageProps<"/">) {
  return buildHomeMetadata({ searchParams });
}

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <HomePage searchParams={searchParams} />
    </Suspense>
  );
}
