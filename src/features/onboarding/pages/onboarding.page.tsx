import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";

import { CareerForm } from "../components/career-form";
import { OnboardingLayout } from "../components/onboarding-layout";
import { PersonalForm } from "../components/personal-form";
import { findLink } from "../model/personal-form.contracts";

const routeApi = getRouteApi("/onboarding");

export function OnboardingPage() {
  const { account, links, status } = routeApi.useLoaderData();
  const [step, setStep] = useState<1 | 2>(status.personalComplete ? 2 : 1);

  if (step === 1) {
    return (
      <OnboardingLayout
        description="These details are the same on every profile and every resume."
        step={1}
        title="Who you are"
      >
        <PersonalForm
          defaultValues={{
            email: account.email,
            github: findLink(links, "GitHub")?.url ?? "",
            linkedin: findLink(links, "LinkedIn")?.url ?? "",
            name: account.name,
            phoneNumber: account.phoneNumber,
            physicalAddress: account.physicalAddress,
          }}
          onSaved={() => {
            setStep(2);
            window.scrollTo({ top: 0 });
          }}
        />
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout
      description="Add one role, one degree or a few skills. You can add the rest later."
      step={2}
      title="What you have done"
    >
      <CareerForm onBack={() => setStep(1)} />
    </OnboardingLayout>
  );
}
