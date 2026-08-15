import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, Sparkles, UserRound } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";

import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { getOnboardingStatus } from "~/core/auth/auth.functions";
import {
  completeOnboardingCareer,
  getAccountLinks,
  getAccountSettings,
  saveAccountLink,
  updateAccountSettings,
} from "~/features/workspace/server/workspace.functions";

type PersonalValues = {
  email: string;
  github: string;
  linkedin: string;
  name: string;
  phoneNumber: string;
  physicalAddress: string;
};

type ExperienceValues = {
  current: boolean;
  employmentType: string;
  endDate: string;
  enSummary: string;
  enTitle: string;
  frSummary: string;
  frTitle: string;
  location: string;
  locationType: string;
  organization: string;
  skills: string;
  startDate: string;
};

type EducationValues = {
  endDate: string;
  enDegree: string;
  enDescription: string;
  enField: string;
  frDegree: string;
  frDescription: string;
  frField: string;
  grade: string;
  school: string;
  startDate: string;
};

const emptyExperience: ExperienceValues = {
  current: false,
  employmentType: "full_time",
  endDate: "",
  enSummary: "",
  enTitle: "",
  frSummary: "",
  frTitle: "",
  location: "",
  locationType: "on_site",
  organization: "",
  skills: "",
  startDate: "",
};

const emptyEducation: EducationValues = {
  endDate: "",
  enDegree: "",
  enDescription: "",
  enField: "",
  frDegree: "",
  frDescription: "",
  frField: "",
  grade: "",
  school: "",
  startDate: "",
};

