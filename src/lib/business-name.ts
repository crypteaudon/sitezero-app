/**
 * Google listing titles often carry keywords after the real name:
 * "Bazer Painting | Professional House Painters in Roswell | Home Painting Company".
 * Keep the business name and drop the rest.
 */
export function cleanBusinessName(raw: string): string {
  let name = raw.replace(/\s+/g, " ").trim();
  // Pipes, bullets and long dashes always separate keywords from the name.
  name = name.split(/\s*[|•·]\s*|\s+[–—]\s+/)[0].trim();
  // A plain " - " only when the part after it reads like a keyword phrase (3+ words or a place).
  const dash = name.split(/\s+-\s+/);
  if (dash.length > 1) {
    const tail = dash.slice(1).join(" - ");
    if (tail.split(" ").length >= 3 || /,|\b(in|near|of)\b/i.test(tail)) name = dash[0].trim();
  }
  // "Name: keywords" → "Name"
  const colon = name.match(/^(.{3,}?):\s+\S.*$/);
  if (colon) name = colon[1].trim();
  return name.length >= 2 ? name : raw.trim();
}
