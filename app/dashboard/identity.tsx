"use client";

import { createContext, ReactNode, useContext } from "react";

const DashboardIdentityContext = createContext("Account");

export function DashboardIdentityProvider({ name, children }: { name: string; children: ReactNode }) {
  return <DashboardIdentityContext.Provider value={name}>{children}</DashboardIdentityContext.Provider>;
}

export function useDashboardIdentity() {
  return useContext(DashboardIdentityContext);
}
