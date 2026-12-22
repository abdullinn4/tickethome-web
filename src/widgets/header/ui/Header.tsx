"use client";

import Link from "next/link";
import { useSelector } from "react-redux";

import { selectSession } from "@/entities/user";

import styles from "./Header.module.scss";

export function Header() {
  const session = useSelector(selectSession);

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        Тикетхом
      </Link>
      <nav className={styles.nav} aria-label="Основная навигация">
        <Link href="/tickets" className={styles.link}>
          Билеты
        </Link>
      </nav>
      <div className={styles.spacer} />
      {session.status === "authenticated" ? (
        <Link href="/profile" className={styles.link}>
          Профиль
        </Link>
      ) : (
        <Link href="/login" className={styles.link}>
          Войти
        </Link>
      )}
    </header>
  );
}
