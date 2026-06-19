import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

// ─── Helpers ────────────────────────────────────────────────────────────────

function detectQuestionType(q: string): string {
  const lower = q.toLowerCase().trim();
  if (/^[\d\s+\-*/().^%]+$/.test(q) && /[+\-*/]/.test(q)) return "math";
  if (/^(what is|what are|define|definition|meaning of|who is|who are|what does)/i.test(lower)) return "definition";
  if (/^(how to|how do|how can|how does|steps to|guide to|tutorial|procedure)/i.test(lower)) return "howto";
  if (/ vs\.? | versus | compare |difference between/i.test(lower)) return "comparison";
  if (/(latest|news|recent|today|current events|update|breaking)/i.test(lower)) return "news";
  if (/(when did|timeline|history of|historical|founded|invented|created|year|date)/i.test(lower)) return "historical";
  if (/^why /i.test(lower)) return "explanatory";
  if (/(list of|examples of|types of|kinds of)/i.test(lower)) return "list";
  return "general";
}

function scoreDomain(url: string): { score: number; type: string } {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.endsWith(".gov") || /\.gov\.[a-z]{2}$/.test(host)) return { score: 10, type: "Government" };
    if (host.endsWith(".edu") || /\.ac\.[a-z]{2}$/.test(host)) return { score: 10, type: "Academic" };
    if (host.includes("wikipedia.org")) return { score: 9, type: "Reference" };
    if (host.startsWith("docs.") || host.startsWith("developer.") || host.includes("github.com")) return { score: 9, type: "Official Docs" };
    if (host.includes("nature.com") || host.includes("arxiv.org") || host.includes("pubmed.ncbi")) return { score: 9, type: "Academic" };
    const major = ["reuters.com", "bbc.com", "apnews.com", "bloomberg.com", "nytimes.com", "theguardian.com", "scientificamerican.com", "britannica.com"];
    if (major.some((p) => host.includes(p))) return { score: 8, type: "Major Publication" };
    const low = ["reddit.com", "quora.com", "pinterest.com"];
    if (low.some((p) => host.includes(p))) return { score: 3, type: "Community" };
    return { score: 6, type: "General Web" };
  } catch {
    return { score: 3, type: "Unknown" };
  }
}

function extractText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "")
    .replace(/<header[\s\S]*?<\/header>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "")
    .replace(/<aside[\s\S]*?<\/aside>/gi, "")
    .replace(/<form[\s\S]*?<\/form>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim()
    .slice(0, 8000);
}

function parseDDGHtml(html: string): Array<{ title: string; url: string; snippet: string }> {
  const results: Array<{ title: string; url: string; snippet: string }> = [];
  const linkPattern = /href="\/\/duckduckgo\.com\/l\/\?uddg=([^&"]+)[^"]*"[^>]*>([^<]{5,120})<\/a>/gi;
  const snipPattern = /class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/gi;
  const links: Array<{ title: string; url: string }> = [];
  let m;
  while ((m = linkPattern.exec(html)) !== null && links.length < 12) {
    try {
      const url = decodeURIComponent(m[1]);
      if (url.startsWith("http")) links.push({ title: m[2].trim(), url });
    } catch { /* skip */ }
  }
  const snippets: string[] = [];
  while ((m = snipPattern.exec(html)) !== null && snippets.length < 12) {
    snippets.push(m[1].replace(/<[^>]+>/g, "").trim());
  }
  links.forEach((l, i) => results.push({ ...l, snippet: snippets[i] || "" }));
  return results;
}

