/** Keeps a redirect inside the application. Browsers read a backslash as a slash, so "/\host" is another site. */
export function safeRedirect(target: string | undefined) {
  if (!target?.startsWith("/") || /^\/[\\/]/.test(target)) {
    return "/";
  }

  return target;
}
