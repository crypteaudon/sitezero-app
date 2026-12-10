import type { ReactNode } from "react";

// Line drawings of common household pests, drawn as field-guide specimens.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const SPECIMENS: { name: string; latin: string; svg: ReactNode }[] = [
  {
    name: "Ants",
    latin: "Formicidae",
    svg: (
      <g {...S}>
        <circle cx="30" cy="40" r="6" /><ellipse cx="44" cy="40" rx="6" ry="5" /><ellipse cx="62" cy="40" rx="11" ry="8" />
        <path d="M26 35 l-6-9 M28 34 l-2-11" />
        <path d="M42 44 l-6 12 M44 45 l0 13 M47 44 l7 12 M42 36 l-6-11 M44 35 l0-12 M47 36 l7-11" />
      </g>
    ),
  },
  {
    name: "Cockroaches",
    latin: "Blattodea",
    svg: (
      <g {...S}>
        <ellipse cx="50" cy="42" rx="22" ry="12" /><path d="M32 42 H70" /><ellipse cx="25" cy="42" rx="5" ry="6" />
        <path d="M21 38 C10 30 6 24 4 16 M21 46 C10 54 6 60 4 68" />
        <path d="M42 31 l-6-10 M52 30 l2-11 M62 32 l9-8 M42 53 l-6 10 M52 54 l2 11 M62 52 l9 8" />
      </g>
    ),
  },
  {
    name: "Spiders",
    latin: "Araneae",
    svg: (
      <g {...S}>
        <circle cx="50" cy="34" r="6" /><ellipse cx="50" cy="50" rx="9" ry="11" />
        <path d="M44 32 C34 24 28 22 20 26 M44 36 C32 34 24 36 18 44 M56 32 C66 24 72 22 80 26 M56 36 C68 34 76 36 82 44" />
        <path d="M43 40 C32 46 26 52 24 62 M45 44 C38 54 36 62 38 72 M57 40 C68 46 74 52 76 62 M55 44 C62 54 64 62 62 72" />
      </g>
    ),
  },
  {
    name: "Termites",
    latin: "Isoptera",
    svg: (
      <g {...S}>
        <ellipse cx="28" cy="40" rx="7" ry="6" /><rect x="35" y="35" width="10" height="10" rx="4" /><ellipse cx="62" cy="40" rx="17" ry="7" />
        <path d="M22 36 l-8-6 M22 44 l-8 6" />
        <path d="M37 45 l-4 11 M41 46 l0 12 M44 45 l5 11 M37 35 l-4-11 M41 34 l0-12 M44 35 l5-11" />
      </g>
    ),
  },
  {
    name: "Mosquitoes",
    latin: "Culicidae",
    svg: (
      <g {...S}>
        <ellipse cx="36" cy="40" rx="6" ry="5" /><path d="M41 41 L74 48" strokeWidth="5" /><path d="M30 40 L12 44" />
        <path d="M44 38 C50 22 62 16 70 18 C66 28 56 36 46 39" />
        <path d="M40 45 C34 56 28 62 20 70 M44 46 C44 58 42 66 38 74 M48 46 C56 56 60 64 64 72" />
      </g>
    ),
  },
  {
    name: "Mice & rats",
    latin: "Muridae",
    svg: (
      <g {...S}>
        <path d="M24 50 C24 34 40 28 54 30 C66 32 72 42 70 52 Z" /><circle cx="30" cy="34" r="6" /><circle cx="22" cy="44" r="1.5" fill="currentColor" />
        <path d="M70 52 C82 54 88 46 84 38 C82 34 86 30 92 32" />
        <path d="M34 52 v6 M58 52 v6 M16 46 l-8 -2 M16 48 l-8 2" />
      </g>
    ),
  },
];

