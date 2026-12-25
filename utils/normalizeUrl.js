const normalizeUrl = (value) => {
  const url = new URL(value);

  url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  url.hash = "";

  // Remove common tracking parameters
  const trackingParams = [
    "fbclid",
    "gclid",
    "si",
    "feature",
  ];

  for (const key of [...url.searchParams.keys()]) {
    if (
      key.toLowerCase().startsWith("utm_") ||
      trackingParams.includes(key.toLowerCase())
    ) {
      url.searchParams.delete(key);
    }
  }

  url.searchParams.sort();

  return url.toString().replace(/\/$/, "");
};

module.exports = normalizeUrl;