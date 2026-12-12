"use client";

import { createContext, useContext } from "react";

export type WorkspaceMode = "mobile" | "one" | "two" | "three";

export const WorkspaceContext = createContext<WorkspaceMode>("mobile");

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
