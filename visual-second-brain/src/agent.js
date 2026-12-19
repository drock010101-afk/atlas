(function (global) {
  const { STATIONS, WAYPOINTS, WAYPOINT_EDGES, SHOP_ITEMS } = global.BrainData;

  const AUTONOMOUS_CURIOSITIES = [
    "Nuclear fusion",
    "Octopus intelligence",
    "Sleep neuroscience",
    "CRISPR gene editing",
    "Bioluminescence",
    "Mycelium network",
    "Brain-computer interface",
    "WebGPU",
    "Exoplanet atmospheres",
    "Spatial memory",
    "Deep-sea hydrothermal vents",
    "Quantum error correction",
  ];

  function findWaypointPath(fromKey, toKey) {
    if (fromKey === toKey) return [toKey];
    const queue = [[fromKey]];
    const seen = new Set([fromKey]);
    while (queue.length) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      for (const nxt of WAYPOINT_EDGES[cur] || []) {
        if (nxt === toKey) return [...path, nxt];
        if (!seen.has(nxt)) {
          seen.add(nxt);
          queue.push([...path, nxt]);
        }
      }
    }
    return [toKey];
  }

  function nearestWaypointKey(pos) {
    let best = "center";
    let bestD = Infinity;
    for (const [k, wp] of Object.entries(WAYPOINTS)) {
      const d = Math.hypot(pos[0] - wp[0], pos[2] - wp[2]);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 5500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Research helpers ----------
  const URL_RE = /(?:https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+|\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+(?::\d+)?(?:\/[^\s<>"')\]]*)?(?:\?[^\s<>"')\]]*)?)/i;

  function cleanSpaces(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }

  function splitSentences(text) {
    return cleanSpaces(text)
      .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)
      .filter(Boolean);
  }

  // First N sentences of real source text, capped in length
  function describe(text, n = 4, maxChars = 650) {
    const out = splitSentences(text).slice(0, n).join(" ");
    return out.length > maxChars ? out.slice(0, maxChars).replace(/\s+\S*$/, "") + "…" : out;
  }

  // Short verbatim excerpt (8-25 words) taken from the source text, used as a quote
  function pickQuote(text) {
    for (const s of splitSentences(text)) {
      const words = s.split(" ").length;
      if (words >= 8 && words <= 25) return s;
    }
    const words = cleanSpaces(text).split(" ");
    if (words.length < 8) return "";
    return words.slice(0, 25).join(" ") + (words.length > 25 ? "…" : "");
  }

  function extractQuotes(text, limit = 2) {
    const quotes = [];
    for (const sentence of splitSentences(text)) {
      const quote = pickQuote(sentence);
      if (quote && !quotes.includes(quote) && !quotes.some((q) => q.includes(quote) || quote.includes(q))) {
        quotes.push(quote);
      }
      if (quotes.length >= limit) break;
    }
    return quotes;
  }

  function relevantPageSentences(text, question, limit = 3) {
    const stopWords = new Set(["about", "could", "did", "does", "from", "geography", "happen", "this", "what", "when", "where", "which", "why", "with"]);
    const keywords = cleanSpaces(question)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !stopWords.has(word));
    const sentences = splitSentences(text);
    const ranked = sentences
      .map((sentence, index) => ({
        sentence,
        index,
        score: keywords.reduce((score, keyword) => score + (sentence.toLowerCase().includes(keyword) ? 1 : 0), 0),
      }))
      .filter((item) => item.sentence.length >= 20)
      .sort((a, b) => b.score - a.score || a.index - b.index);
    if (keywords.length && ranked.some((item) => item.score > 0)) {
      return ranked.filter((item) => item.score > 0).slice(0, limit).map((item) => item.sentence);
    }
    return sentences.slice(0, limit);
  }

  function urlKeywordFallback(rawUrl) {
    let url = rawUrl.replace(/[.,;:!?]+$/, "");
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    try {
      const parsed = new URL(url);
      const ignored = new Set(["com", "org", "net", "io", "co", "www", "article", "articles", "story", "news", "html", "php"]);
      const domainWords = parsed.hostname
        .replace(/^www\./, "")
        .split(".")
        .slice(0, -1)
        .join("-")
        .split(/[^a-z0-9]+/i);
      const pathWords = decodeURIComponent(parsed.pathname).split(/[^a-z0-9]+/i);
      return Array.from(new Set([...domainWords, ...pathWords]))
        .map((word) => word.toLowerCase())
        .filter((word) => word.length > 2 && !ignored.has(word))
        .slice(0, 8)
        .join(" ");
    } catch (_) {
      return "";
    }
  }

  // OpenAlex returns abstracts as {word: [positions]}; rebuild the text
  function rebuildAbstract(inv) {
    if (!inv || typeof inv !== "object") return "";
    const slots = [];
    for (const [word, positions] of Object.entries(inv)) {
      for (const p of positions) slots[p] = word;
    }
    return slots.filter(Boolean).join(" ");
  }

  async function fetchTextWithTimeout(url, timeoutMs = 12000, headers = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers });
      if (!res.ok) return { ok: false, status: res.status };
      return { ok: true, text: await res.text() };
    } catch (_) {
      return { ok: false, status: 0 };
    } finally {
      clearTimeout(timer);
    }
  }

  function htmlToText(html) {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("script, style, noscript, svg, nav, header, footer").forEach((el) => el.remove());
      return cleanSpaces(doc.body?.textContent || "");
    }
    return cleanSpaces(
      String(html)
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
    );
  }

  // Browsers can't fetch most websites directly (CORS), so read through Jina
  // and retry public pages through AllOrigins when Jina is unavailable.
  async function readWebsite(rawUrl) {
    let url = rawUrl.replace(/[.,;:!?]+$/, "");
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    let host = url;
    try {
      host = new URL(url).hostname.replace(/^www\./, "");
    } catch (_) {
      return { ok: false, url, host, reason: "that doesn't look like a valid web address" };
    }

    let raw = "";
    let readerReason = "";
    const jina = await fetchTextWithTimeout("https://r.jina.ai/" + url, 12000, { Accept: "text/plain" });
    if (jina.ok && jina.text) {
      raw = jina.text;
      const warn = raw.match(/^Warning:.*?returned error (\d+)/m);
      if (warn) {
        raw = "";
        readerReason = `the site returned error ${warn[1]}`;
      }
    } else {
      readerReason = jina.status === 429 || jina.status === 403
        ? `the page reader returned ${jina.status}`
        : "the page reader timed out or was blocked";
    }

    if (!raw) {
      try {
        const proxy = await fetchTextWithTimeout(
          `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
          12000
        );
        if (proxy.ok) {
          const payload = JSON.parse(proxy.text);
          raw = htmlToText(payload.contents || "");
        }
      } catch (_) {
        // Keep the combined reader failure below.
      }
    }
    if (!raw) {
      return { ok: false, url, host, reason: readerReason || "both webpage readers failed" };
    }

    const titleMatch = raw.match(/^Title:\s*(.+)$/m);
    const title = cleanSpaces(titleMatch ? titleMatch[1] : "") || host;
    const bodyStart = raw.indexOf("Markdown Content:");
    let body = bodyStart >= 0 ? raw.slice(bodyStart + "Markdown Content:".length) : raw;
    body = body
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[`*_>#|]+/g, " ");
    const paragraphs = body
      .split(/\n{2,}/)
      .map(cleanSpaces)
      .filter((p) => p.length >= 80 && /[a-z]/.test(p) && /[.!?]/.test(p));
    if (!paragraphs.length) {
      return { ok: false, url, host, reason: "the page had no readable text (it may need JavaScript or a login)" };
    }
    const text = paragraphs.slice(0, 3).join(" ");
    return {
      ok: true,
      url,
      host,
      title,
      description: describe(text, 5),
      quote: pickQuote(paragraphs[0]) || pickQuote(text),
      text,
      quotes: extractQuotes(text),
    };
  }

  // Real multi-source live research: your website link + Wikipedia + OpenAlex papers + Hacker News + optional Gemini
  async function performRealResearch(query, existingNodes, apiKey) {
    const clean = query.trim();
    const sources = [];
    const takeaways = [];
    let summaryText = "";
    let relatedTopic = null;

    // 0. Separate the target URL from the user's question, then read the page.
    const urlMatch = clean.match(URL_RE);
    const targetUrl = urlMatch ? urlMatch[0].replace(/[.,;:]+$/, "") : null;
    let userQuestion = targetUrl ? cleanSpaces(clean.replace(urlMatch[0], " ")) : clean;
    let userTopic = userQuestion;
    let page = null;
    let pageFailNote = "";
    if (targetUrl) {
      page = await readWebsite(targetUrl);
      if (page.ok) {
        sources.push({
          title: page.title,
          kind: "Website",
          url: page.url,
          description: page.description,
          quote: page.quote,
          quotes: page.quotes,
        });
      } else {
        pageFailNote = `Couldn't read ${page.host}: ${page.reason}.`;
      }
    }

    let searchTopic = userQuestion || (page?.ok ? page.title : "");
    if (targetUrl && !page?.ok && !userQuestion) {
      searchTopic = urlKeywordFallback(targetUrl) || page?.host || "";
    }
    let mainTitle = page?.ok
      ? page.title
      : (searchTopic || page?.host || clean).replace(/^./, (c) => c.toUpperCase());
    if (page?.ok) summaryText = page.description;

    let wikiSearch = null;
    let openAlex = null;
    let hnData = null;
    if (searchTopic && !page?.ok) {
      const wikiSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchTopic)}&srlimit=3&format=json&origin=*`;
      const openAlexUrl = `https://api.openalex.org/works?search=${encodeURIComponent(searchTopic)}&per-page=3&select=title,publication_year,doi,primary_location,cited_by_count,abstract_inverted_index`;
      const hnUrl = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(searchTopic)}&hitsPerPage=3&tags=story`;
      [wikiSearch, openAlex, hnData] = await Promise.all([
        fetchJsonWithTimeout(wikiSearchUrl),
        fetchJsonWithTimeout(openAlexUrl),
        fetchJsonWithTimeout(hnUrl),
      ]);
    }

    // 1. Wikipedia: longer description + a real quote for each source
    const wikiHits = wikiSearch?.query?.search || [];
    if (!page?.ok && wikiHits.length > 0) {
      const summaryUrl = (t) =>
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, "_"))}`;
      const [sum0, sum1] = await Promise.all([
        fetchJsonWithTimeout(summaryUrl(wikiHits[0].title)),
        wikiHits[1] ? fetchJsonWithTimeout(summaryUrl(wikiHits[1].title)) : Promise.resolve(null),
      ]);
      const sums = [sum0, sum1];

      const extract0 = sum0?.extract || "";
      if (!page?.ok) {
        mainTitle = sum0?.title || wikiHits[0].title;
        if (extract0) summaryText = describe(extract0, 5);
      }
      const extraSentence = splitSentences(extract0)[5];
      if (extraSentence) takeaways.push(extraSentence);

      for (let i = 0; i < Math.min(2, wikiHits.length); i++) {
        const hit = wikiHits[i];
        const extract = sums[i]?.extract || "";
        sources.push({
          title: `${hit.title} — Wikipedia`,
          kind: "Wikipedia",
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`,
          description: describe(extract, 3),
          quote: pickQuote(extract),
        });
      }

      if (wikiHits[1]?.title) {
        const extract1 = sum1?.extract || "";
        relatedTopic = {
          title: wikiHits[1].title,
          notes: extract1
            ? describe(extract1, 3)
            : `Related concept discovered while researching "${mainTitle}".`,
          sources: [
            {
              title: `${wikiHits[1].title} — Wikipedia`,
              kind: "Wikipedia",
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiHits[1].title.replace(/ /g, "_"))}`,
              description: describe(extract1, 3),
              quote: pickQuote(extract1),
            },
          ],
        };
      }
    }

    // 2. OpenAlex papers: abstract as description, one abstract sentence as quote
    const papers = openAlex?.results || [];
    for (const p of (!page?.ok ? papers.slice(0, 2) : [])) {
      const url = p.primary_location?.landing_page_url || p.doi;
      if (p.title && url) {
        const year = p.publication_year ? ` (${p.publication_year})` : "";
        const abstract = rebuildAbstract(p.abstract_inverted_index);
        sources.push({
          title: `${p.title}${year}`,
          kind: "Paper",
          url: url.startsWith("http") ? url : `https://doi.org/${url.replace(/^https?:\/\/doi\.org\//, "")}`,
          description: abstract
            ? describe(abstract, 4)
            : `Academic paper${p.cited_by_count ? `, cited ${p.cited_by_count} times` : ""}.`,
          quote: pickQuote(abstract),
        });
        takeaways.push(`Academic paper: ${p.title}${year}${p.cited_by_count ? ` — ${p.cited_by_count} citations` : ""}`);
      }
    }

    // 3. Hacker News / web articles
    const stories = hnData?.hits || [];
    for (const h of (!page?.ok ? stories.slice(0, 2) : [])) {
      const url = h.url || (h.objectID ? `https://news.ycombinator.com/item?id=${h.objectID}` : null);
      if (h.title && url) {
        sources.push({
          title: h.title,
          kind: h.url ? "Article" : "Discussion",
          url,
          description: `${h.points ?? 0} points and ${h.num_comments ?? 0} comments on Hacker News${h.author ? `, posted by ${h.author}` : ""}.`,
          quote: "",
        });
      }
    }

    // 4. Optional Gemini synthesis (key is sent in a header, never in the URL)
    let geminiSynthesis = null;
    if (apiKey) {
      try {
        const sourceList = sources
          .map((s) => `- ${s.title} (${s.url})${s.description ? ": " + s.description.slice(0, 220) : ""}`)
          .join("\n");
        const pageText = page?.ok ? page.text.slice(0, 7000) : "";
        const pageQuotes = page?.ok ? (page.quotes || []).join("\n") : "";
        const specificQuestion = userTopic || (urlMatch ? "Summarize and explain the key point of this link." : clean);
        const linkContext = page?.ok
          ? `The user pasted this link: ${page.url}\nSpecific question or prompt: ${specificQuestion}\nWebpage text:\n${pageText}\nExtracted quote candidates:\n${pageQuotes}`
          : "";
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: page?.ok
                        ? `You are Atlas. Answer the user's specific question from the pasted-page context below. Use only the page text. Keep the answer punchy: 2-4 short sentences total. Include 1-2 supporting quotes that are exact verbatim excerpts from the page text. Return JSON only: {"summary": string, "quotes": [string], "takeaways": [string], "category": "ideas"|"conversations"|"reflections"|"knowledge"}.\n${linkContext}`
                        : `You are Atlas, an AI research companion. The user asked: "${clean}". Based on these real sources:\n${sourceList}\n\nProvide a concise 2-4 sentence factual synthesis and 1-2 takeaways as JSON: {"summary": string, "takeaways": [string], "category": "ideas"|"conversations"|"reflections"|"knowledge"}.`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const match = raw.match(/\{[\s\S]*\}/);
          if (match) geminiSynthesis = JSON.parse(match[0]);
        }
      } catch (_) {
        // Ignore Gemini failure and use live web results
      }
    }

    if (geminiSynthesis?.summary) {
      summaryText = geminiSynthesis.summary;
      if (Array.isArray(geminiSynthesis.takeaways)) {
        takeaways.unshift(...geminiSynthesis.takeaways);
      }
    }

    if (page?.ok && !geminiSynthesis?.summary) {
      const relevant = relevantPageSentences(page.text, userQuestion || "key point", 3);
      summaryText = relevant.length
        ? relevant.slice(0, 2).join(" ")
        : page.description;
      const directQuotes = relevant.filter((sentence) => page.text.includes(sentence)).slice(0, 2);
      if (directQuotes.length) page.quotes = directQuotes;
    }

    if (page?.ok && Array.isArray(geminiSynthesis?.quotes) && page.text) {
      const exactQuotes = geminiSynthesis.quotes
        .filter((quote) => typeof quote === "string" && page.text.includes(quote.trim()))
        .slice(0, 2);
      page.quotes = exactQuotes.length ? exactQuotes : page.quotes;
    }

    const isLive = sources.length > 0;
    if (!summaryText) {
      summaryText = isLive
        ? `Compiled ${sources.length} live sources for "${searchTopic || clean}". Open any source link below to read the primary material.`
        : `Offline mode: could not reach external research APIs for "${searchTopic || clean}" right now. Saved a local research placeholder so you can retry when online.`;
    }
    if (pageFailNote) summaryText = `${pageFailNote} ${summaryText}`;

    const quoted = page?.ok
      ? (page.quotes || []).slice(0, 2).map((quote) => ({ title: page.title, quote }))
      : sources.filter((s) => s.quote).slice(0, 2);
    const formattedNotes = [
      page?.ok ? `Direct Answer & Reasoning:\n${summaryText || page.description}` : summaryText,
      page?.ok && quoted.length
        ? "\nSupporting Quotes:\n" + quoted.map((s) => `• “${s.quote}”`).join("\n")
        : takeaways.length ? "\nKey Findings:\n• " + takeaways.slice(0, 2).join("\n• ") : "",
      !page?.ok && quoted.length
        ? "\nFrom the sources:\n" + quoted.map((s) => `• ${s.title}: “${s.quote}”`).join("\n")
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const sourceTag = geminiSynthesis
      ? "Gemini + Live Web"
      : isLive
      ? `Live Web (${sources.length} sources)`
      : "Offline Fallback";

    const isIdea = /idea|build|make|create|design|app|project/i.test(searchTopic || clean);
    const validCats = ["ideas", "conversations", "reflections", "knowledge"];
    const geminiCat = validCats.includes(geminiSynthesis?.category) ? geminiSynthesis.category : null;
    const category = geminiCat || (isIdea ? "ideas" : "knowledge");

    return {
      isLive,
      sourceTag,
      title: mainTitle,
      category,
      summary: summaryText,
      notes: formattedNotes,
      takeaways: takeaways.slice(0, 3),
      sources,
      relatedTopic,
    };
  }

  class LivingAgent {
    constructor(brainState, world, callbacks) {
      this.brainState = brainState;
      this.world = world;
      this.cb = callbacks;

      this.autonomous = true;
      this.mode = "idle"; // "idle" | "walking" | "acting" | "researching"
      this.currentStationId = "desk";
      this.path = [];
      this.targetStation = null;
      this.pendingTask = null;
      this.currentTask = null;
      this.userCooldownUntil = 0;
      this.bootCooldownUntil = Date.now() + 60000;
      this.hasSubmittedTopic = false;
      this.taskQueue = [];
      this.actionTimer = 2.0;
      this.thought = "Ready to research real topics for you...";
      this.activityLabel = "Exploring the Sanctuary";
      this.researchPulse = 0;
      this.droneTimer = 0;
      this.idleWatchdog = 0;
      this.postResearchUntil = 0;
    }

    earnSparks(amount) {
      this.brainState.agent.sparks = (this.brainState.agent.sparks || 0) + amount;
      this.cb.onStateChange?.();
    }

    enqueueTask(promptText) {
      const clean = promptText.trim();
      if (!clean) return;
      this.hasSubmittedTopic = true;
      this.taskQueue = this.taskQueue.filter(
        (task) => task.type !== "auto_research" &&
          task.type !== "autonomous" &&
          !/^Mycelium(?:\s|$)/i.test(task.query || "")
      );
      this.taskQueue.unshift({ type: "user_research", query: clean });
      this.userCooldownUntil = Date.now() + 20000;
      this.addJournal("task", `Queued research request: "${clean}"`);

      const activeIsAutonomous =
        (this.currentTask && this.currentTask.type !== "user_research") ||
        (this.pendingTask && this.pendingTask.type !== "user_research");
      const activeIsUser =
        this.mode === "researching" &&
        ((this.currentTask && this.currentTask.type === "user_research") ||
          (this.pendingTask && this.pendingTask.type === "user_research"));
      if (activeIsAutonomous || (!activeIsUser && this.mode !== "researching")) {
        this._startNextTask();
      }
      this.cb.onStateChange?.();
    }

    requestPurchase(itemId, immediate = false) {
      const item = SHOP_ITEMS.find((x) => x.id === itemId);
      if (!item) return false;
      const owned = this.brainState.agent.ownedItems || [];
      if (owned.includes(item.id) || (this.brainState.agent.sparks || 0) < item.price) return false;

      if (immediate) {
        this._finalizePurchase(item);
        return true;
      }

      this.taskQueue.unshift({ type: "buy_item", itemId: item.id });
      this.addJournal("life", `Walking to Starlight Market for ${item.icon} ${item.name}.`);
      if (this.mode !== "researching") {
        this._startNextTask();
      }
      return true;
    }

    _finalizePurchase(item) {
      const ag = this.brainState.agent;
      ag.ownedItems = ag.ownedItems || [];
      if (ag.ownedItems.includes(item.id) || (ag.sparks || 0) < item.price) return false;
      ag.sparks -= item.price;
      ag.ownedItems.push(item.id);
      ag.needs.joy = Math.min(100, ag.needs.joy + 18);
      this.thought = `Bought ${item.icon} ${item.name}!`;
      this.activityLabel = `Unlocked ${item.name} (-${item.price} ✦)`;
      this.addJournal("shop", `Bought ${item.icon} ${item.name} for ${item.price} ✦ at Starlight Market!`);
      this.cb.onStateChange?.();
      this.cb.onShopChange?.();
      return true;
    }

    triggerAutonomousAction() {
      if (this.currentTask || this.pendingTask || this.mode === "researching" ||
        (this.userCooldownUntil && Date.now() < this.userCooldownUntil)) {
        return;
      }
      if (this.taskQueue.length > 0) {
        this._startNextTask();
        return;
      }

      const needs = this.brainState.agent.needs;
      const owned = new Set(this.brainState.agent.ownedItems || []);
      const sparks = this.brainState.agent.sparks || 0;
      const affordable = SHOP_ITEMS.filter((it) => !owned.has(it.id) && sparks >= it.price);

      if (affordable.length > 0 && Math.random() < 0.35) {
        const pick =
          (needs.energy < 55 && affordable.find((x) => x.id === "espresso_cart")) ||
          affordable[Math.floor(Math.random() * affordable.length)];
        this.taskQueue.push({ type: "buy_item", itemId: pick.id });
        this._startNextTask();
        return;
      }

      let stationId = "desk";
      let verb = "Exploring";

      if (needs.energy < 42) {
        stationId = owned.has("espresso_cart") ? "lounge" : Math.random() < 0.55 ? "lounge" : "pond";
        verb = owned.has("espresso_cart") && stationId === "lounge"
          ? "Brewing espresso at the Lounge Cart"
          : stationId === "lounge"
          ? "Resting on the lounge sofa"
          : "Watching the waterfall to recharge";
      } else if ((this.hasSubmittedTopic || (this.bootCooldownUntil && Date.now() >= this.bootCooldownUntil)) &&
        needs.curiosity > 78 && Math.random() < 0.4) {
        const recentReports = this.brainState.agent.reports || [];
        const baseTopic =
          recentReports.length && Math.random() < 0.45
            ? `${recentReports[0].title} recent research`
            : AUTONOMOUS_CURIOSITIES[Math.floor(Math.random() * AUTONOMOUS_CURIOSITIES.length)];
        this.taskQueue.push({ type: "auto_research", query: baseTopic });
        this._startNextTask();
        return;
      } else {
        const pool = ["desk", "terrarium", "bookshelf", "turntable", "stove", "pond", "garden", "observatory", "lounge"];
        const filtered = pool.filter((p) => p !== this.currentStationId);
        stationId = filtered[Math.floor(Math.random() * filtered.length)];
        const st = STATIONS.find((s) => s.id === stationId);
        verb = st ? st.activityVerb : "Exploring the island";
      }

      this._walkToStation(stationId, { kind: "life", verb, duration: 4.5 + Math.random() * 3.0 });
    }

    _startNextTask() {
      const task = this.taskQueue.shift();
      if (!task) return;
      this.currentTask = task;
      if (task.type === "buy_item") {
        const item = SHOP_ITEMS.find((x) => x.id === task.itemId);
        if (!item) return;
        this.pendingTask = task;
        this.thought = `Walking to buy ${item.icon} ${item.name}!`;
        this.activityLabel = `Shopping for ${item.name}`;
        this._walkToStation("market", { kind: "shop", task, duration: 2.6 });
        return;
      }
      const stationId = task.type === "user_research" ? (Math.random() < 0.7 ? "desk" : "observatory") : "desk";
      this.pendingTask = task;
      this.thought = `Going to research "${task.query}"...`;
      this.activityLabel = `Walking to research "${task.query}"`;
      this._walkToStation(
        stationId,
        task.type === "user_research"
          ? { kind: "research", task, duration: 0.5 }
          : { kind: "research", task, duration: 3.0 }
      );
    }

    _walkToStation(stationId, arrivalPlan) {
      const startWp = nearestWaypointKey(this.world.avatar.pos);
      const wpPath = findWaypointPath(startWp, stationId);
      // FIX: drop any key with no matching waypoint so we never read undefined
      this.path = wpPath.map((k) => WAYPOINTS[k]).filter(Boolean);
      this.targetStation = STATIONS.find((s) => s.id === stationId) || STATIONS[0];
      this.arrivalPlan = arrivalPlan;
      this.mode = "walking";
      if (!arrivalPlan.task) {
        this.thought = this.targetStation.activityVerb + "...";
        this.activityLabel = `Walking to ${this.targetStation.name}`;
      }
      this.cb.onStateChange?.();
    }

    update(dt) {
      const needs = this.brainState.agent.needs;
      const owned = new Set(this.brainState.agent.ownedItems || []);
      needs.energy = Math.max(15, Math.min(100, needs.energy - dt * 0.32));
      needs.curiosity = Math.max(20, Math.min(100, needs.curiosity + dt * (owned.has("sky_drone") ? 0.65 : 0.42)));
      needs.focus = Math.max(25, Math.min(100, needs.focus + dt * (owned.has("bonsai_lantern") ? 0.12 : -0.14)));

      if (owned.has("sky_drone")) {
        this.droneTimer += dt;
        if (this.droneTimer >= 12) {
          this.droneTimer = 0;
          this.earnSparks(2);
        }
      }

      if (!this.autonomous) return;

      if (this.mode === "walking") {
        if (!this.path.length) {
          this._arriveAtStation();
          return;
        }
        const target = this.path[0];
        const dx = target[0] - this.world.avatar.pos[0];
        const dz = target[2] - this.world.avatar.pos[2];
        const dist = Math.hypot(dx, dz);

        if (dist < 0.18) {
          this.world.avatar.pos[0] = target[0];
          this.world.avatar.pos[1] = target[1];
          this.world.avatar.pos[2] = target[2];
          this.path.shift();
          if (!this.path.length) this._arriveAtStation();
        } else {
          const speed = this.pendingTask ? 3.5 : 2.35;
          const vx = dx / dist;
          const vz = dz / dist;
          this.world.avatar.pos[0] += vx * speed * dt;
          this.world.avatar.pos[2] += vz * speed * dt;
          this.world.avatar.pos[1] += (target[1] - this.world.avatar.pos[1]) * Math.min(1, dt * 8);

          const targetYaw = Math.atan2(vx, vz);
          let diff = targetYaw - this.world.avatar.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.world.avatar.rotY += diff * Math.min(1, dt * 10);
          this.world.avatar.walkPhase += dt * (this.pendingTask ? 10 : 7.5);
          this.world.avatar.moving = true;
        }
      } else if (this.mode === "acting") {
        this.world.avatar.moving = false;
        this.actionTimer -= dt;
        if (this.currentStationId === "lounge" || this.currentStationId === "pond") {
          const boost = owned.has("espresso_cart") && this.currentStationId === "lounge" ? 13.0 : 6.5;
          needs.energy = Math.min(100, needs.energy + dt * boost);
          needs.joy = Math.min(100, needs.joy + dt * 3.0);
        } else if (this.currentStationId === "turntable" || this.currentStationId === "garden") {
          needs.joy = Math.min(100, needs.joy + dt * (owned.has("holo_speaker") ? 8.0 : 4.5));
          needs.focus = Math.min(100, needs.focus + dt * 3.5);
        } else if (this.currentStationId === "desk" || this.currentStationId === "bookshelf") {
          needs.focus = Math.min(100, needs.focus + dt * 2.5);
        }

        if (this.actionTimer <= 0) {
          this.mode = "idle";
          this.actionTimer = 1.5 + Math.random() * 1.5;
          this.idleWatchdog = 0;
          if (!this.postResearchUntil || Date.now() >= this.postResearchUntil) {
            this.triggerAutonomousAction();
          }
        }
      } else if (this.mode === "researching") {
        this.world.avatar.moving = false;
        this.researchPulse += dt * 4;
      } else if (this.mode === "idle") {
        this.world.avatar.moving = false;
        this.actionTimer -= dt;
        this.idleWatchdog += dt;
        if (this.actionTimer <= 0) {
          if (!this.postResearchUntil || Date.now() >= this.postResearchUntil) {
            this.triggerAutonomousAction();
          }
        }
        if (this.idleWatchdog > 3.5) {
          this.idleWatchdog = 0;
          if (!this.postResearchUntil || Date.now() >= this.postResearchUntil) {
            this.triggerAutonomousAction();
          }
        }
      }
    }

    _arriveAtStation() {
      this.world.avatar.moving = false;
      if (this.targetStation) {
        this.currentStationId = this.targetStation.id;
        const lx = this.targetStation.lookAt[0] - this.world.avatar.pos[0];
        const lz = this.targetStation.lookAt[2] - this.world.avatar.pos[2];
        this.world.avatar.rotY = Math.atan2(lx, lz);
      }

      if (this.arrivalPlan?.task) {
        const task = this.arrivalPlan.task;
        this.pendingTask = null;
        this.arrivalPlan = null;
        if (task.type === "buy_item") {
          const item = SHOP_ITEMS.find((x) => x.id === task.itemId);
          if (item) this._finalizePurchase(item);
          this.mode = "acting";
          this.actionTimer = 3.0;
          return;
        }
        this._executeResearchTask(task);
        return;
      }

      this.mode = "acting";
      this.actionTimer = this.arrivalPlan?.duration || 5;
      const st = this.targetStation;
      this.activityLabel = st ? st.activityVerb : "Pausing to think";
      this.thought = this._stationThought(st?.id);

      if (st && (st.id === "garden" || st.id === "desk" || st.id === "bookshelf")) {
        this.earnSparks(4);
      }
      if (Math.random() < 0.25 && st) {
        this.addJournal("life", `${st.activityVerb} at ${st.name}.`, st.defaultNodeId);
      }
      this.cb.onStateChange?.();
    }

    _stationThought(stationId) {
      const map = {
        desk: "Reviewing live sources at the Workbench...",
        terrarium: "Checking on the bioluminescent sprouts.",
        bookshelf: "Cross-referencing papers in the archives.",
        turntable: "Listening to vinyl while ideas settle.",
        lounge: "Resting on the sofa to recharge energy.",
        stove: "Sending focus up the Cyan Hearth.",
        pond: "Listening to the waterfall edge.",
        garden: "Tending the Idea Grove sprouts!",
        observatory: "Scanning the knowledge sky.",
        market: "Browsing upgrades at Starlight Market!",
      };
      return map[stationId] || "Exploring the island...";
    }

    async _executeResearchTask(task) {
      this.mode = "researching";
      this.thought = `Searching sources for "${task.query}"...`;
      this.activityLabel = `Researching "${task.query}"`;
      this.cb.onStateChange?.();

      // FIX: wrap everything so a thrown error can never leave Atlas stuck in "researching"
      try {
        const result = await performRealResearch(
          task.query,
          this.brainState.nodes,
          this.brainState.agent.apiKey
        );
        if (this.currentTask !== task) return;

        const words = task.query.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
        const related = this.brainState.nodes
          .filter((n) => words.some((w) => `${n.title} ${n.notes}`.toLowerCase().includes(w)))
          .slice(0, 2);
        const anchorStation = this.targetStation || STATIONS[0];
        const baseLinks = related.length
          ? related.map((r) => r.id)
          : [anchorStation.defaultNodeId || "n-workbench"];

        const angle = Math.random() * Math.PI * 2;
        const dist = 2.0 + Math.random() * 2.4;
        const mainNode = {
          id: "n-" + Date.now(),
          title: result.title,
          category: result.category,
          stationId: anchorStation.id,
          source: result.sourceTag,
          icon: "🔬",
          badgeType: "pill",
          pos: [
            Math.max(-5.2, Math.min(5.2, Math.cos(angle) * dist)),
            6.0 + Math.random() * 3.8,
            Math.max(-5.2, Math.min(5.2, Math.sin(angle) * dist)),
          ],
          radius: 0.39,
          hasRing: true,
          notes: result.notes,
          sources: result.sources,
          links: [...baseLinks],
        };

        const spawnedNodes = [mainNode];
        if (result.relatedTopic) {
          const subNode = {
            id: "n-" + (Date.now() + 1),
            title: result.relatedTopic.title,
            category: "knowledge",
            stationId: "bookshelf",
            source: "Related Article",
            icon: "🔗",
            badgeType: "pill",
            pos: [
              Math.max(-5.2, Math.min(5.2, mainNode.pos[0] + (Math.random() - 0.5) * 2.4)),
              Math.min(10.5, mainNode.pos[1] + 1.1),
              Math.max(-5.2, Math.min(5.2, mainNode.pos[2] + (Math.random() - 0.5) * 2.4)),
            ],
            radius: 0.3,
            hasRing: false,
            notes: result.relatedTopic.notes,
            sources: result.relatedTopic.sources,
            links: [mainNode.id],
          };
          mainNode.links.push(subNode.id);
          spawnedNodes.push(subNode);
        }

        for (const lid of baseLinks) {
          const parent = this.brainState.nodes.find((x) => x.id === lid);
          if (parent) {
            parent.links = Array.from(new Set([...(parent.links || []), mainNode.id]));
          }
        }

        this.brainState.nodes.push(...spawnedNodes);
        this.brainState.agent.learnedCount = (this.brainState.agent.learnedCount || 0) + 1;
        const owned = new Set(this.brainState.agent.ownedItems || []);
        const sparkReward = owned.has("deep_lens") ? 38 : 25;
        this.brainState.agent.sparks = (this.brainState.agent.sparks || 0) + sparkReward;
        this.brainState.agent.needs.curiosity = Math.max(25, this.brainState.agent.needs.curiosity - 30);
        this.brainState.agent.needs.joy = Math.min(100, this.brainState.agent.needs.joy + 16);

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        this.brainState.agent.reports = this.brainState.agent.reports || [];
        this.brainState.agent.reports.unshift({
          id: "r-" + Date.now(),
          time: timeStr,
          query: task.query,
          title: mainNode.title,
          summary: result.summary,
          takeaways: result.takeaways,
          sources: result.sources,
          nodeId: mainNode.id,
          sourceTag: result.sourceTag,
        });
        if (this.brainState.agent.reports.length > 25) {
          this.brainState.agent.reports.length = 25;
        }

        this.thought = `Sent report: "${mainNode.title}" (${result.sources.length} links)!`;
        this.activityLabel = `Sent "${mainNode.title}" report (+${sparkReward} ✦)`;
        this.addJournal(
          "research",
          `Researched "${mainNode.title}" (${result.sources.length} links) (+${sparkReward} ✦) — view in Reports!`,
          mainNode.id
        );

        this.cb.onNewNode?.(mainNode);
        this.cb.onReport?.();
        this.currentTask = null;
        this.pendingTask = null;
      } catch (err) {
        if (this.currentTask !== task) return;
        console.error("Research task failed:", err);
        this.thought = `Research on "${task.query}" hit a snag. Will try again later.`;
        this.activityLabel = "Research failed";
        this.addJournal("task", `Research on "${task.query}" failed. Please try again.`);
        this.currentTask = null;
        this.pendingTask = null;
      } finally {
        // Always recover so Atlas keeps living
        if (this.currentTask === task || this.pendingTask === task || (!this.currentTask && !this.pendingTask)) {
          const isUserResearch = task.type === "user_research";
          this.mode = "acting";
          this.actionTimer = isUserResearch ? 0.5 : 4.2;
          if (isUserResearch) {
            this.postResearchUntil = Date.now() + 2500;
            this.actionTimer = 0.5;
          }
          this.currentTask = null;
          this.pendingTask = null;
          this.cb.onStateChange?.();
        }
      }
    }

    addJournal(kind, text, nodeId = null) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      this.brainState.agent.journal.unshift({
        id: "j-" + Date.now() + "-" + Math.floor(Math.random() * 999),
        time: `${hh}:${mm}`,
        kind,
        text,
        nodeId,
      });
      if (this.brainState.agent.journal.length > 30) {
        this.brainState.agent.journal.length = 30;
      }
      this.cb.onLog?.();
    }
  }

  global.LivingAgent = LivingAgent;
})(window);
