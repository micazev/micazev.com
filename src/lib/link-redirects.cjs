// Domains that are no longer ours. A link to one of these hosts, in a note,
// page or project, is sent to the address on the right. The old path is
// dropped, because it means nothing on the new site.
const REDIRECTS = {
  "leilaonomapa.com": "https://moradiah.com",
};

function redirectUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!/^https?:$/.test(parsed.protocol)) return url;
  return REDIRECTS[parsed.hostname.replace(/^www\./, "")] || url;
}

module.exports = { redirectUrl };
