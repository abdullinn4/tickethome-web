import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import type { ApiError } from "@/shared/api";

import styles from "./StateMessage.module.scss";

export interface ErrorStateProps {
  error?: Pick<ApiError, "message">;
  title?: string;
  onRetry?: () => void;
}

export function ErrorState({
  error,
  title = "Не удалось загрузить данные",
  onRetry,
}: ErrorStateProps) {
  return (
    <section className={`${styles.root} ${styles.error}`} role="alert">
      <Typography variant="h3" component="h2">
        {title}
      </Typography>
      {error && <p className={styles.description}>{error.message}</p>}
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          Повторить
        </Button>
      )}
    </section>
  );
}
