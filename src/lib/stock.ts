import type { Industry } from "./types";

// Illustrative stock photos (Unsplash License: free for commercial use, no attribution required).
// Used only when a business has no Google photos of its own, and always labeled on the page.
// Served from Unsplash's CDN; ids were checked to load.
export interface StockPhoto {
  id: string;
  alt: string;
}

const u = (id: string, alt: string): StockPhoto => ({ id, alt });

export const STOCK: Record<Industry, { hero: StockPhoto; more: StockPhoto[] }> = {
  hvac: {
    hero: u("1776860150305-108ed577d7d4", "Outdoor heat pump beside a brick home"),
    more: [
      u("1761330440311-16e160cad236", "Bright living room with a wall-mounted mini-split"),
      u("1718203862467-c33159fdc504", "Air conditioning condenser on a brick wall"),
      u("1598228723793-52759bba239c", "Brick family home with a green lawn"),
    ],
  },
  plumbing: {
    hero: u("1676210134188-4c05dd172f89", "Plumber repairing pipes under a sink"),
    more: [
      u("1542013936693-884638332954", "Kitchen faucet running water"),
      u("1749532125405-70950966b0e5", "Plumber working in a modern bathroom"),
      u("1676210134190-3f2c0d5cf58d", "Plumber tightening a fitting"),
    ],
  },
  roofing: {
    hero: u("1635424709961-f3a150459ad4", "Roofers installing shingles on a house"),
    more: [
      u("1643225523483-e2c434191bba", "Roofer carrying a bundle of shingles"),
      u("1673645652590-9d21295bf4ac", "Close-up of dark roof tiles"),
      u("1570129477492-45c003edd2be", "Gray home with a new roof"),
    ],
  },
  electrical: {
    hero: u("1621905251189-08b45d6a269e", "Electrician working on wiring"),
    more: [
      u("1758101755915-462eddc23f57", "Electrician testing a panel with a multimeter"),
      u("1473308822086-710304d7d30c", "Warm light bulbs hanging in a room"),
      u("1553873002-785d775854c9", "Clamp meter and electrician's tools"),
    ],
  },
  "pest-control": {
    hero: u("1625603736199-775425d2890a", "Blue house with a neat front lawn"),
    more: [
      u("1760527072562-6ab5bd3054dc", "Technician using a pressure sprayer"),
      u("1747659629851-a92bd71149f6", "Close-up of a pest control sprayer"),
      u("1763810885136-16d4e379e891", "Close-up of an ant"),
    ],
  },
  painting: {
    hero: u("1742900280861-32bed068938b", "Painter on a ladder painting a white wall"),
    more: [
      u("1574359411659-15573a27fd0c", "Two painters on ladders painting a house"),
      u("1652829069834-2c05031199c5", "Paint roller in a tray"),
      u("1560184897-ae75f418493e", "Freshly painted blue porch with a black door"),
    ],
  },
  decks: {
    hero: u("1574120583586-de8847ae992c", "Wood deck with built-in benches behind a green house"),
    more: [
      u("1773430272653-375174373c4f", "Crew building a wooden deck"),
      u("1760552268175-431696421106", "Deck with dark railings among trees"),
      u("1791483409236-88587aae809a", "Close-up of deck boards"),
    ],
  },
  remodeling: {
    hero: u("1507089947368-19c1da9775ae", "Bright white kitchen with an island"),
    more: [
      u("1565183928294-7063f23ce0f8", "Kitchen with white cabinets and a dark island"),
      u("1772442198624-4fc4d7281e89", "Contractor reviewing plans in a home under construction"),
      u("1682888813913-e13f18692019", "Large kitchen with a marble island"),
    ],
  },
  landscaping: {
    hero: u("1782594700873-bbeefef37e11", "Home with a striped lawn and winding driveway"),
    more: [
      u("1734079692079-aae7e24a7035", "Hands pressing fresh sod into place"),
      u("1700689807667-82630348b301", "Brick path through planted garden beds"),
      u("1778869290979-6f09567a0eee", "Backyard patio with a fire pit and chairs"),
    ],
  },
  "garage-doors": {
    hero: u("1770756051811-1612ac8bedfa", "Modern home with black glass garage doors"),
    more: [
      u("1605276374104-dee2a0ed3cd6", "Brick home with a two-car garage"),
      u("1696992812596-3c0d4d2d1299", "Gray flush garage door beside a brick wall"),
      u("1786550860403-4a58f184643e", "Single-story home with a dark garage door at dusk"),
    ],
  },
  flooring: {
    hero: u("1771371097061-3befd4b71b59", "Living room with wide-plank wood floors"),
    more: [
      u("1585128792020-803d29415281", "Herringbone wood floor in a bright room"),
      u("1773578978637-c9771e7a9913", "Dining area with light wood floors"),
      u("1562582664-8a8803c031ca", "Close-up of a wood floor in sunlight"),
    ],
  },
  handyman: {
    hero: u("1505798577917-a65157d3320a", "Handyman cutting trim with a miter saw"),
    more: [
      u("1765518440022-10242cc86895", "Tool belt with hand tools"),
      u("1615974679600-665fb9468c4f", "Measuring a board with a tape measure"),
      u("1562259929-b4e1fd3aef09", "Hand holding a power drill"),
    ],
  },
  cleaning: {
    hero: u("1758273238415-01ec03d9ef27", "Cleaner mopping a bright living room"),
    more: [
      u("1646980241033-cd7abda2ee88", "Cleaner carrying supplies up the stairs"),
      u("1757387240036-d7eb9b096c40", "Clean white kitchen"),
      u("1585421514284-efb74c2b69ba", "Gloved hand wiping a counter"),
    ],
  },
  "carpet-cleaning": {
    hero: u("1742483359033-13315b247c74", "Technician steam cleaning a carpet"),
    more: [
      u("1534889156217-d643df14f14a", "Patterned area rug in a living room"),
      u("1600166898405-da9535204843", "Rolled area rug with fringe"),
      u("1774578342476-64792463751d", "Living room with an armchair and rug"),
    ],
  },
  "junk-removal": {
    hero: u("1781425009053-2baffa997d8c", "Pickup truck loaded with bags for hauling"),
    more: [
      u("1709831917664-804b57448953", "Cluttered garage before a cleanout"),
      u("1722927621756-6030e4191867", "Old furniture waiting for pickup"),
      u("1713730060332-2e478ce2e318", "Pile of scrap wood in a bin"),
    ],
  },
  "tree-service": {
    hero: u("1754321860056-ca7254d5e7ac", "Arborist cutting a tree with a chainsaw"),
    more: [
      u("1754321902809-5c21cbc67228", "Arborist pruning branches high in a tree"),
      u("1754321889123-0485c7fea5f1", "Tree crew trimming a large tree in a front yard"),
      u("1697623317093-7a50b4aaf676", "Cut logs on a lawn"),
    ],
  },
  "pressure-washing": {
    hero: u("1718152521364-b9655b8a7926", "Worker cleaning pavement with a surface cleaner"),
    more: [
      u("1677956787377-a0f32c0974af", "Pressure washing a wet street"),
      u("1718152470408-cfeebeb6b9fc", "Surface cleaner on a sidewalk"),
      u("1718152421680-d1580e843cc9", "Washing a tiled walkway"),
    ],
  },
  fencing: {
    hero: u("1769831190663-95fe8454d8c9", "Wood privacy fence with a gate"),
    more: [
      u("1604015641586-6fa03629f976", "New wood fence under a blue sky"),
      u("1680712738375-50da02a39ce5", "White picket fence"),
      u("1537407034356-b8f5f1ac2aa8", "Wooden rail fence at dusk"),
    ],
  },
};

export function stockUrl(id: string, width = 1600): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=60`;
}
