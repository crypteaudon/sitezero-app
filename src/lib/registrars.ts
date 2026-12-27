import "server-only";

/**
 * Where a domain's DNS is managed, so the dashboard can show that company's own steps.
 * Looked up from public RDAP data (rdap.org): the nameservers say who hosts the DNS (that's
 * where records are edited), the registrar is the fallback.
 */
export type DnsHost =
  | "godaddy"
  | "namecheap"
  | "squarespace"
  | "wix"
  | "cloudflare"
  | "networksolutions"
  | "ionos"
  | "porkbun"
  | "hostinger"
  | "bluehost"
  | "other";

export interface DnsGuide {
  host: DnsHost;
  /** Company name to show, e.g. "GoDaddy" */
  name: string;
  /** Where to sign in, when we know it */
  url?: string;
  steps: string[];
  /** A, CNAME: whether this host can't hold the www CNAME and needs a different step */
  note?: string;
}

const BY_NAMESERVER: [RegExp, DnsHost][] = [
  [/domaincontrol\.com$/, "godaddy"],
  [/registrar-servers\.com$/, "namecheap"],
  [/(squarespacedns\.com|squarespace\.com|googledomains\.com)$/, "squarespace"],
  [/(wixdns\.net|wix\.com)$/, "wix"],
  [/cloudflare\.com$/, "cloudflare"],
  [/worldnic\.com$/, "networksolutions"],
  [/ui-dns\.(com|de|org|biz)$/, "ionos"],
  [/porkbun\.com$/, "porkbun"],
  [/dns-parking\.com$/, "hostinger"],
  [/bluehost\.com$/, "bluehost"],
];

const BY_REGISTRAR: [RegExp, DnsHost][] = [
  [/godaddy|wild west/i, "godaddy"],
  [/namecheap/i, "namecheap"],
  [/squarespace|google/i, "squarespace"],
  [/wix/i, "wix"],
  [/cloudflare/i, "cloudflare"],
  [/network solutions|web\.com/i, "networksolutions"],
  [/ionos|1&1/i, "ionos"],
  [/porkbun/i, "porkbun"],
  [/hostinger/i, "hostinger"],
  [/fastdomain|bluehost/i, "bluehost"],
];

const RECORDS = "an A record with name @ and value 76.76.21.21, and a CNAME record with name www and value cname.vercel-dns.com";

