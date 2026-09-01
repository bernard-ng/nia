import {
  getDashboard,
  getRecentActivity,
} from "~/features/workspace/server/controllers/overview.functions";

export async function loadDashboardPage() {
  return { dashboard: await getDashboard(), recentActivity: getRecentActivity() };
}
