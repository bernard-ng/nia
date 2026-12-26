import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouteContext, useRouter } from "@tanstack/react-router";
import { ChevronsUpDownIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/core/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/core/ui/components/sidebar";
import { authClient } from "~/features/auth/client/auth-client";

/** The signed-in account, at the bottom of the sidebar, and the way out. */
export function AccountMenu() {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useRouteContext({ from: "__root__", select: (context) => context.session });
  const logOut = useMutation({
    meta: { errorMessage: "Could not log out. Try again." },
    mutationFn: async () => {
      const result = await authClient.signOut();

      if (result.error) {
        throw new Error(result.error.message);
      }
    },
    onSuccess: async () => {
      queryClient.clear();
      await router.navigate({ to: "/login" });
      await router.invalidate();
    },
  });

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton className="h-7 gap-1.5 rounded-lg px-1.5 font-medium text-muted-foreground data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground" />
            }
          >
            <span className="min-w-0 flex-1 truncate">
              {session?.user.name?.trim() || session?.user.email || "Account"}
            </span>
            <ChevronsUpDownIcon className="size-3.5!" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-auto min-w-(--anchor-width) max-w-80"
            side={isMobile ? "bottom" : "top"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate" title={session?.user.email}>
                  {session?.user.email ?? "Signed out"}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link to="/settings" />}>Settings</DropdownMenuItem>
            <DropdownMenuItem disabled={logOut.isPending} onClick={() => logOut.mutate()}>
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
