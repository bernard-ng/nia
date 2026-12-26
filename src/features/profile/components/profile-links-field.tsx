import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Checkbox } from "~/core/ui/components/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/core/ui/components/field";
import { accountLinksQuery } from "~/features/account/account.queries";

type ProfileLinksFieldProps = { onChange: (linkIds: string[]) => void; value: readonly string[] };

export function ProfileLinksField({ onChange, value }: ProfileLinksFieldProps) {
  const { data: links = [], isError, isPending } = useQuery(accountLinksQuery());

  return (
    <FieldSet>
      <FieldLegend variant="label">Links in the header of the resume</FieldLegend>
      {links.map((link) => {
        const controlId = `profile-link-${link.id}`;

        return (
          <Field key={link.id} orientation="horizontal">
            <Checkbox
              checked={value.includes(link.id)}
              id={controlId}
              onCheckedChange={(isChecked) =>
                onChange(
                  isChecked ? [...value, link.id] : value.filter((linkId) => linkId !== link.id),
                )
              }
            />
            <FieldContent>
              <FieldLabel htmlFor={controlId}>{link.label}</FieldLabel>
              <FieldDescription className="truncate">{link.url}</FieldDescription>
            </FieldContent>
          </Field>
        );
      })}
      {links.length === 0 && !isPending ? (
        <FieldDescription>
          {isError ? (
            "Could not load your links."
          ) : (
            <>
              No links yet. Add them in <Link to="/settings">the settings</Link>.
            </>
          )}
        </FieldDescription>
      ) : null}
    </FieldSet>
  );
}
