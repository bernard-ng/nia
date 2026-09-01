import { getDashboard, getRecentActivity } from "~/features/dashboard/dashboard.functions";

export async function loadDashboardPage() {
  return { dashboard: await getDashboard(), recentActivity: getRecentActivity() };
}
