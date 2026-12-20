import { defaultAvatar } from "../../convex/avatars";

const CLOUD_URL =
  ((import.meta as any).env?.VITE_CONVEX_URL as string | undefined) || "https://spotted-gecko-41.convex.cloud";

/** HTTP-adressen til Convex (profilfigurene), utledet fra den vanlige adressen. */
export const CONVEX_SITE_URL = CLOUD_URL.replace(/\.convex\.cloud\/?$/, ".convex.site");

/** Maskoten som vises for brukere uten eget profilbilde. */
export const fallbackAvatar = (name: string) => defaultAvatar(name, CONVEX_SITE_URL);
