"use client";

import { createTheme } from "@mui/material/styles";

import { colors, radii, TAP_TARGET } from "./tokens";

export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "dark",
    primary: {
      main: colors.primary,
      light: colors.primaryLight,
      dark: colors.primaryDark,
      contrastText: colors.onPrimary,
    },
    secondary: { main: colors.secondary },
    success: { main: colors.success, contrastText: colors.background },
    warning: { main: colors.warning, contrastText: colors.background },
    error: { main: colors.error, contrastText: colors.background },
    background: { default: colors.background, paper: colors.surface },
    text: { primary: colors.textPrimary, secondary: colors.textSecondary },
    divider: colors.divider,
  },
  shape: { borderRadius: radii.control },
  typography: {
    fontFamily: "inherit",
    fontSize: 16,
    h1: { fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.2 },
    h2: { fontSize: "1.375rem", fontWeight: 700, lineHeight: 1.25 },
    h3: { fontSize: "1.125rem", fontWeight: 700, lineHeight: 1.3 },
    subtitle1: { fontWeight: 500 },
    body1: { fontSize: "1rem" },
    body2: { fontSize: "0.875rem" },
    caption: { fontSize: "0.75rem" },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiButtonBase: {
      styleOverrides: {
        root: {
          "&.Mui-focusVisible": {
            outline: `2px solid ${colors.primaryLight}`,
            outlineOffset: 2,
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ ownerState }) => ({
          minHeight: TAP_TARGET,
          paddingInline: 16,
          ...(ownerState.color === "primary" &&
            ownerState.variant !== "contained" && {
              "--variant-outlinedColor": colors.primaryLight,
              "--variant-textColor": colors.primaryLight,
            }),
        }),
        outlined: { borderColor: colors.divider },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { minWidth: TAP_TARGET, minHeight: TAP_TARGET } },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
        outlined: { borderColor: colors.divider },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: radii.card } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: TAP_TARGET,
          backgroundColor: colors.surface,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: colors.divider },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: colors.surfaceRaised,
          border: `1px solid ${colors.divider}`,
          fontWeight: 500,
          "&.MuiChip-clickable": { minHeight: TAP_TARGET },
        },
      },
    },
  },
});
