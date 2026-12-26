type BreadcrumbTarget = "/applications" | "/career" | "/documents" | "/opportunities" | "/profile";

export type RouteBreadcrumbItem = {
  label: string;
  /** The page the item opens. The current page has none. */
  to?: BreadcrumbTarget;
};

export type RouteBreadcrumb = readonly RouteBreadcrumbItem[];

declare module "@tanstack/react-router" {
  // The router reads the type of `staticData` from this interface.
  // biome-ignore lint/style/useConsistentTypeDefinitions: only an interface can be merged.
  interface StaticDataRouteOption {
    breadcrumb?: RouteBreadcrumb;
  }
}
