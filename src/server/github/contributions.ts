export type GitHubContributionDay = {
  date: string;
  count: number;
};

function attribute(tag: string, name: string) {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
}

function plainText(value: string) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseGitHubContributionsHtml(html: string): GitHubContributionDay[] {
  const counts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    const text = plainText(match[2]);
    const count = /^No\s+contributions?\b/i.test(text)
      ? 0
      : /^([\d,]+)\s+contributions?\b/i.exec(text)?.[1];
    if (match[1] && count !== undefined) {
      counts.set(match[1], typeof count === "number" ? count : Number(count.replaceAll(",", "")));
    }
  }

  const days = new Map<string, number>();
  for (const match of html.matchAll(/<td\b[^>]*>/g)) {
    const tag = match[0];
    const date = attribute(tag, "data-date");
    const cellId = attribute(tag, "id");
    if (!date || !cellId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    days.set(date, counts.get(cellId) ?? 0);
  }

  return [...days.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, count]) => ({ date, count }));
}
