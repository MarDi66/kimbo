function isLocalhostHost() {
  if (typeof window === "undefined") return false;
  const hostname = window.location.hostname;
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  );
}

export function isPostHogEnabled() {
  if (process.env.NODE_ENV !== "production") return false;
  if (isLocalhostHost()) return false;
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
}
