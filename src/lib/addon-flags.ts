/**
 * Launch switches for add-ons (safe to import anywhere, including site templates).
 * LOGO_FREE: logo design is free, no checkout. BRAND_KIT_ON: brand kit can be bought.
 * DESIGNER_ON: owners can hand their logo to a human designer after two rounds.
 * COMING_SOON: shown on the Add-ons page but not sold or switched on yet.
 */
export const LOGO_FREE = true;
export const BRAND_KIT_ON = false;
export const DESIGNER_ON = false;
export const COMING_SOON: readonly string[] = ["brand_kit", "estimate"];
export const comingSoon = (id: string) => COMING_SOON.includes(id);
