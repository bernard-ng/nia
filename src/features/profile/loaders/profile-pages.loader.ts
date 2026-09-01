import { notFound } from "@tanstack/react-router";

import { getProfile, getProfiles } from "~/features/profile/profile.functions";

export const loadProfilesPage = () => getProfiles();

export async function loadProfileDetailPage({ params }: { params: { profileId: string } }) {
  const profile = await getProfile({ data: { id: params.profileId } });
  if (!profile) throw notFound();
  return profile;
}
