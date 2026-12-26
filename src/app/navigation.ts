import {
  BriefcaseBusinessIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  type LucideIcon,
  SendIcon,
  UserRoundIcon,
} from "lucide-react";

type NavigationPath =
  | "/"
  | "/applications"
  | "/career"
  | "/documents"
  | "/opportunities"
  | "/profile";

export type NavigationItem = {
  icon: LucideIcon;
  title: string;
  to: NavigationPath;
};

type NavigationGroup = {
  items: readonly NavigationItem[];
  title: string;
};

/** The pages of the application, by the job they do. The sidebar and the search window list them. */
export const navigationGroups: readonly NavigationGroup[] = [
  {
    items: [{ icon: LayoutDashboardIcon, title: "Overview", to: "/" }],
    title: "Workspace",
  },
  {
    items: [
      { icon: SendIcon, title: "Applications", to: "/applications" },
      { icon: BriefcaseBusinessIcon, title: "Opportunities", to: "/opportunities" },
    ],
    title: "Pipeline",
  },
  {
    items: [
      { icon: FileTextIcon, title: "Documents", to: "/documents" },
      { icon: LibraryBigIcon, title: "Career library", to: "/career" },
      { icon: UserRoundIcon, title: "Profiles", to: "/profile" },
    ],
    title: "Career",
  },
];

export function isCurrentPage(to: NavigationPath, pathname: string) {
  return pathname === to || (to !== "/" && pathname.startsWith(`${to}/`));
}