function extractKeySentences(text: string, query: string, maxSentences: number): string[] {
  const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 60 && s.length < 400);

  const scored = sentences.map((s) => {
    const lower = s.toLowerCase();
    let score = 0;
    for (const w of queryWords) if (lower.includes(w)) score += 2;
    if (/\d/.test(s)) score += 1;
    if (s.length > 100 && s.length < 300) score += 1;
    return { s, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const seen = new Set<string>();
  const result: string[] = [];
  for (const { s } of scored) {
    const key = s.slice(0, 40).toLowerCase();
    if (!seen.has(key) && result.length < maxSentences) {
      seen.add(key);
      result.push(s);
    }
  }
  return result;
}

function buildAnswer(
  query: string,
  questionType: string,
  sources: Array<{ url: string; text: string; title: string }>,
  wikiText: string,
  ddgAbstract: string,
  isDeep: boolean
): string {
  const allText = [ddgAbstract, wikiText, ...sources.map((s) => s.text)].filter(Boolean).join(" ");

  const keySentences = extractKeySentences(allText, query, isDeep ? 18 : 8);

  if (!keySentences.length && ddgAbstract) return ddgAbstract;
  if (!keySentences.length && wikiText) return wikiText.slice(0, 600);
  if (!keySentences.length) return "";

  if (!isDeep) {
    return keySentences.slice(0, 5).join(" ");
  }

  // Deep: build structured sections
  const sections: string[] = [];

  const overview = wikiText
    ? wikiText.split(/\n/).slice(0, 3).join(" ").slice(0, 600)
    : keySentences.slice(0, 3).join(" ");
  if (overview) sections.push("## Overview\n" + overview);

  const remaining = keySentences.slice(wikiText ? 0 : 3);
  if (remaining.length >= 3) {
    const factPairs = remaining.slice(0, 6);
    const factList = factPairs.map((s) => `- ${s}`).join("\n");
    sections.push("## Key Findings\n" + factList);
  }

  if (questionType === "howto") {
    const howtoSentences = keySentences.filter((s) =>
      /step|first|then|next|finally|you should|you can|you need|make sure|ensure/i.test(s)
    ).slice(0, 5);
    if (howtoSentences.length > 0) {
      sections.push("## Steps\n" + howtoSentences.map((s, i) => `${i + 1}. ${s}`).join("\n"));
    }
  }

  if (questionType === "historical") {
    const historySentences = keySentences.filter((s) => /\b(19|20)\d\d\b/.test(s)).slice(0, 5);
    if (historySentences.length > 0) {
      sections.push("## Historical Context\n" + historySentences.join(" "));
    }
  }

  const analyseSentences = remaining.slice(6, 12);
  if (analyseSentences.length >= 2) {
    sections.push("## Detailed Analysis\n" + analyseSentences.join(" "));
  }

  const sourceCites = sources
    .slice(0, 4)
    .map((s) => `- **${s.title || new URL(s.url).hostname}**: ${s.text.slice(0, 150)}...`)
    .join("\n");
  if (sourceCites) sections.push("## Source Insights\n" + sourceCites);

  return sections.join("\n\n");
}

function extractTimeline(text: string): Array<{ date: string; event: string }> {
  const events: Array<{ date: string; event: string }> = [];
  const seen = new Set<string>();
  const sentences = text.split(/[.!?]\s+/);
  for (const s of sentences) {
    const yearMatch = s.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
    if (yearMatch && s.trim().length > 20) {
      const key = yearMatch[1] + s.slice(0, 20);
      if (!seen.has(key)) {
        seen.add(key);
        events.push({ date: yearMatch[1], event: s.trim().slice(0, 160) });
      }
    }
  }
  return events.sort((a, b) => parseInt(a.date) - parseInt(b.date)).slice(0, 8);
}

function generateFollowUps(q: string, type: string, relatedTopics: any[]): string[] {
  const words = q.split(" ").filter((w) => w.length > 4);
  const base = words.slice(0, 3).join(" ") || q;
  const ddgFollowUps = relatedTopics.slice(0, 2).map((t: any) => t.Text?.split(" - ")[0] || "").filter(Boolean);
  const typeFollowUps: Record<string, string[]> = {
    definition: [`Examples of ${base}?`, `History of ${base}?`, `How does ${base} work?`],
    howto: [`Prerequisites for ${base}?`, `Common mistakes in ${base}?`, `Best tools for ${base}?`],
    comparison: [`Which is better for beginners: ${q.replace(/ vs.* /i, " or ")}?`, `Cost comparison?`],
    news: [`Background on ${base}?`, `Impact of ${base}?`, `What happens next?`],
    historical: [`Significance of ${base}?`, `Key figures involved?`, `Long-term impact?`],
    general: [`How does ${base} work?`, `Why is ${base} important?`, `Latest research on ${base}?`],
  };
  const suggested = (typeFollowUps[type] || typeFollowUps.general).slice(0, 2);
  return [...new Set([...ddgFollowUps, ...suggested])].slice(0, 5);
}

// ─── Fetchers ────────────────────────────────────────────────────────────────

async function fetchDDGInstant(query: string): Promise<any> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TruthEngine/2.0 (research tool)" },
    signal: AbortSignal.timeout(8000),
  });
  return res.json();
}

