import { notFound } from "@tanstack/react-router";

import { EMPTY_APPLICATION_SEARCH } from "~/features/applications/model/application-route.contracts";
import {
  getApplication,
  listApplications,
} from "~/features/workspace/server/controllers/application.functions";
import { getProfiles } from "~/features/workspace/server/controllers/profile.functions";

export const loadApplicationsPage = () => listApplications({ data: EMPTY_APPLICATION_SEARCH });

export async function loadApplicationDetailPage({ params }: { params: { applicationId: string } }) {
  const [application, profiles] = await Promise.all([
    getApplication({ data: { id: params.applicationId } }),
    getProfiles(),
  ]);
  if (!application) throw notFound();
  return { application, profiles };
}
