import { useOutletContext } from "react-router-dom";
import type { useAdminDashboard } from "./useAdminDashboard";

export type AdminWorkspace = ReturnType<typeof useAdminDashboard>;

// The layout owns one dashboard instance so filters and mutations survive navigation.
export function useAdminWorkspace() {
  return useOutletContext<AdminWorkspace>();
}