async function fetchDDGHtml(query: string): Promise<Array<{ title: string; url: string; snippet: string }>> {
  const body = new URLSearchParams({ q: query, kl: "us-en" });
  const res = await fetch("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
    },
    body: body.toString(),
    signal: AbortSignal.timeout(12000),
  });
  return parseDDGHtml(await res.text());
}

async function fetchWikipediaSummary(query: string): Promise<any> {
  const searchRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=3&srprop=snippet`,
    { headers: { "User-Agent": "TruthEngine/2.0" }, signal: AbortSignal.timeout(7000) }
  );
  const searchData = await searchRes.json();
  const top = searchData?.query?.search?.[0];
  if (!top) return null;

  const summaryRes = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(top.title)}`,
    { headers: { "User-Agent": "TruthEngine/2.0" }, signal: AbortSignal.timeout(7000) }
  );
  const data = await summaryRes.json();
  return {
    title: data.title,
    extract: data.extract || "",
    url: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(top.title)}`,
  };
}

async function fetchWikipediaFull(title: string): Promise<string> {
  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=extracts&explaintext=1&format=json`,
    { headers: { "User-Agent": "TruthEngine/2.0" }, signal: AbortSignal.timeout(10000) }
  );
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0] as any;
  return page?.extract?.slice(0, 10000) || "";
}

async function scrapeUrl(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("html")) throw new Error("Not HTML");
  return extractText(await res.text());
}

// Controlled concurrency scraper: batches to avoid hammering servers
async function scrapeInBatches(
  items: Array<{ url: string; title: string }>,
  batchSize: number,
  delayMs: number
): Promise<Array<{ url: string; title: string; text: string }>> {
  const results: Array<{ url: string; title: string; text: string }> = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const settled = await Promise.allSettled(batch.map((item) => scrapeUrl(item.url)));
    settled.forEach((r, idx) => {
      if (r.status === "fulfilled" && r.value.length > 150) {
        results.push({ url: batch[idx].url, title: batch[idx].title, text: r.value });
      }
    });
    if (i + batchSize < items.length) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return results;
}

// ─── Quick Search ─────────────────────────────────────────────────────────────

router.get("/quick", async (req: Request, res: Response): Promise<void> => {
  const { q } = req.query as Record<string, string>;

  if (!q || q.trim().length < 2) {
    res.status(400).json({ error: "Query too short" });
    return;
  }

  const questionType = detectQuestionType(q);

  try {
    // Phase 1: DDG Instant + Wikipedia + HTML results in parallel
    const [ddgResult, wikiResult, webResult] = await Promise.allSettled([
      fetchDDGInstant(q),
      fetchWikipediaSummary(q),
      fetchDDGHtml(q),
    ]);

    const ddgData = ddgResult.status === "fulfilled" ? ddgResult.value : null;
    const wikiData = wikiResult.status === "fulfilled" ? wikiResult.value : null;
    let webResults: Array<{ title: string; url: string; snippet: string }> =
      webResult.status === "fulfilled" ? webResult.value : [];

    // Phase 2: Scrape top 3 results for real content
    const toScrape = webResults
      .filter((r) => scoreDomain(r.url).score >= 6)
      .slice(0, 3)
      .map((r) => ({ url: r.url, title: r.title }));

    const scraped = await scrapeInBatches(toScrape, 3, 800);

    // Phase 3: Build answer
    const wikiText = wikiData?.extract || "";
    const ddgAbstract = ddgData?.AbstractText || ddgData?.Answer || "";

    const answer = buildAnswer(q, questionType, scraped, wikiText, ddgAbstract, false);

    const featuredAnswer = answer || ddgAbstract || wikiText.slice(0, 500) || "";
    const featuredSource =
      answer && scraped.length > 0
        ? "Web Research"
        : wikiData
          ? "Wikipedia"
          : ddgData?.AbstractSource || "DuckDuckGo";
    const featuredUrl =
      scraped[0]?.url || wikiData?.url || ddgData?.AbstractURL || "";

    // Build sources
    const seenUrls = new Set<string>();
    const sources: any[] = [];

    if (wikiData) {
      seenUrls.add(wikiData.url);
      sources.push({ index: 1, title: `${wikiData.title} — Wikipedia`, url: wikiData.url, snippet: wikiText.slice(0, 280), score: 9, type: "Reference" });
    }

    for (const r of webResults.slice(0, 8)) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        const cred = scoreDomain(r.url);
        const scrapeEntry = scraped.find((s) => s.url === r.url);
        sources.push({
          index: sources.length + 1,
          title: r.title,
          url: r.url,
          snippet: scrapeEntry ? scrapeEntry.text.slice(0, 300) : r.snippet,
          score: cred.score,
          type: cred.type,
        });
      }
    }

    const avgScore = sources.reduce((s, r) => s + r.score, 0) / (sources.length || 1);
    const confidenceScore = Math.min(94, Math.round(avgScore * 9.4 + (scraped.length * 3)));

    res.json({
      id: "res_" + Date.now(),
      query: q,
      questionType,
      featuredAnswer,
      featuredSource,
      featuredUrl,
      detailedAnswer: featuredAnswer,
      sources: sources.slice(0, 9),
      timeline: extractTimeline(featuredAnswer + " " + wikiText),
      tables: [],
      followUpQuestions: generateFollowUps(q, questionType, ddgData?.RelatedTopics || []),
      confidenceScore,
      routedEngine: `Web Research (${scraped.length} pages scraped)`,
      contradictions: "",
    });
  } catch (err: any) {
    req.log.error({ err }, "Quick search failed");
    res.status(500).json({ error: "Search failed", message: err.message });
  }
});

