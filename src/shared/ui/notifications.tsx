"use client";

import { createContext, useContext, useState } from "react";
import Alert, { type AlertColor } from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";

interface Notification {
  id: number;
  severity: AlertColor;
  message: string;
}

type Notify = (severity: AlertColor, message: string) => void;

const NotificationsContext = createContext<Notify | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<Notification | null>(null);
  const [open, setOpen] = useState(false);

  const notify: Notify = (severity, message) => {
    setCurrent({ id: Date.now(), severity, message });
    setOpen(true);
  };

  return (
    <NotificationsContext.Provider value={notify}>
      {children}
      <Snackbar
        key={current?.id}
        open={open}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== "clickaway" && setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {current ? (
          <Alert severity={current.severity} variant="filled" onClose={() => setOpen(false)}>
            {current.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </NotificationsContext.Provider>
  );
}

export function useNotify() {
  const notify = useContext(NotificationsContext);
  if (!notify) throw new Error("useNotify must be used inside NotificationsProvider");
  return {
    success: (message: string) => notify("success", message),
    error: (message: string) => notify("error", message),
    info: (message: string) => notify("info", message),
  };
}
