import { createFormHook, createFormHookContexts, formOptions } from "@tanstack/react-form";
import type { z } from "zod";

import { onboardingCareerSchema } from "../onboarding.contracts";

type CareerFormValues = z.input<typeof onboardingCareerSchema>;

const { fieldContext, formContext } = createFormHookContexts();

/** Lets the parts of the career step share one typed form. */
export const { useAppForm: useCareerForm, withForm: withCareerForm } = createFormHook({
  fieldComponents: {},
  fieldContext,
  formComponents: {},
  formContext,
});

export const emptyExperience: NonNullable<CareerFormValues["experience"]> = {
  current: false,
  employmentType: "Full-time",
  endDate: null,
  enSummary: "",
  enTitle: "",
  frSummary: "",
  frTitle: "",
  location: "",
  locationType: "On-site",
  organization: "",
  skills: "",
  startDate: null,
};

export const emptyEducation: NonNullable<CareerFormValues["education"]> = {
  enDegree: "",
  enDescription: "",
  endDate: null,
  enField: "",
  frDegree: "",
  frDescription: "",
  frField: "",
  grade: "",
  school: "",
  startDate: null,
};

const defaultValues: CareerFormValues = {
  education: null,
  experience: emptyExperience,
  skills: "",
};

export const careerFormOptions = formOptions({
  defaultValues,
  validators: { onSubmit: onboardingCareerSchema },
});