const GUIDES: Record<DnsHost, Omit<DnsGuide, "host">> = {
  godaddy: {
    name: "GoDaddy",
    url: "https://dcc.godaddy.com/control/portfolio",
    steps: [
      "Sign in to GoDaddy and open My Products, then Domains.",
      "Next to your domain, choose DNS.",
      "Edit the A record named @ so it points to 76.76.21.21. Delete any other A record named @.",
      "Edit the CNAME named www so it points to cname.vercel-dns.com (add it if it isn't there). Save.",
    ],
  },
  namecheap: {
    name: "Namecheap",
    url: "https://ap.www.namecheap.com/domains/list/",
    steps: [
      "Sign in to Namecheap and open Domain List.",
      "Click Manage next to your domain, then the Advanced DNS tab.",
      "Change the A Record with host @ to 76.76.21.21. Remove any URL Redirect or other A record for @.",
      "Set the CNAME Record with host www to cname.vercel-dns.com. Click the green check to save each one.",
    ],
  },
  squarespace: {
    name: "Squarespace Domains",
    url: "https://account.squarespace.com/domains",
    steps: [
      "Sign in at account.squarespace.com and open Domains (this is also where former Google Domains live).",
      "Choose your domain, then DNS, then DNS Settings.",
      "If you see Squarespace Defaults or a website preset, delete that preset first.",
      `Add custom records: ${RECORDS}. Save.`,
    ],
  },
  wix: {
    name: "Wix",
    url: "https://manage.wix.com/account/domains",
    steps: [
      "Sign in to Wix and open Domains in your account.",
      "Click the three dots next to your domain and choose Manage DNS Records.",
      "Under A (Host), edit the record for your domain to 76.76.21.21.",
      "Under CNAME (Aliases), set www to cname.vercel-dns.com. Save.",
    ],
    note: "If your old site is on Wix, keep your Wix plan until the new site shows on your domain, then cancel the website plan only (not the domain).",
  },
  cloudflare: {
    name: "Cloudflare",
    url: "https://dash.cloudflare.com",
    steps: [
      "Sign in to Cloudflare and choose your domain.",
      "Open DNS, then Records.",
      "Edit the A record for @ (your domain) to 76.76.21.21 and set Proxy status to DNS only (grey cloud).",
      "Edit or add a CNAME for www pointing to cname.vercel-dns.com, also DNS only. Save.",
    ],
  },
  networksolutions: {
    name: "Network Solutions",
    url: "https://www.networksolutions.com/my-account/login",
    steps: [
      "Sign in to Network Solutions and open My Domain Names.",
      "Choose your domain, then Advanced Tools, then Advanced DNS Records (Manage).",
      "Edit the A record for @ to 76.76.21.21.",
      "Edit the CNAME for www to cname.vercel-dns.com. Save.",
    ],
  },
  ionos: {
    name: "IONOS",
    url: "https://my.ionos.com/domains",
    steps: [
      "Sign in to IONOS and open Domains & SSL.",
      "Click the gear next to your domain and choose DNS.",
      "Edit the A record for @ to 76.76.21.21 (delete any AAAA record for @).",
      "Edit or add a CNAME for www pointing to cname.vercel-dns.com. Save.",
    ],
  },
  porkbun: {
    name: "Porkbun",
    url: "https://porkbun.com/account/domainsSpeedy",
    steps: [
      "Sign in to Porkbun and open Domain Management.",
      "Click DNS next to your domain.",
      "Edit the A record with a blank host to 76.76.21.21. Delete any ALIAS or parking record for it.",
      "Edit or add a CNAME with host www pointing to cname.vercel-dns.com. Save.",
    ],
  },
  hostinger: {
    name: "Hostinger",
    url: "https://hpanel.hostinger.com/domains",
    steps: [
      "Sign in to Hostinger (hPanel) and open Domains.",
      "Choose your domain, then DNS / Nameservers.",
      "Edit the A record named @ to 76.76.21.21.",
      "Edit the CNAME named www to cname.vercel-dns.com. Save.",
    ],
  },
  bluehost: {
    name: "Bluehost",
    url: "https://my.bluehost.com",
    steps: [
      "Sign in to Bluehost and open Domains.",
      "Choose your domain, then the DNS tab.",
      "Edit the A record with host @ to 76.76.21.21.",
      "Edit the CNAME with host www to cname.vercel-dns.com. Save.",
    ],
    note: "If your old site is hosted at Bluehost, keep that plan until the new site shows on your domain.",
  },
  other: {
    name: "your domain company",
    steps: [
      "Sign in where you bought your domain (or where your old website is hosted).",
      "Find the DNS settings. They may be called DNS, Zone Editor or Advanced DNS.",
      `Make sure there are ${RECORDS}. Delete any other A record for @.`,
      "Save. Don't change any other records.",
    ],
  },
};

export function guideFor(host: DnsHost): DnsGuide {
  return { host, ...GUIDES[host] };
}

interface Rdap {
  nameservers?: { ldhName?: string }[];
  entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }[];
}

/** Best guess at who manages the domain's DNS. Never throws; "other" when unknown. */
export async function lookupDnsHost(domain: string): Promise<DnsHost> {
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/rdap+json" },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return "other";
    const data = (await res.json()) as Rdap;
    for (const ns of data.nameservers ?? []) {
      const name = ns.ldhName?.toLowerCase().replace(/\.$/, "") ?? "";
      const hit = BY_NAMESERVER.find(([re]) => re.test(name));
      if (hit) return hit[1];
    }
    const registrar = data.entities?.find((e) => e.roles?.includes("registrar"));
    const fn = registrar?.vcardArray?.[1]?.find((f) => f[0] === "fn")?.[3] ?? "";
    return BY_REGISTRAR.find(([re]) => re.test(fn))?.[1] ?? "other";
  } catch {
    return "other";
  }
}
