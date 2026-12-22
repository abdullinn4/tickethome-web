import { Suspense } from "react";

import { ListSkeleton } from "@/shared/ui";
import { RoleGate } from "@/widgets/role-gate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <RoleGate roles={["ADMIN"]}>{children}</RoleGate>
    </Suspense>
  );
}
