import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

// ─── Helpers ────────────────────────────────────────────────────────────────

function detectQuestionType(q: string): string {
  const lower = q.toLowerCase().trim();
  if (/^[\d\s+\-*/().^%]+$/.test(q) && /[+\-*/]/.test(q)) return "math";
  if (/^(what is|what are|define|definition|meaning of|who is|who are|what does)/i.test(lower)) return "definition";
  if (/^(how to|how do|how can|how does|steps to|guide to|tutorial|procedure)/i.test(lower)) return "howto";
  if (/ vs\.? | versus | compare |difference between | or /i.test(lower)) return "comparison";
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
    if (host.endsWith(".edu") || /\.edu\.[a-z]{2}$/.test(host) || /\.ac\.[a-z]{2}$/.test(host)) return { score: 10, type: "Academic" };
    if (host.includes("wikipedia.org")) return { score: 9, type: "Reference" };
    if (host.startsWith("docs.") || host.startsWith("developer.") || host.includes("github.com")) return { score: 9, type: "Official Docs" };
    const major = ["reuters.com", "bbc.com", "bbc.co.uk", "apnews.com", "nature.com", "arxiv.org", "bloomberg.com", "nytimes.com", "theguardian.com", "scientificamerican.com"];
    if (major.some((p) => host.includes(p))) return { score: 8, type: "Major Publication" };
    const low = ["reddit.com", "quora.com", "pinterest.com", "ezinearticles.com"];
    if (low.some((p) => host.includes(p))) return { score: 4, type: "Community" };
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
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

function parseDDGHtml(html: string): Array<{ title: string; url: string; snippet: string }> {
  const results: Array<{ title: string; url: string; snippet: string }> = [];
  // Extract result blocks
  const blockPattern = /<div[^>]*class="[^"]*result[^"]*links[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
  let block;
  while ((block = blockPattern.exec(html)) !== null && results.length < 10) {
    const content = block[1];
    const titleMatch = content.match(/class="result__a"[^>]*>([^<]+)<\/a>/i);
    const urlMatch = content.match(/uddg=([^&"]+)/i);
    const snippetMatch = content.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i);
    if (titleMatch && urlMatch) {
      let url = "";
      try { url = decodeURIComponent(urlMatch[1]); } catch { url = urlMatch[1]; }
      if (url.startsWith("http")) {
        const snippet = snippetMatch ? snippetMatch[1].replace(/<[^>]+>/g, "").trim() : "";
        results.push({ title: titleMatch[1].trim(), url, snippet });
      }
    }
  }

  // Fallback: simpler pattern
  if (results.length === 0) {
    const linkPattern = /href="\/\/duckduckgo\.com\/l\/\?uddg=([^&"]+)[^"]*"[^>]*>([^<]{5,100})<\/a>/gi;
    const snipPattern = /class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/gi;
    const links: Array<{ title: string; url: string }> = [];
    let m;
    while ((m = linkPattern.exec(html)) !== null && links.length < 10) {
      try {
        const url = decodeURIComponent(m[1]);
        if (url.startsWith("http")) links.push({ title: m[2].trim(), url });
      } catch { /* skip */ }
    }
    const snippets: string[] = [];
    while ((m = snipPattern.exec(html)) !== null && snippets.length < 10) {
      snippets.push(m[1].replace(/<[^>]+>/g, "").trim());
    }
    links.forEach((l, i) => results.push({ ...l, snippet: snippets[i] || "" }));
  }

  return results;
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
        events.push({ date: yearMatch[1], event: s.trim().slice(0, 140) });
      }
    }
  }
  return events.sort((a, b) => parseInt(a.date) - parseInt(b.date)).slice(0, 7);
}

