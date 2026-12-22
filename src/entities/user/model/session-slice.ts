import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

import { unauthorizedReceived } from "@/shared/api";

export type UserRole = "PURCHASER" | "ORGANIZER" | "ADMIN";

export interface SessionState {
  status: "unknown" | "guest" | "authenticated";
  role: UserRole | null;
}

const initialState: SessionState = { status: "unknown", role: null };

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<{ role: UserRole }>) {
      state.status = "authenticated";
      state.role = action.payload.role;
    },
    sessionEnded(state) {
      state.status = "guest";
      state.role = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(unauthorizedReceived, (state) => {
      state.status = "guest";
      state.role = null;
    });
  },
});

export const selectSession = (state: { session: SessionState }) => state.session;

export const { sessionStarted, sessionEnded } = sessionSlice.actions;
export const sessionReducer = sessionSlice.reducer;
