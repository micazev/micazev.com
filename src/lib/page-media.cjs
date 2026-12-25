// Videos (and their posters) used on CMS pages. gatsby-remark-images only
// handles images, and nothing under content/ is served as is, so the build
// copies content/pages/media/ to /media/. A page plays one with
//   <video src="/media/name.mp4" controls></video>

const fs = require("fs");
const path = require("path");

const MEDIA = /^[a-z0-9][a-z0-9-]*\.(mp4|webm|webp|jpg|png)$/;

// Copy every media file into <outDir>/media/ and return the names copied.
function publishPageMedia(contentDir, outDir) {
  const dir = path.join(contentDir, "pages", "media");
  if (!fs.existsSync(dir)) return [];
  const names = fs.readdirSync(dir).filter((name) => MEDIA.test(name)).sort();
  if (names.length === 0) return [];
  fs.mkdirSync(path.join(outDir, "media"), { recursive: true });
  for (const name of names) {
    fs.copyFileSync(path.join(dir, name), path.join(outDir, "media", name));
  }
  return names;
}

module.exports = { publishPageMedia };