function generateFollowUps(q: string, type: string, relatedTopics: any[]): string[] {
  const words = q.split(" ").filter((w) => w.length > 4);
  const base = words.slice(0, 3).join(" ") || q;
  const ddgFollowUps = relatedTopics.slice(0, 2).map((t: any) => t.Text?.split(" - ")[0] || "").filter(Boolean);
  const typeFollowUps: Record<string, string[]> = {
    definition: [`Examples of ${base}?`, `History of ${base}?`, `How does ${base} work?`],
    howto: [`What are the prerequisites for ${base}?`, `Common mistakes in ${base}?`, `Best practices for ${base}?`],
    comparison: [`Which is more popular: ${q.replace(/ vs.* /i, " or ")}?`, `Cost comparison for ${q}?`],
    news: [`Latest updates on ${base}?`, `Background on ${base}?`, `Impact of ${base}?`],
    historical: [`Significance of ${base}?`, `What happened after ${base}?`, `Key figures in ${base}?`],
    general: [`More about ${base}?`, `Recent developments in ${base}?`, `Expert opinions on ${base}?`],
  };
  const suggested = (typeFollowUps[type] || typeFollowUps.general).slice(0, 2);
  return [...new Set([...ddgFollowUps, ...suggested])].slice(0, 4);
}

// ─── Data Fetchers ───────────────────────────────────────────────────────────

async function fetchDDGInstant(query: string): Promise<any> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TruthEngine/1.0 (knowledge research tool)" },
    signal: AbortSignal.timeout(7000),
  });
  return res.json();
}

async function fetchDDGHtml(query: string, focus: string): Promise<Array<{ title: string; url: string; snippet: string }>> {
  let q = query;
  if (focus === "academic") q += " arxiv.org OR scholar site:.edu";
  if (focus === "government") q = "site:.gov " + query;
  if (focus === "docs") q += " documentation official";
  if (focus === "news") q += " -site:reddit.com -site:quora.com";

  const body = new URLSearchParams({ q, kl: "us-en", df: "" });
  const res = await fetch("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
    },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });
  const html = await res.text();
  return parseDDGHtml(html);
}

async function fetchWikipedia(query: string): Promise<any> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=3&srprop=snippet`;
  const searchRes = await fetch(searchUrl, {
    headers: { "User-Agent": "TruthEngine/1.0 (research; contact@example.com)" },
    signal: AbortSignal.timeout(6000),
  });
  const searchData = await searchRes.json();
  const top = searchData?.query?.search?.[0];
  if (!top) return null;

  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(top.title)}`;
  const summaryRes = await fetch(summaryUrl, {
    headers: { "User-Agent": "TruthEngine/1.0" },
    signal: AbortSignal.timeout(6000),
  });
  const data = await summaryRes.json();
  return {
    title: data.title,
    extract: data.extract || "",
    url: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(top.title)}`,
    thumbnail: data.thumbnail?.source || null,
    description: data.description || "",
  };
}

async function fetchWikipediaFull(title: string): Promise<string> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=extracts&exintro=1&explaintext=1&format=json`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TruthEngine/1.0" },
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0] as any;
  return page?.extract?.slice(0, 6000) || "";
}

