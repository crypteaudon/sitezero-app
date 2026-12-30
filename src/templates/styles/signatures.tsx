import type { CSSProperties, ReactNode } from "react";
import type { SiteModel } from "../shared/model";

/**
 * One signature section per trade: something specific to the work that a homeowner can use
 * (a finish guide, a fence style chart, a list to send). Copy is general trade knowledge,
 * never a claim about the business.
 */
export interface SignatureProps {
  m: SiteModel;
  onDark?: boolean;
}

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const mutedOn = (onDark?: boolean) => (onDark ? "text-white/70" : "text-[var(--c-muted)]");
const lineOn = (onDark?: boolean) => (onDark ? "border-white/20" : "border-[var(--c-line)]");
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Head({ title, intro, onDark }: { title: string; intro: string; onDark?: boolean }) {
  return (
    <div className="max-w-2xl" data-reveal>
      <h2 className="display text-4xl leading-[1.02] md:text-6xl">{title}</h2>
      <p className={`mt-4 text-lg leading-relaxed ${mutedOn(onDark)}`}>{intro}</p>
    </div>
  );
}

// ---------- Painting: a fan deck of finishes ----------
const FINISHES = [
  { name: "Flat", where: "Ceilings and low-traffic rooms. Hides wall flaws best.", sheen: 0 },
  { name: "Eggshell", where: "Living rooms and bedrooms. A soft glow that wipes clean.", sheen: 0.12 },
  { name: "Satin", where: "Hallways, kids' rooms and kitchens. Stands up to scrubbing.", sheen: 0.24 },
  { name: "Semi-gloss", where: "Trim, doors and bathrooms. Shrugs off moisture.", sheen: 0.38 },
  { name: "Gloss", where: "Cabinets, railings and accents. The most durable shine.", sheen: 0.55 },
];
export function PaintingSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Pick the right finish" intro="Sheen changes how a color looks and how well a wall holds up. Here's where each one usually goes, and we'll help you choose room by room." onDark={onDark} />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {FINISHES.map((f, i) => (
          <li key={f.name} className="overflow-hidden rounded-[var(--radius)] bg-[var(--c-bg)] text-[var(--c-ink)] ring-1 ring-[var(--c-line)]" data-reveal style={d(i * 110)}>
            <div
              aria-hidden="true"
              className="h-40"
              style={{
                background: `linear-gradient(135deg, rgba(255,255,255,${f.sheen}) 0%, rgba(255,255,255,0) 45%), ${i % 2 ? "var(--c-primary)" : "var(--c-accent)"}`,
                filter: `saturate(${0.75 + i * 0.08})`,
              }}
            />
            <div className="p-5">
              <p className="display text-2xl">{f.name}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--c-muted)]">{f.where}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Decks: anatomy of a deck ----------
const DECK_PARTS = [
  { name: "Decking", body: "The boards you walk on: wood or composite." },
  { name: "Railings", body: "Required on most raised decks, and a big part of the look." },
  { name: "Joists", body: "The framing under the boards that keeps them flat and solid." },
  { name: "Beams & posts", body: "Carry the load down to footings set in the ground." },
];
export function DecksSignature({ onDark }: SignatureProps) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <Head title="What goes into a deck" intro="The boards are what you see. What's underneath decides how long it lasts." onDark={onDark} />
        <dl className="mt-10 grid gap-6 sm:grid-cols-2">
          {DECK_PARTS.map((p, i) => (
            <div key={p.name} className={`border-t-2 pt-4 ${onDark ? "border-white/25" : "border-[var(--c-ink)]"}`} data-reveal style={d(i * 100)}>
              <dt className="text-xl font-bold">{p.name}</dt>
              <dd className={`mt-1.5 text-[16px] leading-relaxed ${mutedOn(onDark)}`}>{p.body}</dd>
            </div>
          ))}
        </dl>
      </div>
      <svg viewBox="0 0 420 300" className="w-full" role="img" aria-label="Diagram of a deck: boards on joists, a beam and posts, with a railing" data-reveal="fade">
        <g {...S} strokeWidth={2.5}>
          {/* posts */}
          <path d="M70 190 V285 M350 190 V285" className="draw-x" />
          {/* beam */}
          <rect x="50" y="176" width="320" height="16" rx="2" />
          {/* joists */}
          {[70, 120, 170, 220, 270, 320].map((x, i) => (
            <path key={x} d={`M${x} 176 L${x + 40} 136`} className="play-pop" style={d(200 + i * 80)} />
          ))}
        </g>
        {/* boards */}
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={60 + i * 36} y={118} width="32" height="12" rx="2" fill="var(--c-primary)" className="play-pop" style={d(700 + i * 70)} />
        ))}
        <g {...S} strokeWidth={2.5}>
          <path d="M60 118 V58 M384 118 V58 M60 58 H384" />
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d={`M${86 + i * 25} 62 V114`} strokeWidth={1.5} />
          ))}
        </g>
      </svg>
    </div>
  );
}

