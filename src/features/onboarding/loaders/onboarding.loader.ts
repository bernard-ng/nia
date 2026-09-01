import { getOnboardingStatus } from "~/features/auth/server/auth.functions";
import {
  getAccountLinks,
  getAccountSettings,
} from "~/features/workspace/server/controllers/account.functions";

export async function loadOnboardingPage() {
  const [account, links, status] = await Promise.all([
    getAccountSettings(),
    getAccountLinks(),
    getOnboardingStatus(),
  ]);
  return { account, links, status };
}