async function fetchBrave(query: string, key: string, focus: string): Promise<Array<{ title: string; url: string; snippet: string }>> {
  let q = query;
  if (focus === "academic") q += " site:arxiv.org OR site:scholar.google.com";
  if (focus === "government") q += " site:.gov";
  if (focus === "news") q += " news";
  if (focus === "docs") q += " documentation";

  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=8&result_filter=web`;
  const res = await fetch(url, {
    headers: { "Accept": "application/json", "X-Subscription-Token": key },
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  return (data?.web?.results || []).map((r: any) => ({
    title: r.title,
    url: r.url,
    snippet: r.description || "",
  }));
}

async function fetchSerper(query: string, key: string, focus: string): Promise<Array<{ title: string; url: string; snippet: string }>> {
  let q = query;
  if (focus === "academic") q += " site:arxiv.org OR site:scholar.google.com";
  if (focus === "government") q += " site:.gov";
  if (focus === "news") q += " news";

  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ q }),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  const organic = data?.organic || [];
  const answerBox = data?.answerBox;
  const results = organic.map((r: any) => ({ title: r.title, url: r.link, snippet: r.snippet || "" }));
  if (answerBox?.answer || answerBox?.snippet) {
    results.unshift({ title: answerBox.title || "Featured Answer", url: organic[0]?.link || "", snippet: answerBox.answer || answerBox.snippet });
  }
  return results;
}

async function scrapeUrl(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      Accept: "text/html",
    },
    signal: AbortSignal.timeout(9000),
  });
  const html = await res.text();
  return extractText(html);
}

// ─── Main Routes ─────────────────────────────────────────────────────────────

router.get("/quick", async (req: Request, res: Response): Promise<void> => {
  const { q, focus = "all", braveKey = "", serperKey = "", engines = "all" } = req.query as Record<string, string>;

  if (!q || q.trim().length < 2) {
    res.status(400).json({ error: "Query too short" });
    return;
  }

  const questionType = detectQuestionType(q);
  const activeEngines = engines === "all" ? ["duckduckgo", "wikipedia"] : engines.split(",");

  try {
    const tasks: Promise<any>[] = [];
    const taskNames: string[] = [];

    if (activeEngines.includes("duckduckgo")) {
      tasks.push(fetchDDGInstant(q));
      taskNames.push("ddg_instant");
      tasks.push(fetchDDGHtml(q, focus));
      taskNames.push("ddg_web");
    } else {
      tasks.push(Promise.resolve(null));
      taskNames.push("ddg_instant");
      tasks.push(Promise.resolve([]));
      taskNames.push("ddg_web");
    }

    if (activeEngines.includes("wikipedia")) {
      tasks.push(fetchWikipedia(q));
      taskNames.push("wikipedia");
    } else {
      tasks.push(Promise.resolve(null));
      taskNames.push("wikipedia");
    }

    // Optional API providers
    if (braveKey && activeEngines.includes("brave")) {
      tasks.push(fetchBrave(q, braveKey, focus));
      taskNames.push("brave");
    }
    if (serperKey && (activeEngines.includes("google") || activeEngines.includes("serper"))) {
      tasks.push(fetchSerper(q, serperKey, focus));
      taskNames.push("serper");
    }

    const settled = await Promise.allSettled(tasks);
    const results: Record<string, any> = {};
    settled.forEach((r, i) => {
      results[taskNames[i]] = r.status === "fulfilled" ? r.value : null;
    });

    const ddgData = results.ddg_instant;
    const wikiData = results.wikipedia;
    let webResults: Array<{ title: string; url: string; snippet: string }> = results.ddg_web || [];

    // If brave/serper results exist, prepend them
    if (results.brave) webResults = [...results.brave, ...webResults];
    if (results.serper) webResults = [...results.serper, ...webResults];

    // Deduplicate by URL
    const seenUrls = new Set<string>();
    webResults = webResults.filter((r) => { if (seenUrls.has(r.url)) return false; seenUrls.add(r.url); return true; });

    // Build featured answer (Google AI overview equivalent)
    let featuredAnswer = "";
    let featuredSource = "";
    let featuredUrl = "";

    if (ddgData?.Answer && ddgData.Answer.length > 5) {
      featuredAnswer = ddgData.Answer;
      featuredSource = "Direct Answer";
      featuredUrl = ddgData.AbstractURL || "";
    } else if (ddgData?.AbstractText && ddgData.AbstractText.length > 80) {
      featuredAnswer = ddgData.AbstractText;
      featuredSource = ddgData.AbstractSource || "DuckDuckGo";
      featuredUrl = ddgData.AbstractURL || "";
    }

    // Wikipedia as primary source for definitions / no DDG abstract
    if (!featuredAnswer && wikiData?.extract) {
      featuredAnswer = wikiData.extract.length > 600 ? wikiData.extract.slice(0, 600) + "..." : wikiData.extract;
      featuredSource = "Wikipedia";
      featuredUrl = wikiData.url;
    }

    // Snippet-based fallback
    if (!featuredAnswer && webResults.length > 0) {
      featuredAnswer = webResults[0].snippet || webResults[0].title;
      featuredSource = new URL(webResults[0].url).hostname.replace("www.", "");
      featuredUrl = webResults[0].url;
    }

    // Build sources list
    const sources = webResults.slice(0, 8).map((r, i) => {
      const cred = scoreDomain(r.url);
      return { index: i + 1, title: r.title, url: r.url, snippet: r.snippet, score: cred.score, type: cred.type };
    });

    // Insert Wikipedia as a top source if not already present
    if (wikiData && !sources.some((s) => s.url.includes("wikipedia.org"))) {
      sources.unshift({
        index: 0,
        title: (wikiData.title || "Wikipedia") + " — Wikipedia",
        url: wikiData.url,
        snippet: (wikiData.extract || "").slice(0, 250),
        score: 9,
        type: "Reference",
      });
    }
    sources.forEach((s, i) => { s.index = i + 1; });

    const avgScore = sources.length > 0 ? sources.reduce((sum, s) => sum + s.score, 0) / sources.length : 5;
    const confidenceScore = Math.min(95, Math.round(avgScore * 9.5));

    const timeline = extractTimeline(featuredAnswer + " " + (wikiData?.extract || ""));
    const followUpQuestions = generateFollowUps(q, questionType, ddgData?.RelatedTopics || []);

    const routedEngines = [];
    if (ddgData) routedEngines.push("DuckDuckGo");
    if (wikiData) routedEngines.push("Wikipedia");
    if (results.brave) routedEngines.push("Brave");
    if (results.serper) routedEngines.push("Google (Serper)");

    res.json({
      id: "res_" + Date.now(),
      query: q,
      questionType,
      featuredAnswer,
      featuredSource,
      featuredUrl,
      detailedAnswer: featuredAnswer,
      sources: sources.slice(0, 9),
      timeline,
      tables: [],
      followUpQuestions,
      confidenceScore,
      routedEngine: routedEngines.join(" + ") || "TruthEngine",
      contradictions: "",
    });
  } catch (err: any) {
    req.log.error({ err }, "Quick search failed");
    res.status(500).json({ error: "Search failed", message: err.message });
  }
});

// Deep Search: multi-query + URL scraping
router.get("/deep", async (req: Request, res: Response): Promise<void> => {
  const { q, focus = "all", braveKey = "", serperKey = "", engines = "all" } = req.query as Record<string, string>;

  if (!q || q.trim().length < 2) {
    res.status(400).json({ error: "Query too short" });
    return;
  }

  const questionType = detectQuestionType(q);

  // Generate sub-queries for broader coverage
  const words = q.split(" ").filter((w) => w.length > 3);
  const subQueries = [q, `${q} explained`, `${q} overview facts`, words.slice(0, 3).join(" ")].slice(0, 3);

  try {
    // Run all sub-queries in parallel
    const [primary, wikiData, ...subResults] = await Promise.allSettled([
      fetchDDGInstant(q),
      fetchWikipedia(q),
      ...subQueries.map((sq) => fetchDDGHtml(sq, focus)),
    ]);

    const ddgData = primary.status === "fulfilled" ? primary.value : null;
    const wiki = wikiData.status === "fulfilled" ? wikiData.value : null;

    // Aggregate all web results
    let allWebResults: Array<{ title: string; url: string; snippet: string }> = [];
    for (const r of subResults) {
      if (r.status === "fulfilled") allWebResults = [...allWebResults, ...(r.value as any[])];
    }

    // Deduplicate
    const seenUrls = new Set<string>();
    allWebResults = allWebResults.filter((r) => { if (seenUrls.has(r.url)) return false; seenUrls.add(r.url); return true; });

    // Optional API providers
    const extraTasks: Promise<any>[] = [];
    if (braveKey) extraTasks.push(fetchBrave(q, braveKey, focus));
    if (serperKey) extraTasks.push(fetchSerper(q, serperKey, focus));
    if (extraTasks.length > 0) {
      const extraResults = await Promise.allSettled(extraTasks);
      for (const r of extraResults) {
        if (r.status === "fulfilled") allWebResults = [...(r.value as any[]), ...allWebResults];
      }
    }

    // Score and rank sources
    const scoredResults = allWebResults.map((r) => ({ ...r, ...scoreDomain(r.url) }));
    scoredResults.sort((a, b) => b.score - a.score);

    // Deduplicate again after merge
    const finalUrls = new Set<string>();
    const topResults = scoredResults.filter((r) => { if (finalUrls.has(r.url)) return false; finalUrls.add(r.url); return true; }).slice(0, 12);

    // Scrape top 3 high-quality URLs for deeper content
    const topToScrape = topResults.filter((r) => r.score >= 8).slice(0, 3);
    const scraped: Array<{ url: string; fullText: string }> = [];
    const scrapeResults = await Promise.allSettled(topToScrape.map((r) => scrapeUrl(r.url)));
    scrapeResults.forEach((r, i) => {
      if (r.status === "fulfilled" && r.value.length > 200) {
        scraped.push({ url: topToScrape[i].url, fullText: r.value });
      }
    });

    // Full Wikipedia content if available
    let wikiFullText = "";
    if (wiki?.title) {
      try {
        wikiFullText = await fetchWikipediaFull(wiki.title);
      } catch { /* skip */ }
    }

    const allText = [
      ddgData?.AbstractText || "",
      wiki?.extract || "",
      wikiFullText,
      ...scraped.map((s) => s.fullText),
      ...topResults.map((r) => r.snippet),
    ].join(" ");

    // Build featured answer
    let featuredAnswer = "";
    let featuredSource = "";
    let featuredUrl = "";

    if (ddgData?.Answer && ddgData.Answer.length > 5) {
      featuredAnswer = ddgData.Answer;
      featuredSource = "Direct Answer";
    } else if (ddgData?.AbstractText && ddgData.AbstractText.length > 80) {
      featuredAnswer = ddgData.AbstractText;
      featuredSource = ddgData.AbstractSource || "DuckDuckGo";
      featuredUrl = ddgData.AbstractURL || "";
    }

    if (!featuredAnswer && wiki?.extract) {
      featuredAnswer = wiki.extract.length > 800 ? wiki.extract.slice(0, 800) + "..." : wiki.extract;
      featuredSource = "Wikipedia";
      featuredUrl = wiki.url;
    }

    // For deep search, append scraped content
    if (scraped.length > 0) {
      const extraFacts = scraped
        .map((s) => {
          const sentences = s.fullText.split(/[.!?]\s+/).filter((sent) => sent.length > 40 && sent.length < 300);
          return sentences.slice(0, 3).join(". ");
        })
        .join("\n\n");
      if (extraFacts) featuredAnswer = featuredAnswer + "\n\n" + extraFacts;
    }

    const sources = [
      ...(wiki ? [{ index: 1, title: wiki.title + " — Wikipedia", url: wiki.url, snippet: wiki.extract?.slice(0, 250) || "", score: 9, type: "Reference" }] : []),
      ...topResults.filter((r) => !r.url.includes("wikipedia.org")).slice(0, 8).map((r, i) => ({
        index: (wiki ? 2 : 1) + i,
        title: r.title,
        url: r.url,
        snippet: r.snippet,
        score: r.score,
        type: r.type,
      })),
    ];

    const avgScore = sources.reduce((sum, s) => sum + s.score, 0) / (sources.length || 1);
    const confidenceScore = Math.min(97, Math.round(avgScore * 9.7));
    const timeline = extractTimeline(allText);
    const followUpQuestions = generateFollowUps(q, questionType, ddgData?.RelatedTopics || []);

    res.json({
      id: "res_deep_" + Date.now(),
      query: q,
      questionType,
      featuredAnswer,
      featuredSource,
      featuredUrl,
      detailedAnswer: featuredAnswer,
      sources: sources.slice(0, 10),
      timeline,
      tables: [],
      followUpQuestions,
      confidenceScore,
      routedEngine: "Deep Research (Multi-Source)",
      contradictions: "",
      isDeepSearch: true,
      scraped: scraped.length,
    });
  } catch (err: any) {
    req.log.error({ err }, "Deep search failed");
    res.status(500).json({ error: "Deep search failed", message: err.message });
  }
});

// Scrape a specific URL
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
