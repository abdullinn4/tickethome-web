import Typography from "@mui/material/Typography";

import styles from "./StateMessage.module.scss";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className={styles.root} aria-label={title}>
      <Typography variant="h3" component="h2">
        {title}
      </Typography>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </section>
  );
}
