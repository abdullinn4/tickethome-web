"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ru">
      <body>
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            padding: 48,
            fontFamily: "sans-serif",
          }}
        >
          <h1>Что-то пошло не так</h1>
          <p>Обновите страницу или повторите попытку.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: "0 16px" }}>
            Повторить
          </button>
        </main>
      </body>
    </html>
  );
}
