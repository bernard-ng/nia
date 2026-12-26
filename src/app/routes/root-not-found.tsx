import { Link } from "@tanstack/react-router";
import { CompassIcon } from "lucide-react";

import { Button } from "~/core/ui/components/button";
import { PageState } from "~/core/ui/components/page-state";
import { usePageLabel } from "~/core/ui/components/page-toolbar-slots";

export function RootNotFound() {
  usePageLabel("Page not found");

  return (
    <PageState
      description="This page does not exist or has moved."
      icon={<CompassIcon />}
      title="Page not found"
    >
      <Button nativeButton={false} render={<Link to="/" />} variant="outline">
        Back to the overview
      </Button>
    </PageState>
  );
}