const textareaClass =
  "min-h-28 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export const Route = createFileRoute("/onboarding")({
  ssr: true,
  loader: async () => {
    const [account, links, status] = await Promise.all([
      getAccountSettings(),
      getAccountLinks(),
      getOnboardingStatus(),
    ]);
    return { account, links, status };
  },
  head: () => ({ meta: [{ title: "Get started · Nia" }] }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const initial = Route.useLoaderData();
  const existingLinkedIn = initial.links.find((link) => link.label.toLowerCase() === "linkedin");
  const existingGitHub = initial.links.find((link) => link.label.toLowerCase() === "github");
  const [linkIds, setLinkIds] = useState({
    github: existingGitHub?.id,
    linkedin: existingLinkedIn?.id,
  });
  const [step, setStep] = useState<1 | 2>(initial.status.personalComplete ? 2 : 1);
  const [personal, setPersonal] = useState<PersonalValues>({
    ...initial.account,
    github: existingGitHub?.url ?? "",
    linkedin: existingLinkedIn?.url ?? "",
  });
  const [experience, setExperience] = useState(emptyExperience);
  const [education, setEducation] = useState(emptyEducation);
  const [includeExperience, setIncludeExperience] = useState(true);
  const [includeEducation, setIncludeEducation] = useState(false);
  const [skills, setSkills] = useState("");
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savePersonal = useServerFn(updateAccountSettings);
  const saveLink = useServerFn(saveAccountLink);
  const saveCareer = useServerFn(completeOnboardingCareer);

  async function submitPersonal(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (
      !personal.name.trim() ||
      !personal.email.trim() ||
      !personal.phoneNumber.trim() ||
      !personal.physicalAddress.trim()
    ) {
      setError("Full name, email, phone number, and physical address are required.");
      return;
    }
    setSaving(true);
    try {
      await savePersonal({
        data: {
          email: personal.email,
          name: personal.name,
          phoneNumber: personal.phoneNumber,
          physicalAddress: personal.physicalAddress,
        },
      });
      if (personal.linkedin.trim()) {
        const link = await saveLink({
          data: { id: linkIds.linkedin, label: "LinkedIn", url: personal.linkedin.trim() },
        });
        setLinkIds((current) => ({ ...current, linkedin: link.id }));
      }
      if (personal.github.trim()) {
        const link = await saveLink({
          data: { id: linkIds.github, label: "GitHub", url: personal.github.trim() },
        });
        setLinkIds((current) => ({ ...current, github: link.id }));
      }
      setStep(2);
      window.scrollTo({ behavior: "smooth", top: 0 });
    } catch {
      setError("We could not save your information. Check the fields and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function submitCareer(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (includeExperience && (!experience.enTitle.trim() || !experience.organization.trim())) {
      setError("Add the English job title and organization for your experience.");
      return;
    }
    if (includeEducation && !education.school.trim()) {
      setError("Add the school for your education entry.");
      return;
    }
    if (!includeExperience && !includeEducation && !skills.trim()) {
      setError("Add an experience, education, or at least one skill to continue.");
      return;
    }
    setSaving(true);
    try {
      await saveCareer({
        data: {
          education: includeEducation
            ? {
                ...education,
                endDate: education.endDate || null,
                startDate: education.startDate || null,
              }
            : null,
          experience: includeExperience
            ? {
                ...experience,
                endDate: experience.endDate || null,
                startDate: experience.startDate || null,
              }
            : null,
          skills,
        },
      });
      window.location.assign("/");
    } catch {
      setError("We could not save your career data. Check the required fields and try again.");
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div>
              <p className="text-lg font-semibold">Nia</p>
              <p className="text-xs text-muted-foreground">Build your career workspace</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Step {step} of 2</p>
        </header>

        <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-lg border bg-background">
          <ProgressStep
            active={step === 1}
            complete={step === 2}
            icon={UserRound}
            label="Personal information"
          />
          <ProgressStep
            active={step === 2}
            complete={false}
            icon={BriefcaseBusiness}
            label="Career data"
          />
        </div>

        <section className="overflow-hidden rounded-xl border bg-background shadow-sm">
          <div className="border-b px-6 py-6 sm:px-8">
            <h1 className="text-xl font-semibold">
              {step === 1 ? "Complete your personal information" : "Add your career data"}
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {step === 1
                ? "These account details stay the same across every profile and resume."
                : "Career entries belong to your account. Later, you can reuse the same entries in any profile without duplicating them."}
            </p>
          </div>

          {step === 1 ? (
            <form className="space-y-7 p-6 sm:p-8" onSubmit={submitPersonal}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name *">
                  <Input
                    autoComplete="name"
                    onChange={(event) => setPersonal({ ...personal, name: event.target.value })}
                    placeholder="Your legal or professional name"
                    required
                    value={personal.name}
                  />
                </Field>
                <Field label="Email address *">
                  <Input
                    autoComplete="email"
                    onChange={(event) => setPersonal({ ...personal, email: event.target.value })}
                    required
                    type="email"
                    value={personal.email}
                  />
                </Field>
                <Field label="Phone number *">
                  <Input
                    autoComplete="tel"
                    onChange={(event) =>
                      setPersonal({ ...personal, phoneNumber: event.target.value })
                    }
                    placeholder="e.g. +243 000 000 000"
                    required
                    type="tel"
                    value={personal.phoneNumber}
                  />
                </Field>
                <Field label="Physical address *">
                  <Input
                    autoComplete="street-address"
                    onChange={(event) =>
                      setPersonal({ ...personal, physicalAddress: event.target.value })
                    }
                    placeholder="City, region, country"
                    required
                    value={personal.physicalAddress}
                  />
                </Field>
              </div>

              <div className="border-t pt-7">
                <h2 className="text-sm font-semibold">Professional links</h2>
                <p className="mb-5 mt-1 text-xs text-muted-foreground">
                  Optional account-wide links. You will choose which ones appear in each profile
                  header.
                </p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="LinkedIn URL">
                    <Input
                      onChange={(event) =>
                        setPersonal({ ...personal, linkedin: event.target.value })
                      }
                      placeholder="https://linkedin.com/in/..."
                      type="url"
                      value={personal.linkedin}
                    />
                  </Field>
                  <Field label="GitHub URL">
                    <Input
                      onChange={(event) => setPersonal({ ...personal, github: event.target.value })}
                      placeholder="https://github.com/..."
                      type="url"
                      value={personal.github}
                    />
                  </Field>
                </div>
              </div>

              <FormFooter error={error} saving={saving} submitLabel="Continue to career data" />
            </form>
          ) : (
            <form className="space-y-8 p-6 sm:p-8" onSubmit={submitCareer}>
              <OptionalSection
                checked={includeExperience}
                description="Add a role once and link it to multiple profiles later."
                label="Work experience"
                onCheckedChange={setIncludeExperience}
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Organization *">
                    <Input
                      onChange={(event) =>
                        setExperience({ ...experience, organization: event.target.value })
                      }
                      placeholder="e.g. Microsoft"
                      value={experience.organization}
                    />
                  </Field>
                  <Field label="Employment type">
                    <Choice
                      onChange={(employmentType) =>
                        setExperience({ ...experience, employmentType })
                      }
                      options={[
                        ["full_time", "Full-time"],
                        ["part_time", "Part-time"],
                        ["contract", "Contract"],
                        ["freelance", "Freelance"],
                        ["internship", "Internship"],
                      ]}
                      value={experience.employmentType}
                    />
                  </Field>
                  <Field label="Location">
                    <Input
                      onChange={(event) =>
                        setExperience({ ...experience, location: event.target.value })
                      }
                      placeholder="City or region"
                      value={experience.location}
                    />
                  </Field>
                  <Field label="Location type">
                    <Choice
                      onChange={(locationType) => setExperience({ ...experience, locationType })}
                      options={[
                        ["on_site", "On-site"],
                        ["hybrid", "Hybrid"],
                        ["remote", "Remote"],
                      ]}
                      value={experience.locationType}
                    />
                  </Field>
                  <Field label="Start date">
                    <Input
                      onChange={(event) =>
                        setExperience({ ...experience, startDate: event.target.value })
                      }
                      type="date"
                      value={experience.startDate}
                    />
                  </Field>
                  <Field label="End date">
                    <Input
                      disabled={experience.current}
                      onChange={(event) =>
                        setExperience({ ...experience, endDate: event.target.value })
                      }
                      type="date"
                      value={experience.endDate}
                    />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={experience.current}
                    onCheckedChange={(checked) =>
                      setExperience({ ...experience, current: checked === true, endDate: "" })
                    }
                  />
                  I currently work here
                </label>
                <TranslatedExperience
                  language={language}
                  onLanguageChange={setLanguage}
                  onUpdate={setExperience}
                  value={experience}
                />
                <Field label="Skills used in this role">
                  <Input
                    onChange={(event) =>
                      setExperience({ ...experience, skills: event.target.value })
                    }
                    placeholder="React, Symfony, PostgreSQL"
                    value={experience.skills}
                  />
                </Field>
              </OptionalSection>

              <OptionalSection
                checked={includeEducation}
                description="Add a school, degree, or training program."
                label="Education"
                onCheckedChange={setIncludeEducation}
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="School *">
                    <Input
                      onChange={(event) =>
                        setEducation({ ...education, school: event.target.value })
                      }
                      placeholder="e.g. University of Lubumbashi"
                      value={education.school}
                    />
                  </Field>
                  <Field label="Grade">
                    <Input
                      onChange={(event) =>
                        setEducation({ ...education, grade: event.target.value })
                      }
                      value={education.grade}
                    />
                  </Field>
                  <Field label="Start date">
                    <Input
                      onChange={(event) =>
                        setEducation({ ...education, startDate: event.target.value })
                      }
                      type="date"
                      value={education.startDate}
                    />
                  </Field>
                  <Field label="End date or expected">
                    <Input
                      onChange={(event) =>
                        setEducation({ ...education, endDate: event.target.value })
                      }
                      type="date"
                      value={education.endDate}
                    />
                  </Field>
                </div>
                <TranslatedEducation
                  language={language}
                  onLanguageChange={setLanguage}
                  onUpdate={setEducation}
                  value={education}
                />
              </OptionalSection>

              <div className="space-y-2 border-t pt-8">
                <h2 className="text-sm font-semibold">Core skills</h2>
                <p className="text-xs text-muted-foreground">
                  Add skills that are not tied to one specific role. Separate each skill with a
                  comma.
                </p>
                <Input
                  onChange={(event) => setSkills(event.target.value)}
                  placeholder="React, React Native, Symfony, TypeScript"
                  value={skills}
                />
              </div>

              <div className="flex flex-col-reverse gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Button onClick={() => setStep(1)} type="button" variant="ghost">
                  <ArrowLeft /> Personal information
                </Button>
                <div className="flex flex-col items-end gap-2">
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  <Button disabled={saving} size="lg" type="submit">
                    {saving ? "Creating workspace…" : "Finish setup"}
                    {!saving && <ArrowRight />}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function ProgressStep({
  active,
  complete,
  icon: Icon,
  label,
}: {
  active: boolean;
  complete: boolean;
  icon: typeof UserRound;
  label: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-4 text-sm ${
        active ? "bg-primary/5 font-medium text-foreground" : "text-muted-foreground"
      }`}
    >
      <span
        className={`flex size-7 items-center justify-center rounded-full ${
          active || complete ? "bg-primary text-primary-foreground" : "bg-muted"
        }`}
      >
        {complete ? <Check className="size-4" /> : <Icon className="size-4" />}
      </span>
      {label}
    </div>
  );
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function FormFooter({
  error,
  saving,
  submitLabel,
}: {
  error: string;
  saving: boolean;
  submitLabel: string;
}) {
  return (
    <div className="flex flex-col items-end gap-2 border-t pt-6">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button disabled={saving} size="lg" type="submit">
        {saving ? "Saving…" : submitLabel}
        {!saving && <ArrowRight />}
      </Button>
    </div>
  );
}

function OptionalSection({
  checked,
  children,
  description,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  children: ReactNode;
  description: string;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <section className="rounded-lg border">
      <label className="flex cursor-pointer items-start gap-3 px-5 py-4">
        <Checkbox
          checked={checked}
          className="mt-0.5"
          onCheckedChange={(value) => onCheckedChange(value === true)}
        />
        <span>
          <span className="block text-sm font-semibold">{label}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
        </span>
      </label>
      {checked ? <div className="space-y-5 border-t p-5">{children}</div> : null}
    </section>
  );
}

function Choice({
  onChange,
  options,
  value,
}: {
  onChange: (value: string) => void;
  options: [string, string][];
  value: string;
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([optionValue, label]) => (
          <SelectItem key={optionValue} value={optionValue}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TranslatedExperience({
  language,
  onLanguageChange,
  onUpdate,
  value,
}: {
  language: "en" | "fr";
  onLanguageChange: (value: "en" | "fr") => void;
  onUpdate: (value: ExperienceValues) => void;
  value: ExperienceValues;
}) {
  return (
    <Tabs onValueChange={(next) => onLanguageChange(next as "en" | "fr")} value={language}>
      <TabsList className="w-full justify-start" variant="line">
        <TabsTrigger className="flex-none" value="en">
          English
        </TabsTrigger>
        <TabsTrigger className="flex-none" value="fr">
          French
        </TabsTrigger>
      </TabsList>
      <TabsContent className="space-y-5 pt-3" value="en">
        <Field label="Job title *">
          <Input
            onChange={(event) => onUpdate({ ...value, enTitle: event.target.value })}
            placeholder="e.g. Senior software engineer"
            value={value.enTitle}
          />
        </Field>
        <Field label="Highlights">
          <textarea
            className={textareaClass}
            onChange={(event) => onUpdate({ ...value, enSummary: event.target.value })}
            placeholder="Projects, problems you solved, and results you achieved…"
            value={value.enSummary}
          />
        </Field>
      </TabsContent>
      <TabsContent className="space-y-5 pt-3" value="fr">
        <Field label="Titre du poste">
          <Input
            onChange={(event) => onUpdate({ ...value, frTitle: event.target.value })}
            placeholder="p. ex. Ingénieur logiciel senior"
            value={value.frTitle}
          />
        </Field>
        <Field label="Réalisations">
          <textarea
            className={textareaClass}
            onChange={(event) => onUpdate({ ...value, frSummary: event.target.value })}
            placeholder="Projets, problèmes résolus et résultats obtenus…"
            value={value.frSummary}
          />
        </Field>
      </TabsContent>
    </Tabs>
  );
}

function TranslatedEducation({
  language,
  onLanguageChange,
  onUpdate,
  value,
}: {
  language: "en" | "fr";
  onLanguageChange: (value: "en" | "fr") => void;
  onUpdate: (value: EducationValues) => void;
  value: EducationValues;
}) {
  return (
    <Tabs onValueChange={(next) => onLanguageChange(next as "en" | "fr")} value={language}>
      <TabsList className="w-full justify-start" variant="line">
        <TabsTrigger className="flex-none" value="en">
          English
        </TabsTrigger>
        <TabsTrigger className="flex-none" value="fr">
          French
        </TabsTrigger>
      </TabsList>
      <TabsContent className="space-y-5 pt-3" value="en">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Degree">
            <Input
              onChange={(event) => onUpdate({ ...value, enDegree: event.target.value })}
              placeholder="e.g. Bachelor of Science"
              value={value.enDegree}
            />
          </Field>
          <Field label="Field of study">
            <Input
              onChange={(event) => onUpdate({ ...value, enField: event.target.value })}
              placeholder="e.g. Computer science"
              value={value.enField}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            className={textareaClass}
            onChange={(event) => onUpdate({ ...value, enDescription: event.target.value })}
            value={value.enDescription}
          />
        </Field>
      </TabsContent>
      <TabsContent className="space-y-5 pt-3" value="fr">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Diplôme">
            <Input
              onChange={(event) => onUpdate({ ...value, frDegree: event.target.value })}
              placeholder="p. ex. Licence"
              value={value.frDegree}
            />
          </Field>
          <Field label="Domaine d'études">
            <Input
              onChange={(event) => onUpdate({ ...value, frField: event.target.value })}
              placeholder="p. ex. Informatique"
              value={value.frField}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            className={textareaClass}
            onChange={(event) => onUpdate({ ...value, frDescription: event.target.value })}
            value={value.frDescription}
          />
        </Field>
      </TabsContent>
    </Tabs>
  );
}