// ─── Deep Search ─────────────────────────────────────────────────────────────

router.get("/deep", async (req: Request, res: Response): Promise<void> => {
  const { q } = req.query as Record<string, string>;

  if (!q || q.trim().length < 2) {
    res.status(400).json({ error: "Query too short" });
    return;
  }

  const questionType = detectQuestionType(q);
  const words = q.split(" ").filter((w) => w.length > 3);

  // Generate diverse search queries for broader coverage
  const searchQueries = [
    q,
    `${q} explained in detail`,
    `${q} research analysis`,
    `${q} facts history`,
    words.slice(0, 4).join(" ") + " overview",
  ].slice(0, 5);

  try {
    // Phase 1: Run all search queries + Wikipedia in parallel
    const [ddgResult, wikiResult, ...htmlResults] = await Promise.allSettled([
      fetchDDGInstant(q),
      fetchWikipediaSummary(q),
      ...searchQueries.map((sq) => fetchDDGHtml(sq)),
    ]);

    const ddgData = ddgResult.status === "fulfilled" ? ddgResult.value : null;
    const wikiData = wikiResult.status === "fulfilled" ? wikiResult.value : null;

    // Aggregate and score all web results
    let allWebResults: Array<{ title: string; url: string; snippet: string; score: number; type: string }> = [];
    for (const r of htmlResults) {
      if (r.status === "fulfilled") {
        for (const item of r.value) {
          const cred = scoreDomain(item.url);
          allWebResults.push({ ...item, ...cred });
        }
      }
    }

    // Deduplicate and rank
    const seenUrls = new Set<string>();
    const rankedResults = allWebResults
      .filter((r) => {
        if (seenUrls.has(r.url)) return false;
        seenUrls.add(r.url);
        return true;
      })
      .sort((a, b) => b.score - a.score);

    // Phase 2: Full Wikipedia article
    let wikiFullText = "";
    if (wikiData?.title) {
      try {
        wikiFullText = await fetchWikipediaFull(wikiData.title);
      } catch { /* skip */ }
    }

    // Phase 3: Deep URL scraping — 2 at a time, 4 batches = up to 8 pages
    // Naturally takes 30-90 seconds depending on network
    const toScrape = rankedResults
      .filter((r) => r.score >= 6)
      .slice(0, 8)
      .map((r) => ({ url: r.url, title: r.title }));

    const scraped = await scrapeInBatches(toScrape, 2, 1500);

    // Phase 4: Second-round targeted queries based on topic
    const refinedQueries = [
      `"${words.slice(0, 3).join(" ")}" site:britannica.com OR site:nature.com OR site:bbc.com`,
      `${q} expert analysis`,
    ];
    const refinedResults = await Promise.allSettled(refinedQueries.map((sq) => fetchDDGHtml(sq)));

    for (const r of refinedResults) {
      if (r.status === "fulfilled") {
        for (const item of r.value) {
          if (!seenUrls.has(item.url)) {
            seenUrls.add(item.url);
            const cred = scoreDomain(item.url);
            rankedResults.push({ ...item, ...cred });
          }
        }
      }
    }

    // Scrape additional high-quality sources from refined search
    const refinedToScrape = rankedResults
      .filter((r) => r.score >= 8 && !scraped.find((s) => s.url === r.url))
      .slice(0, 3)
      .map((r) => ({ url: r.url, title: r.title }));

    if (refinedToScrape.length > 0) {
      const extraScraped = await scrapeInBatches(refinedToScrape, 3, 1000);
      scraped.push(...extraScraped);
    }

    // Phase 5: Build comprehensive answer
    const wikiText = wikiFullText || wikiData?.extract || "";
    const ddgAbstract = ddgData?.AbstractText || ddgData?.Answer || "";
    const featuredAnswer = buildAnswer(q, questionType, scraped, wikiText, ddgAbstract, true);

    const featuredSource = scraped.length > 0 ? "Multi-Source Deep Research" : wikiData ? "Wikipedia" : "DuckDuckGo";
    const featuredUrl = scraped[0]?.url || wikiData?.url || "";

    // Build comprehensive sources list
    const sourcesSeenUrls = new Set<string>();
    const sources: any[] = [];

    if (wikiData) {
      sourcesSeenUrls.add(wikiData.url);
      sources.push({ index: 1, title: `${wikiData.title} — Wikipedia`, url: wikiData.url, snippet: (wikiFullText || wikiData.extract || "").slice(0, 300), score: 9, type: "Reference" });
    }

    for (const sc of scraped) {
      if (!sourcesSeenUrls.has(sc.url)) {
        sourcesSeenUrls.add(sc.url);
        const cred = scoreDomain(sc.url);
        sources.push({ index: sources.length + 1, title: sc.title, url: sc.url, snippet: sc.text.slice(0, 300), score: cred.score, type: cred.type });
      }
    }

    for (const r of rankedResults.filter((r) => !sourcesSeenUrls.has(r.url)).slice(0, 5)) {
      sourcesSeenUrls.add(r.url);
      sources.push({ index: sources.length + 1, title: r.title, url: r.url, snippet: r.snippet, score: r.score, type: r.type });
    }

    sources.sort((a, b) => b.score - a.score);
    sources.forEach((s, i) => { s.index = i + 1; });

    const allText = [ddgAbstract, wikiText, ...scraped.map((s) => s.text)].join(" ");
    const avgScore = sources.reduce((s, r) => s + r.score, 0) / (sources.length || 1);
    const confidenceScore = Math.min(97, Math.round(avgScore * 9.7 + (scraped.length * 2)));

    res.json({
      id: "res_deep_" + Date.now(),
      query: q,
      questionType,
      featuredAnswer,
      featuredSource,
      featuredUrl,
      detailedAnswer: featuredAnswer,
      sources: sources.slice(0, 12),
      timeline: extractTimeline(allText),
      tables: [],
      followUpQuestions: generateFollowUps(q, questionType, ddgData?.RelatedTopics || []),
      confidenceScore,
      routedEngine: `Deep Research (${scraped.length} pages · ${searchQueries.length} queries)`,
      contradictions: "",
      isDeepSearch: true,
      scraped: scraped.length,
    });
  } catch (err: any) {
    req.log.error({ err }, "Deep search failed");
    res.status(500).json({ error: "Deep search failed", message: err.message });
  }
});

// Scrape a URL
router.get("/scrape", async (req: Request, res: Response): Promise<void> => {
  const { url } = req.query as { url: string };
  if (!url) { res.status(400).json({ error: "URL required" }); return; }
  try {
    const text = await scrapeUrl(url);
    res.json({ url, text, length: text.length });
  } catch (err: any) {
    res.status(500).json({ error: "Scrape failed", message: err.message });
  }
});

export default router;
