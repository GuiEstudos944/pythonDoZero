"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./auth-provider";
import { DataProvider } from "./data-provider";

/** Composicao dos providers de autenticacao e dados. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <DataProvider>{children}</DataProvider>
    </AuthProvider>
  );
}
