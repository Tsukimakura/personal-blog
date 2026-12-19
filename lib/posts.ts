import fs from "node:fs"; import path from "node:path"; import matter from "gray-matter"; import readingTime from "reading-time";
const contentDir = path.join(process.cwd(), "content/posts");
export type Post = { slug: string; title: string; description: string; publishedAt: string; updatedAt: string; tags: string[]; content: string; readingTime: string };
function normalizeDate(value: unknown, field: string, slug: string) { if (value instanceof Date) return value.toISOString().slice(0, 10); if (typeof value === "string" && value) return value; throw new Error(`Missing ${field} in ${slug}/index.mdx`); }
export function postDirectory(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const directory = path.join(contentDir, slug);
  return fs.existsSync(path.join(directory, "index.mdx")) ? directory : null;
}

export function getPost(slug: string): Post | null {
  const directory = postDirectory(slug);
  if (!directory) return null;
  const { data, content } = matter(fs.readFileSync(path.join(directory, "index.mdx"), "utf8"));
  if (!data.title || !data.description) throw new Error(`Invalid front matter in ${slug}/index.mdx`);
  const publishedAt = normalizeDate(data.publishedAt ?? data.date, "publishedAt", slug);
  const updatedAt = normalizeDate(data.updatedAt ?? publishedAt, "updatedAt", slug);
  return {
    slug, title: data.title, description: data.description, publishedAt, updatedAt,
    tags: Array.isArray(data.tags) ? data.tags : [], content, readingTime: readingTime(content).text,
  };
}

export function getAllPosts() {
  if (!fs.existsSync(contentDir)) return [];
  return fs.readdirSync(contentDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => getPost(entry.name))
    .filter((post): post is Post => post !== null)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export function getTags() { const counts = new Map<string, number>(); getAllPosts().flatMap(p => p.tags).forEach(t => counts.set(t, (counts.get(t) ?? 0) + 1)); return [...counts.entries()].sort((a,b) => a[0].localeCompare(b[0])); }
export function getPostsByTag(tag: string) { return getAllPosts().filter(p => p.tags.includes(tag)); }
export function formatPostDate(value: string) { if (!value.includes("T")) return value; const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(date); }