// ---------- Remodeling: phases of a project ----------
const PHASES = [
  { name: "Walkthrough", body: "We see the space and hear what you want from it.", w: 1 },
  { name: "Plan", body: "Layout, materials and a schedule you can see before work starts.", w: 2 },
  { name: "Demo", body: "Old finishes come out, with the rest of the house protected.", w: 1 },
  { name: "Build", body: "Framing, rough-ins, inspections, then the finishes go in.", w: 3 },
  { name: "Final walkthrough", body: "We go over the finished space together.", w: 1 },
];
export function RemodelingSignature({ onDark }: SignatureProps) {
  const total = PHASES.reduce((a, p) => a + p.w, 0);
  return (
    <div>
      <Head title="How a remodel comes together" intro="Every project is different, but most move through the same phases. Here's roughly how the time splits." onDark={onDark} />
      <div className="mt-12 flex h-3 w-full overflow-hidden rounded-full" aria-hidden="true" data-reveal="fade">
        {PHASES.map((p, i) => (
          <span key={p.name} className="draw-x h-full" style={{ width: `${(p.w / total) * 100}%`, background: i % 2 ? "var(--c-accent)" : "var(--c-primary)", ...d(i * 150) }} />
        ))}
      </div>
      <ol className="mt-8 grid gap-8 md:grid-cols-5">
        {PHASES.map((p, i) => (
          <li key={p.name} data-reveal style={d(i * 110)}>
            <span className="display text-4xl text-[var(--c-accent-ink)]">{i + 1}</span>
            <p className="mt-2 text-xl font-bold">{p.name}</p>
            <p className={`mt-1.5 text-[16px] leading-relaxed ${mutedOn(onDark)}`}>{p.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- Landscaping: through the seasons ----------
const SEASONS = [
  { name: "Spring", items: ["Cleanup and edging", "Fresh mulch", "Planting", "Sprinkler start-up"], tint: "#9BCB6A" },
  { name: "Summer", items: ["Regular mowing", "Watering checks", "Trimming shrubs", "Weed control"], tint: "#F2C94C" },
  { name: "Fall", items: ["Leaf cleanup", "Aeration and seeding", "Bulb planting", "Winterizing irrigation"], tint: "#E0874A" },
  { name: "Winter", items: ["Planning next year", "Hardscape projects", "Pruning dormant trees", "Storm cleanup"], tint: "#8FB3D9" },
];
export function LandscapingSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="A yard through the seasons" intro="What a yard usually needs, season by season. Tell us which parts you'd like handled." onDark={onDark} />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SEASONS.map((s, i) => (
          <li key={s.name} className={`rounded-[var(--radius)] border p-6 ${lineOn(onDark)}`} data-reveal style={d(i * 110)}>
            <span aria-hidden="true" className="block h-2 w-14 rounded-full" style={{ background: s.tint }} />
            <p className="display mt-5 text-3xl">{s.name}</p>
            <ul className={`mt-4 space-y-2 text-[16px] ${mutedOn(onDark)}`}>
              {s.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Garage doors: door styles ----------
function Door({ kind }: { kind: number }) {
  const panels: ReactNode[] = [];
  if (kind === 0) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) panels.push(<rect key={`${r}${c}`} x={14 + c * 44} y={14 + r * 30} width="36" height="22" rx="2" />);
  if (kind === 1) {
    panels.push(<path key="x" d="M14 70 L94 130 M94 70 L14 130 M106 70 L186 130 M186 70 L106 130" />);
    for (let c = 0; c < 6; c++) panels.push(<rect key={c} x={16 + c * 29} y={16} width="24" height="38" rx="2" />);
    panels.push(<path key="mid" d="M100 14 V136" />);
  }
  if (kind === 2) for (let r = 0; r < 5; r++) panels.push(<path key={r} d={`M10 ${36 + r * 24} H190`} />);
  if (kind === 3) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) panels.push(<rect key={`${r}${c}`} x={14 + c * 44} y={14 + r * 30} width="36" height="22" fill="var(--c-primary)" fillOpacity={0.25} />);
  return (
    <svg viewBox="0 0 200 140" className="w-full" aria-hidden="true">
      <rect x="4" y="4" width="192" height="132" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
      <g {...S} strokeWidth={1.8}>{panels}</g>
    </svg>
  );
}
const DOORS = [
  { name: "Raised panel", body: "The classic look on most homes." },
  { name: "Carriage house", body: "Looks like swing-out barn doors, opens like a garage door." },
  { name: "Flush", body: "Smooth and modern, easy to paint." },
  { name: "Full view", body: "Glass panels in an aluminum frame for lots of light." },
];
export function GarageDoorsSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Thinking about a new door?" intro="The garage door can be a big share of the front of the house. These are the most common styles." onDark={onDark} />
      <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {DOORS.map((x, i) => (
          <li key={x.name} data-reveal style={d(i * 110)}>
            <div className={onDark ? "text-white" : "text-[var(--c-ink)]"}>
              <Door kind={i} />
            </div>
            <p className="mt-4 text-xl font-bold">{x.name}</p>
            <p className={`mt-1 text-[16px] ${mutedOn(onDark)}`}>{x.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Flooring: material swatches ----------
const MATERIALS = [
  { name: "Hardwood", body: "Warm, long-lasting and can be refinished.", bg: "repeating-linear-gradient(90deg, #A0693F 0 46px, #8C5A33 46px 48px, #B47A4C 48px 96px, #8C5A33 96px 98px)" },
  { name: "Luxury vinyl", body: "Water-resistant and easy on the feet.", bg: "repeating-linear-gradient(90deg, #C9B79C 0 60px, #B6A285 60px 61px, #D4C4AB 61px 120px, #B6A285 120px 121px)" },
  { name: "Tile", body: "Built for kitchens, baths and entries.", bg: "repeating-linear-gradient(0deg, #CFCBC4 0 2px, transparent 2px 48px), repeating-linear-gradient(90deg, #CFCBC4 0 2px, #ECE9E4 2px 48px)" },
  { name: "Carpet", body: "Soft and quiet for bedrooms and dens.", bg: "radial-gradient(circle at 1px 1px, rgba(0,0,0,.12) 1px, transparent 1.5px) 0 0/5px 5px, #8E8A9C" },
  { name: "Laminate", body: "The look of wood at a lower price.", bg: "repeating-linear-gradient(90deg, #D7B98E 0 70px, #C4A276 70px 71px, #CDAE82 71px 140px, #C4A276 140px 141px)" },
];
export function FlooringSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Compare materials" intro="Each floor has its strengths. We'll help you match one to the room, the traffic and the budget." onDark={onDark} />
      <ul className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {MATERIALS.map((x, i) => (
          <li key={x.name} data-reveal="scale" style={d(i * 100)}>
            <div aria-hidden="true" className="aspect-square rounded-[var(--radius)] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]" style={{ background: x.bg }} />
            <p className="mt-4 text-xl font-bold">{x.name}</p>
            <p className={`mt-1 text-[15px] leading-relaxed ${mutedOn(onDark)}`}>{x.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Handyman: the honey-do list ----------
const LIST = ["Patch that hole in the drywall", "Mount the TV and hide the cords", "Fix the door that won't latch", "Hang shelves in the garage", "Swap the old light fixture", "Assemble the new bookcase", "Re-caulk the tub"];
export function HandymanSignature({ onDark }: SignatureProps) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
      <div>
        <Head title="Send us the whole list" intro="Small jobs add up. Put them together and we can often take care of several in one visit." onDark={onDark} />
        <a href="#request" className="btn-primary mt-8 inline-flex px-6 py-4 text-lg">Send your list</a>
      </div>
      <div className="rotate-[-1.5deg] rounded-[6px] bg-[#FFFDF5] p-8 text-[#24211B] shadow-[0_24px_50px_-20px_rgba(0,0,0,.35)]" data-reveal="scale" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 39px, #CFE0EE 39px 40px)", backgroundPositionY: "52px" }}>
        <p className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>To do</p>
        <ul className="mt-4 space-y-[13px] text-[18px] leading-[27px]">
          {LIST.map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-[4px] border-2 border-[#24211B]">
                {i < 4 && (
                  <svg viewBox="0 0 12 12" className="play-pop h-3 w-3" style={d(500 + i * 260)}>
                    <path d="M2 6.5 5 9.5 10 2.5" fill="none" stroke="var(--c-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className={i < 4 ? "line-through decoration-[var(--c-primary)] decoration-2 opacity-60" : ""}>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------- House cleaning: room by room ----------
const ROOMS = [
  { name: "Kitchen", items: ["Counters and backsplash", "Stovetop and appliance fronts", "Sink and faucet", "Floors"] },
  { name: "Bathrooms", items: ["Tub, shower and tile", "Toilet, inside and out", "Mirrors and fixtures", "Floors"] },
  { name: "Bedrooms", items: ["Dusting surfaces", "Making beds", "Vacuuming", "Emptying trash"] },
  { name: "Living areas", items: ["Dusting and wiping", "Couch and cushions", "Glass and mirrors", "Vacuuming and mopping"] },
];
export function CleaningSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Room by room" intro="Common requests for each room. Tell us what matters most and we'll set up the visit around it." onDark={onDark} />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ROOMS.map((r, i) => (
          <li key={r.name} className="rounded-[var(--radius)] bg-[var(--c-surface)] p-6 text-[var(--c-ink)]" data-reveal style={d(i * 110)}>
            <p className="display text-2xl">{r.name}</p>
            <ul className="mt-4 space-y-2.5 text-[16px]">
              {r.items.map((it, j) => (
                <li key={it} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="play-pop mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--c-primary)]" style={d(300 + i * 110 + j * 90)} />
                  {it}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Carpet cleaning: first aid for spills ----------
const SPILLS = [
  { name: "Coffee & tea", tip: "Blot with a dry white towel, then dab with cool water. Don't rub." },
  { name: "Red wine", tip: "Blot right away and keep blotting from the outside in." },
  { name: "Pet accidents", tip: "Soak up what you can, then call. Odor often goes deeper than the stain." },
  { name: "Mud", tip: "Let it dry completely, then vacuum before treating what's left." },
  { name: "Grease", tip: "Blot gently. Heat and scrubbing can set it into the fibers." },
];
export function CarpetSignature({ onDark }: SignatureProps) {
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <Head title="Spilled something?" intro="What you do in the first few minutes matters. A few general tips until we can get there." onDark={onDark} />
        <p className={`mt-6 text-lg font-semibold ${onDark ? "text-white" : ""}`}>The rule for almost everything: blot, don&apos;t rub.</p>
      </div>
      <ul className={`border-t ${lineOn(onDark)}`}>
        {SPILLS.map((s, i) => (
          <li key={s.name} className={`grid gap-2 border-b py-5 sm:grid-cols-[180px_1fr] ${lineOn(onDark)}`} data-reveal="fade" style={d(i * 90)}>
            <p className="flex items-center gap-3 text-lg font-bold">
              <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: ["#6F4E37", "#7B1E2B", "#C9A227", "#7A6A52", "#B8A07A"][i] }} />
              {s.name}
            </p>
            <p className={`text-[17px] leading-relaxed ${mutedOn(onDark)}`}>{s.tip}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Junk removal: what can go ----------
const ITEMS = ["Couches", "Mattresses", "Fridges", "Washers & dryers", "Desks", "TVs", "Yard debris", "Old carpet", "Boxes", "Grills", "Treadmills", "Drywall scraps"];
export function JunkSignature({ onDark }: SignatureProps) {
  return (
    <div className="grid items-end gap-12 lg:grid-cols-[1fr_1.2fr]">
      <Head title="If it's in the way, ask us" intro="A few of the things people ask us to take. Not sure about something? Describe it or send a photo and we'll tell you." onDark={onDark} />
      <div>
        <ul className="flex flex-wrap-reverse content-end gap-2.5" aria-label="Items we're commonly asked to haul">
          {ITEMS.map((t, i) => (
            <li key={t} className="play-pop rounded-[calc(var(--radius)*.5)] bg-[var(--c-primary)] px-4 py-2.5 text-[16px] font-bold text-[var(--c-on-primary)]" style={{ ...d(i * 90), transform: `rotate(${((i * 37) % 7) - 3}deg)` }}>
              {t}
            </li>
          ))}
        </ul>
        <svg viewBox="0 0 400 70" className={`mt-2 w-full ${onDark ? "text-white" : "text-[var(--c-ink)]"}`} aria-hidden="true">
          <g {...S} strokeWidth={3}>
            <path d="M4 10 H300 V46 H4 Z" />
            <path d="M300 18 H350 L384 36 V46 H300" />
            <circle cx="70" cy="54" r="12" fill="var(--c-bg)" />
            <circle cx="330" cy="54" r="12" fill="var(--c-bg)" />
          </g>
        </svg>
      </div>
    </div>
  );
}

// ---------- Tree service: what tree work covers ----------
const TREE_WORK = [
  { name: "Crown thinning", body: "Removing select branches to let light and wind through.", x: 210, y: 70 },
  { name: "Deadwood removal", body: "Taking out dead limbs before they fall.", x: 120, y: 110 },
  { name: "Clearance pruning", body: "Keeping branches off the roof, drive and lines.", x: 300, y: 125 },
  { name: "Stump grinding", body: "Grinding the stump below ground after a removal.", x: 210, y: 288 },
];
export function TreeSignature({ onDark }: SignatureProps) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
      <svg viewBox="0 0 420 310" className={`w-full ${onDark ? "text-white" : "text-[var(--c-ink)]"}`} role="img" aria-label="Tree diagram marking crown thinning, deadwood removal, clearance pruning and stump grinding" data-reveal="fade">
        <ellipse cx="210" cy="115" rx="165" ry="100" fill="var(--c-primary)" opacity=".18" />
        <g {...S} strokeWidth={3}>
          <path d="M200 290 C200 230 196 200 190 170 M220 290 C220 230 224 200 232 168" />
          <path d="M192 180 C160 150 130 130 110 110 M230 170 C260 150 290 135 320 125 M212 200 V80 M200 140 C180 110 175 90 170 70 M222 140 C240 110 250 95 262 76" />
          <path d="M120 290 H300" />
        </g>
        {TREE_WORK.map((t, i) => (
          <g key={t.name} className="play-pop" style={d(300 + i * 200)}>
            <circle cx={t.x} cy={t.y} r="15" fill="var(--c-accent)" />
            <text x={t.x} y={t.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{i + 1}</text>
          </g>
        ))}
      </svg>
      <div>
        <Head title="Tree work, explained" intro="The most common things a tree crew does, and why." onDark={onDark} />
        <ol className="mt-8 space-y-5">
          {TREE_WORK.map((t, i) => (
            <li key={t.name} className="flex gap-4" data-reveal style={d(i * 100)}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--c-accent)] font-bold text-[var(--c-on-accent)]">{i + 1}</span>
              <span>
                <span className="block text-xl font-bold">{t.name}</span>
                <span className={`mt-0.5 block text-[16px] ${mutedOn(onDark)}`}>{t.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ---------- Pressure washing: surfaces ----------
const SURFACES = [
  { name: "Driveways", dirty: "#6F6A61", clean: "#D9D6CF" },
  { name: "Siding", dirty: "#7F8A79", clean: "#EEF1F3" },
  { name: "Decks", dirty: "#5E4A3A", clean: "#B98B63" },
  { name: "Patios", dirty: "#6E625A", clean: "#CDB9A6" },
];
export function PressureSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Surfaces we wash" intro="Every surface takes a different pressure and approach. Illustrations below show the idea, not a real job." onDark={onDark} />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SURFACES.map((s, i) => (
          <li key={s.name} data-reveal style={d(i * 110)}>
            <div aria-hidden="true" className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius)]" style={{ background: s.dirty, backgroundImage: "radial-gradient(circle at 20% 30%, rgba(0,0,0,.25) 0 8%, transparent 9%), radial-gradient(circle at 70% 70%, rgba(0,0,0,.2) 0 12%, transparent 13%)" }}>
              <div className="draw-x absolute inset-y-0 left-0 w-[58%]" style={{ background: s.clean, ...d(500 + i * 200) }} />
              <span className="absolute inset-y-0 left-[58%] w-[3px] bg-white/80" />
              <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-semibold text-white">After</span>
              <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-semibold text-white">Before</span>
            </div>
            <p className="mt-4 text-xl font-bold">{s.name}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Fencing: fence styles ----------
function FenceProfile({ kind }: { kind: number }) {
  const parts: ReactNode[] = [];
  if (kind === 0) for (let i = 0; i < 11; i++) parts.push(<rect key={i} x={6 + i * 17} y="16" width="16" height="84" />);
  if (kind === 1) for (let i = 0; i < 10; i++) parts.push(<path key={i} d={`M${12 + i * 19} 100 V40 L${18 + i * 19} 30 L${24 + i * 19} 40 V100 Z`} />);
  if (kind === 2) for (let i = 0; i < 7; i++) parts.push(<rect key={i} x="6" y={18 + i * 12} width="188" height="9" />);
  if (kind === 3) parts.push(<path key="r" d="M10 40 L190 34 M10 72 L190 66 M24 24 V104 M100 22 V104 M176 20 V104" />);
  if (kind === 4) {
    parts.push(<path key="f" d="M6 24 H194 V100 H6 Z" />);
    for (let i = 0; i < 16; i++) parts.push(<path key={i} d={`M${6 + i * 12} 24 L${18 + i * 12} 100 M${18 + i * 12} 24 L${6 + i * 12} 100`} strokeWidth={0.8} />);
  }
  if (kind === 5) {
    parts.push(<path key="r" d="M6 34 H194 M6 92 H194" />);
    for (let i = 0; i < 14; i++) parts.push(<path key={i} d={`M${12 + i * 13.5} 24 V100`} />);
  }
  return (
    <svg viewBox="0 0 200 110" className="w-full" aria-hidden="true">
      <g {...S} strokeWidth={2}>{parts}</g>
      <path d="M0 106 H200" stroke="currentColor" strokeWidth="2" opacity=".4" />
    </svg>
  );
}
const FENCES = [
  { name: "Privacy", body: "Solid boards for a backyard of your own." },
  { name: "Picket", body: "Classic and friendly for front yards." },
  { name: "Horizontal", body: "Clean lines for modern homes." },
  { name: "Split rail", body: "Open and rustic for larger lots." },
  { name: "Chain link", body: "Practical for pets and property lines." },
  { name: "Ornamental", body: "Aluminum or steel, often around pools." },
];
export function FencingSignature({ onDark }: SignatureProps) {
  return (
    <div>
      <Head title="Find your fence style" intro="Privacy, pets, upkeep and looks all point to a different fence. Here are the common ones." onDark={onDark} />
      <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
        {FENCES.map((f, i) => (
          <li key={f.name} data-reveal style={d(i * 90)}>
            <div className={onDark ? "text-white" : "text-[var(--c-primary-ink)]"}>
              <FenceProfile kind={i} />
            </div>
            <p className="mt-3 text-xl font-bold">{f.name}</p>
            <p className={`mt-1 text-[16px] ${mutedOn(onDark)}`}>{f.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
