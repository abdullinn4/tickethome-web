import Skeleton from "@mui/material/Skeleton";

import styles from "./StateMessage.module.scss";

export function CardSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton variant="rounded" height={140} />
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className={styles.skeletonList} role="status" aria-label="Загрузка" aria-busy>
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
