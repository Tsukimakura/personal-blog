import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import Link from "next/link";
import { Collapsible } from "@/components/Collapsible";
import { ViewCount } from "@/components/ViewCount";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { formatPostDate, getAllPosts, getPost } from "@/lib/posts";
import { getViewCount } from "@/lib/views";

export function generateStaticParams() { return getAllPosts().map(({ slug }) => ({ slug })); }
export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const post = getPost(slug); if (!post) notFound();
  const initialViewCount = await getViewCount(post.slug).catch(() => 0);
  function assetUrl(url?: string) {
    return url?.replace(/^\.\/assets\//, `/media/posts/${slug}/`);
  }

  return <article className="article">
    <p className="muted">发布：{formatPostDate(post.publishedAt)} · 最近更新：{formatPostDate(post.updatedAt)} · {post.readingTime} · <ViewCount slug={post.slug} initialCount={initialViewCount} /></p>
    <h1>{post.title}</h1>
    <p className="lead">{post.description}</p>
    <div className="tags">{post.tags.map(t => <Link className="tag" href={`/tags/${encodeURIComponent(t)}`} key={t}>#{t}</Link>)}</div>
    <MDXRemote
      source={post.content}
      components={{
        Collapsible,
        // Preserve the original dimensions of Markdown images.
        // eslint-disable-next-line @next/next/no-img-element
        img: ({ src, alt, ...props }) => <img {...props} alt={alt ?? ""} src={typeof src === "string" ? assetUrl(src) : src} />,
        a: ({ href, ...props }) => <a {...props} href={assetUrl(href)} />,
      }}
      options={{ mdxOptions: { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeKatex] } }}
    />
  </article>;
}
