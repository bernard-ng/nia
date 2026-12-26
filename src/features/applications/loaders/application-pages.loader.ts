import { notFound } from "@tanstack/react-router";

import { getApplication, listApplications } from "~/features/applications/application.functions";
import { getProfiles } from "~/features/profile/profile.functions";

export function loadApplicationsPage() {
  return listApplications();
}

export async function loadApplicationDetailPage({ params }: { params: { applicationId: string } }) {
  const [application, profiles] = await Promise.all([
    getApplication({ data: { id: params.applicationId } }),
    getProfiles(),
  ]);
  if (!application) throw notFound();
  return { application, profiles };
}
