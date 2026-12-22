import { Suspense } from "react";

import { ListSkeleton } from "@/shared/ui";
import { RoleGate } from "@/widgets/role-gate";

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <RoleGate roles={["ORGANIZER"]}>{children}</RoleGate>
    </Suspense>
  );
}
