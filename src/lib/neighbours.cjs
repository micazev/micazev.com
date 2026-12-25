// The entries before and after one in the list it is shown in, for the
// previous / next links at the end of a project or a post.
// -> { prev, next }, each { path, titles, langs } or null at either end.
function neighbours(entries, slug) {
  const at = entries.findIndex((entry) => entry.slug === slug);
  if (at === -1) return { prev: null, next: null };
  const pick = (entry) =>
    entry ? { path: entry.path, titles: entry.titles, langs: entry.langs } : null;
  return { prev: pick(entries[at - 1]), next: pick(entries[at + 1]) };
}

module.exports = { neighbours };
