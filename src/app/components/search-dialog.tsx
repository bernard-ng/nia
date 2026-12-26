import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  BriefcaseBusinessIcon,
  FileTextIcon,
  SearchIcon,
  SendIcon,
  Settings2Icon,
  UserRoundIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/core/ui/components/command";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { matchKeywords } from "~/core/ui/lib/command-filter";
import { applicationsQuery } from "~/features/applications/application.queries";
import { documentsQuery } from "~/features/documents/document.queries";
import { opportunitiesQuery } from "~/features/opportunities/opportunity.queries";
import { profilesQuery } from "~/features/profile/profile.queries";

import { navigationGroups } from "../navigation";

/** Finds a page or a record from anywhere. Ctrl+K or Cmd+K opens it. */
export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function openOnShortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setIsOpen((current) => !current);
      }
    }

    window.addEventListener("keydown", openOnShortcut);

    return () => window.removeEventListener("keydown", openOnShortcut);
  }, []);

  return (
    <CommandDialog
      description="Pages, applications, opportunities, documents and profiles"
      filter={matchKeywords}
      onOpenChange={setIsOpen}
      open={isOpen}
      title="Search"
      trigger={
        <ToolbarIconButton label="Search" shortcut={["mod", "K"]} type="button" variant="ghost">
          <SearchIcon />
        </ToolbarIconButton>
      }
    >
      <CommandInput placeholder="Search Nia…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <SearchResults onOpened={() => setIsOpen(false)} />
      </CommandList>
    </CommandDialog>
  );
}

type SearchResultsProps = { onOpened: () => void };

/** The window mounts it when it opens, so the records load only then. */
function SearchResults({ onOpened }: SearchResultsProps) {
  const navigate = useNavigate();
  const { data: applications = [] } = useQuery(applicationsQuery());
  const { data: opportunities = [] } = useQuery(opportunitiesQuery());
  const { data: documents = [] } = useQuery(documentsQuery());
  const { data: profiles = [] } = useQuery(profilesQuery());

  return (
    <>
      <CommandGroup heading="Pages">
        {navigationGroups
          .flatMap((group) => group.items)
          .map(({ icon: Icon, title, to }) => (
            <CommandItem
              key={to}
              keywords={[title]}
              onSelect={() => {
                onOpened();
                void navigate({ to });
              }}
              value={`page:${to}`}
            >
              <Icon />
              {title}
            </CommandItem>
          ))}
        <CommandItem
          keywords={["Settings"]}
          onSelect={() => {
            onOpened();
            void navigate({ to: "/settings" });
          }}
          value="page:/settings"
        >
          <Settings2Icon />
          Settings
        </CommandItem>
      </CommandGroup>
      {applications.length > 0 ? (
        <CommandGroup heading="Applications">
          {applications.map(({ id, organization, title }) => (
            <CommandItem
              key={id}
              keywords={[title, organization]}
              onSelect={() => {
                onOpened();
                void navigate({
                  params: { applicationId: id },
                  to: "/applications/$applicationId",
                });
              }}
              value={`application:${id}`}
            >
              <SendIcon />
              <SearchResultText caption={organization} title={title} />
            </CommandItem>
          ))}
        </CommandGroup>
      ) : null}
      {opportunities.length > 0 ? (
        <CommandGroup heading="Opportunities">
          {opportunities.map(({ id, organization, title }) => (
            <CommandItem
              key={id}
              keywords={[title, organization]}
              onSelect={() => {
                onOpened();
                void navigate({
                  params: { opportunityId: id },
                  to: "/opportunities/$opportunityId",
                });
              }}
              value={`opportunity:${id}`}
            >
              <BriefcaseBusinessIcon />
              <SearchResultText caption={organization} title={title} />
            </CommandItem>
          ))}
        </CommandGroup>
      ) : null}
      {documents.length > 0 ? (
        <CommandGroup heading="Documents">
          {documents.map(({ fileName, id, name }) => (
            <CommandItem
              key={id}
              keywords={[name, fileName]}
              onSelect={() => {
                onOpened();
                void navigate({ params: { documentId: id }, to: "/documents/$documentId" });
              }}
              value={`document:${id}`}
            >
              <FileTextIcon />
              <SearchResultText caption={fileName} title={name} />
            </CommandItem>
          ))}
        </CommandGroup>
      ) : null}
      {profiles.length > 0 ? (
        <CommandGroup heading="Profiles">
          {profiles.map(({ headline, id, name }) => (
            <CommandItem
              key={id}
              keywords={[name, headline]}
              onSelect={() => {
                onOpened();
                void navigate({ params: { profileId: id }, to: "/profile/$profileId" });
              }}
              value={`profile:${id}`}
            >
              <UserRoundIcon />
              <SearchResultText caption={headline} title={name} />
            </CommandItem>
          ))}
        </CommandGroup>
      ) : null}
    </>
  );
}

type SearchResultTextProps = { caption: string; title: string };

function SearchResultText({ caption, title }: SearchResultTextProps) {
  return (
    <>
      <span className="truncate">{title}</span>
      <span className="truncate text-muted-foreground text-xs">{caption}</span>
    </>
  );
}
