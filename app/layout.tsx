import type { Metadata } from "next";
import { Roboto } from "next/font/google";

import { AppProviders } from "@/app/providers";
import { Header } from "@/widgets/header";
import "@/app/styles/globals.scss";

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Тикетхом",
  description: "Подбор мероприятия и места под ваш бюджет",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={roboto.className}>
      <body>
        <AppProviders>
          <Header />
          <main>{children}</main>
        </AppProviders>
      </body>
    </html>
  );
}
