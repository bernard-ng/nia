import { Check, Laptop, Moon, Sun } from "lucide-react";
import { useEffect } from "react";

import { Button } from "~/core/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "~/core/components/ui/dropdown-menu";
import { type ThemeMode, useApplicationStore } from "~/core/store/application-store";

const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { icon: Sun, label: "Light", value: "light" },
  { icon: Moon, label: "Dark", value: "dark" },
  { icon: Laptop, label: "System", value: "system" },
];

export function ThemeToggle() {
  const mode = useApplicationStore((state) => state.themeMode);
  const setMode = useApplicationStore((state) => state.setThemeMode);
  const CurrentIcon = themeOptions.find((option) => option.value === mode)?.icon ?? Laptop;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-8 w-8 shrink-0" size="icon" variant="ghost">
          <CurrentIcon className="h-4 w-4" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="mr-2 h-4 w-4" />
            <span className="flex-1">Light</span>
            {mode === "light" && <Check className="h-3.5 w-3.5" />}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuItem onClick={() => setMode("light")}>
              <span className="flex-1">Pure Light</span>
              {mode === "light" && <Check className="h-3.5 w-3.5" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMode("light")}>
              <span className="flex-1">Light</span>
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Moon className="mr-2 h-4 w-4" />
            <span className="flex-1">Dark</span>
            {mode === "dark" && <Check className="h-3.5 w-3.5" />}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuItem onClick={() => setMode("dark")}>
              <span className="flex-1">Dark</span>
              {mode === "dark" && <Check className="h-3.5 w-3.5" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMode("dark")}>
              <span className="flex-1">Magic Blue</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMode("dark")}>
              <span className="flex-1">Classic Dark</span>
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onClick={() => setMode("system")}>
          <Laptop className="mr-2 h-4 w-4" />
          <span className="flex-1">System</span>
          {mode === "system" && <Check className="h-3.5 w-3.5" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeApplier() {
  const mode = useApplicationStore((state) => state.themeMode);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle(
        "dark",
        mode === "dark" || (mode === "system" && media.matches),
      );
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [mode]);

  return null;
}
