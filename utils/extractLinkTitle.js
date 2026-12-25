
const cheerio = require("cheerio");
const generateSmartTitle = require("./geminiMetadata");
const normalizeUrll = require("./normalizeUrl");
const LinkMetadata = require("../src/model/LinkMetadata.model");

const CACHE_DAYS = 30;

// Clean and shorten extracted titles
const generateShortTitle = (text) => {
  if (!text) return null;

  text = text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/@\w+/g, "")
    .replace(/[#*_~]/g, "")
    .trim();

  const firstPart = text.split(/\s[-–—|:]\s/)[0];

  const stopWords = new Set([
    "has", "have", "had", "the", "a", "an",
    "is", "are", "was", "were", "my", "our",
    "your", "this", "that", "with", "and",
    "but", "for", "from", "into", "about",
    "absolutely", "literally", "finally",
  ]);

  const words = firstPart
    .replace(/[^\w\s'-]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  return words
    .filter((word) => !stopWords.has(word.toLowerCase()))
    .slice(0, 4)
    .join(" ") || null;
};

// Detect login pages and generic platform metadata
const isGenericTitle = (value) => {
  if (!value) return true;

  const text = value
    .toLowerCase()
    .replace(/[•|–—]/g, " ")
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const genericTitles = [
    "login",
    "log in",
    "sign in",
    "signin",
    "sign up",
    "signup",
    "home",
    "homepage",
    "welcome",
    "untitled",
    "instagram",
    "instagram login",
    "login instagram",
    "log in to instagram",
    "tiktok",
    "tiktok make your day",
    "youtube",
    "facebook",
    "facebook login",
    "github",
  ];

  if (genericTitles.includes(text)) return true;

  return /^(login|log in|sign in|signin|sign up|signup)\b/.test(text) ||
    /\b(log in|login|sign in|signin)\b.*\b(instagram|facebook|tiktok|youtube)\b/.test(text);
};

// Generate a meaningful fallback based on URL
const getFallbackTitle = (url, platform) => {
  const path = url.pathname.toLowerCase();

  if (platform === "Instagram") {
    if (path.includes("/reel/")) return "Instagram Reel";
    if (path.includes("/stories/")) return "Instagram Story";
    if (path.includes("/p/")) return "Instagram Post";
  }

  if (platform === "TikTok") return "TikTok Video";
  if (platform === "YouTube") return "YouTube Video";
  if (platform === "Facebook") return "Facebook Link";

  return platform;
};

const extractLinkTitle = async (link, userId) => {
  const url = new URL(link);
  const normalizedUrl = normalizeUrll(link);
  const hostname = url.hostname.replace(/^www\./, "");

  let platform = "Website";
  let creator = null;

  if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
    platform = "YouTube";
  } else if (hostname.includes("instagram.com")) {
    platform = "Instagram";
  } else if (hostname === "github.com") {
    platform = "GitHub";
    creator = url.pathname.split("/").filter(Boolean)[0] || null;
  } else if (hostname.includes("tiktok.com")) {
    platform = "TikTok";
  } else if (hostname.includes("facebook.com")) {
    platform = "Facebook";
  }

  const fallbackTitle = getFallbackTitle(url, platform);

  // 1. Check MongoDB cache
  try {
    const cached = await LinkMetadata.findOne({
      normalizedUrl,
      expiresAt: { $gt: new Date() },
    });

    // Never return previously cached generic titles
    if (cached && !isGenericTitle(cached.title)) {
      return {
        title: cached.title,
        creator: cached.creator,
        platform: cached.platform,
      };
    }
  } catch (error) {
    console.error("Metadata cache lookup failed:", error.message);
  }

  try {
    // 2. Fetch webpage
    const response = await fetch(link, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });

    if (!response.ok) {
      return { title: fallbackTitle, creator, platform };
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // 3. Extract metadata
    const pageTitle =
      $('meta[property="og:title"]').attr("content") ||
      $('meta[name="twitter:title"]').attr("content") ||
      $("title").text().trim();

    const description =
      $('meta[property="og:description"]').attr("content") ||
      $('meta[name="twitter:description"]').attr("content") ||
      $('meta[name="description"]').attr("content");

    // 4. Extract creator
    const author =
      $('meta[name="author"]').attr("content") ||
      $('meta[property="article:author"]').attr("content") ||
      $('[itemprop="author"]').first().text().trim() ||
      $('meta[property="og:video:actor"]').attr("content") ||
      $('link[itemprop="name"]').attr("content") ||
      null;

    creator = creator || author;

    // 5. Reject generic metadata before generating titles
    const validPageTitle = !isGenericTitle(pageTitle)
      ? pageTitle
      : null;

    const validDescription = !isGenericTitle(description)
      ? description
      : null;

    let shortTitle = generateShortTitle(
      validPageTitle || validDescription
    );

    // 6. Use Gemini only when extraction fails
    if (!shortTitle) {
      const aiTitle = await generateSmartTitle({
        pageTitle,
        description,
        author,
        userId,
      });

      if (
        aiTitle &&
        aiTitle.length <= 100 &&
        !isGenericTitle(aiTitle)
      ) {
        shortTitle = generateShortTitle(aiTitle);
      }
    }

    // 7. Final fallback
    const metadata = {
      title: shortTitle || fallbackTitle,
      creator,
      platform,
    };

    // 8. Save valid metadata in MongoDB
    try {
      await LinkMetadata.findOneAndUpdate(
        { normalizedUrl },
        {
          $set: {
            ...metadata,
            expiresAt: new Date(
              Date.now() + CACHE_DAYS * 24 * 60 * 60 * 1000
            ),
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    } catch (error) {
      console.error("Metadata cache save failed:", error.message);
    }

    return metadata;
  } catch (error) {
    console.error("Title extraction failed:", error.message);

    return {
      title: fallbackTitle,
      creator,
      platform,
    };
  }
};

module.exports = extractLinkTitle;
