export const ROLE_DASHBOARD_PATHS = {
  Administrator: "/admin/dashboard",
  "Fleet Manager": "/fleet-manager/dashboard",
  Dispatcher: "/dispatcher/dashboard",
  Driver: "/driver/dashboard",
};

export function getDashboardPath(role) {
  return ROLE_DASHBOARD_PATHS[role] || "/login";
}

export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export function getRoleWorkspaceSubtitle(role) {
  switch (role) {
    case "Administrator":
      return "Full System & RBAC Control";
    case "Fleet Manager":
      return "Fleet, Maintenance & Fuel";
    case "Dispatcher":
      return "Shipments, Trips & Routing";
    case "Driver":
      return "My Trips, Vehicle & Duty";
    default:
      return "Your Fleet. Our Priority.";
  }
}
