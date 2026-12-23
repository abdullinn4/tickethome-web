import styles from "./AuthCard.module.scss";

interface AuthCardProps {
  title: string;
  children: React.ReactNode;
  /** Ссылка на соседнюю страницу (вход ↔ регистрация). */
  footer: React.ReactNode;
}

/** Карточка страниц входа и регистрации: узкая колонка, читается на телефоне. */
export function AuthCard({ title, children, footer }: AuthCardProps) {
  return (
    <div className={styles.card}>
      <h1 className={styles.title}>{title}</h1>
      {children}
      <p className={styles.footer}>{footer}</p>
    </div>
  );
}
