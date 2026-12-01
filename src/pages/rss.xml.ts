// RSS feed of published studies, newest first: /rss.xml.
// Readers can follow it in a feed reader, and a mailing service can turn it into
// an email digest later (see docs/10-whatsapp-channel-guide.md, "Roadmap").
// Withdrawn studies and samples are left out. Each item gives the headline,
// paper and source; the summary itself stays on the website.
import type { APIRoute } from 'astro';
import { studies } from '../lib/studies';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (day: string) => new Date(`${day}T12:00:00Z`).toUTCString();

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const abs = (p: string) => new URL(`${base}${p}`, site).toString();
  const items = studies.filter((s) => !s.sample).slice(0, 50);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>NET Worth</title>
<link>${abs('/')}</link>
<atom:link href="${abs('/rss.xml')}" rel="self" type="application/rss+xml" />
<description>Evidence worth knowing in neuroendocrine oncology. New studies, curated by NET clinicians.</description>
<language>en</language>
${items.length ? `<lastBuildDate>${rfc822(items[0].published_at)}</lastBuildDate>\n` : ''}${items.map((s) => {
    const url = abs(`/studies/${s.study_id}/`);
    const desc = `${s.topic ? s.title + '. ' : ''}${s.journal}, ${s.year}.`;
    return `<item>
<title>${esc(s.topic ?? s.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<pubDate>${rfc822(s.published_at)}</pubDate>
<description>${esc(desc)}</description>
</item>`;
  }).join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
