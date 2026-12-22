export const registryUrls = [
  "https://www.trc.gov.lk/licensing/pages_e.php?id=13",
  "https://www.trc.gov.lk/licensing/pages_e.php?id=150",
];
const categories = [
  "Fixed Operators",
  "Mobile Operators",
  "Data Communication Operators",
  "Internet Service Providers",
  "Satellite Broadband Services",
];
export type Entry = {
  name: string;
  category: string;
  expiry: string;
  website?: string;
};

function clean(cell: string) {
  return cell
    .replace(/<[^>]*>|&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

// Licence amendments have no row number. Some names follow a merged category cell.
export function readRegister(html: string): Entry[] {
  const result: Entry[] = [];
  for (const [table] of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)) {
    let category = "";
    for (const [row] of table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
      const cells = Array.from(
        row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),
        (m) => clean(m[1]),
      );
      if (!/^\d+$/.test(cells[0]) || ![6, 7].includes(cells.length)) continue;
      if (cells.length === 7 && cells[1]) category = cells[1];
      const name = cells.at(-5)!;
      const date = cells.at(-1)!.match(/^(\d\d)\.(\d\d)\.(\d{4})$/);
      if (!categories.includes(category) || !date || !name || name.length > 160)
        continue;
      const cell = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)).at(
        -5,
      )?.[1];
      const website = cell?.match(
        /<a\b[^>]*?\shref=["'](https?:\/\/[^"']+)["']/i,
      )?.[1];
      result.push({
        website,
        name,
        category,
        expiry: [date[3], date[2], date[1]].join("-"),
      });
    }
  }
  return result;
}
