export function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://trygabby.ai';

  const robots = `User-agent: *
Allow: /

# Optimize crawl budget
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

# LLM Crawlers
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: PerplexityBot
Allow: /

# Sitemap
Sitemap: ${siteUrl}/sitemap.xml`;

  return new Response(robots, {
    headers: {
      'Content-Type': 'text/plain',
    },
  });
}
