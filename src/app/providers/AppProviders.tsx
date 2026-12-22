import { Suspense } from "react";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";

import { theme } from "@/app/theme";
import { NotificationsProvider } from "@/shared/ui";

import { MockProvider } from "./MockProvider";
import { SessionBootstrap } from "./SessionBootstrap";
import { StoreProvider } from "./StoreProvider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Suspense>
          <MockProvider>
            <StoreProvider>
              <SessionBootstrap />
              <NotificationsProvider>{children}</NotificationsProvider>
            </StoreProvider>
          </MockProvider>
        </Suspense>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
