import { BadgeCheckIcon } from "lucide-react";

import { PillField } from "~/core/ui/components/pill-field";
import { SelectPill } from "~/core/ui/components/select-pill";

type CertifiedPillProps = { onChange: (certified: boolean) => void; value: boolean };

const labels = { no: "Not certified", yes: "Certified" };

export function CertifiedPill({ onChange, value }: CertifiedPillProps) {
  return (
    <PillField label="Certification">
      <SelectPill
        icon={<BadgeCheckIcon />}
        labels={labels}
        onChange={(answer) => onChange(answer === "yes")}
        options={["no", "yes"]}
        value={value ? "yes" : "no"}
      />
    </PillField>
  );
}
