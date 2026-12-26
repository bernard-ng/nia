import { toast } from "sonner";

export async function copyText(text: string, successMessage: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(successMessage);
  } catch {
    toast.error("Could not copy to the clipboard.");
  }
}

export function copyPageLink() {
  return copyText(window.location.href, "Link copied");
}
