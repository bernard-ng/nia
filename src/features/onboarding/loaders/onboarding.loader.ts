import { getAccountLinks, getAccountSettings } from "~/features/account/account.functions";
import { getOnboardingStatus } from "~/features/auth/server/auth.functions";

export async function loadOnboardingPage() {
  const [account, links, status] = await Promise.all([
    getAccountSettings(),
    getAccountLinks(),
    getOnboardingStatus(),
  ]);
  return { account, links, status };
}
