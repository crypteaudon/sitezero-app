import "server-only";
import { getSession, type Session } from "@/lib/session";
import { getSiteForDashboard } from "@/lib/sites";
import type { Site } from "@/lib/types";

export interface Dashboard {
  site: Site;
  session: Session;
  /** Inside the SiteZero app: its own menu is on screen, so ours is hidden */
  embedded: boolean;
}

/** The signed-in owner's site, or null (show the sign-in screen). */
export async function loadDashboard(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<Dashboard | null> {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  if (!session) return null;
  const site = await getSiteForDashboard(session.siteId);
  if (!site) return null;
  return { site, session, embedded: sp.embed === "1" || session.via === "ghl" };
}

export { dashHref } from "./_components/ui";
