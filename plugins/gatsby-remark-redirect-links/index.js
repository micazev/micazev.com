// Sends markdown links to a domain that is no longer ours to its replacement
// (src/lib/link-redirects.cjs), so an old link in a note can't go out live.

const { redirectUrl } = require("../../src/lib/link-redirects.cjs");

const walk = (node) => {
  if ((node.type === "link" || node.type === "definition") && node.url) {
    node.url = redirectUrl(node.url);
  }
  (node.children || []).forEach(walk);
};

module.exports = ({ markdownAST }) => {
  walk(markdownAST);
  return markdownAST;
};
