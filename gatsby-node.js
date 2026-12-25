const path = require("path");
const {
  parseFileName,
  groupTranslations,
  SECTIONS,
} = require("./src/components/note-html.cjs");
const {
  loadEbooks,
  loadYogaCopy,
  publicPaths,
  publishEbooks,
} = require("./src/lib/ebooks.cjs");
const { loadProjects, imageUrl, publishProjects } = require("./src/lib/projects.cjs");
const { publishPageMedia } = require("./src/lib/page-media.cjs");
const { neighbours } = require("./src/lib/neighbours.cjs");

const CONTENT = path.join(__dirname, "content");

// Top-level routes a CMS page must not take over.
const RESERVED = new Set([
  "notes",
  "notas",
  "tech",
  "projects",
  "yoga",
  "ebooks",
  "media",
  "api",
  "admin",
  "404",
  "dev-404-page",
]);

// Pin the frontmatter and fields so queries still build while a collection
// is empty (no pages yet) or no entry happens to set an optional field.
exports.createSchemaCustomization = ({ actions }) => {
  actions.createTypes(`
    type MarkdownRemark implements Node {
      frontmatter: MarkdownRemarkFrontmatter
      fields: MarkdownRemarkFields
    }
    type MarkdownRemarkFrontmatter {
      title: String
      date: Date @dateformat
      draft: Boolean
      section: String
      tags: [String!]
    }
    type MarkdownRemarkFields {
      slug: String!
      lang: String!
      collection: String!
      hasBody: Boolean!
    }
  `);
};

// Slug and language come from the file name (<slug>.en.md), the collection
// from which content/ folder the file was sourced from.
exports.onCreateNode = ({ node, getNode, actions }) => {
  if (node.internal.type !== "MarkdownRemark") return;

  const file = getNode(node.parent);
  const { slug, lang } = parseFileName(file.name);
  const { createNodeField } = actions;

  createNodeField({ node, name: "slug", value: slug });
  createNodeField({ node, name: "lang", value: lang });
  createNodeField({ node, name: "collection", value: file.sourceInstanceName });
  createNodeField({
    node,
    name: "hasBody",
    value: Boolean(node.rawMarkdownBody && node.rawMarkdownBody.trim()),
  });
};

exports.createPages = async ({ graphql, actions, reporter }) => {
  const { createPage, createRedirect } = actions;

  createRedirect({
    fromPath: "/notas",
    toPath: "/notes",
    isPermanent: true,
  });
  createRedirect({
    fromPath: "/notas/",
    toPath: "/notes/",
    isPermanent: true,
  });

  // /tech became /projects, which is gone too; its posts and product are
  // on the home page now.
  for (const fromPath of ["/tech", "/tech/", "/projects", "/projects/"]) {
    createRedirect({ fromPath, toPath: "/", isPermanent: false });
  }

  // Entries ticked Draft in the CMS get no page; the lists skip them too.
  const result = await graphql(`
    query {
      allMarkdownRemark(
        filter: { frontmatter: { draft: { ne: true } } }
        sort: [{ frontmatter: { date: DESC } }, { fields: { lang: ASC } }]
      ) {
        nodes {
          fields {
            slug
            lang
            collection
            hasBody
          }
          frontmatter {
            title
            date
            section
          }
        }
      }
    }
  `);

  if (result.errors) {
    reporter.panicOnBuild("Error loading notes", result.errors);
    return;
  }

  const slugs = { notes: new Set(), pages: new Set() };
  for (const { fields } of result.data.allMarkdownRemark.nodes) {
    slugs[fields.collection]?.add(fields.slug);
  }

  // Posts in the order each section's page lists them, for the previous and
  // next links under a post.
  const notes = groupTranslations(
    result.data.allMarkdownRemark.nodes.filter((n) => n.fields.collection === "notes"),
  ).map((note) => ({ ...note, path: `/notes/${note.slug}/` }));
  const bySection = Object.fromEntries(
    SECTIONS.map((section) => [section, notes.filter((n) => n.section === section)]),
  );
  const sectionOf = new Map(notes.map((n) => [n.slug, n.section]));

  const noteTemplate = path.resolve("src/templates/note.js");
  for (const slug of slugs.notes) {
    createPage({
      path: `/notes/${slug}/`,
      component: noteTemplate,
      context: { slug, ...neighbours(bySection[sectionOf.get(slug)] || [], slug) },
    });

    createRedirect({
      fromPath: `/notas/${slug}`,
      toPath: `/notes/${slug}/`,
      isPermanent: true,
    });
    createRedirect({
      fromPath: `/notas/${slug}/`,
      toPath: `/notes/${slug}/`,
      isPermanent: true,
    });
  }

  // Pages that a project on the home page links to, in the order it lists
  // them; those pages get a way back to the list and to each other.
  const projectPages = loadProjects(CONTENT)
    .filter((project) => project.placement === "work")
    .map((project) => ({ ...project, slug: project.href.replace(/^\/|\/$/g, "") }))
    .filter((project) => slugs.pages.has(project.slug))
    .map(({ slug, name }) => ({
      slug,
      path: `/${slug}/`,
      titles: { en: name, pt: name },
      langs: ["en", "pt"],
    }));
  const isProject = new Set(projectPages.map((project) => project.slug));

  const pageTemplate = path.resolve("src/templates/page.js");
  for (const slug of slugs.pages) {
    if (RESERVED.has(slug)) {
      reporter.panicOnBuild(
        `content/pages/${slug}: "/${slug}/" is already a route on the site; rename the page.`,
      );
      continue;
    }

    createPage({
      path: `/${slug}/`,
      component: pageTemplate,
      context: {
        slug,
        isProject: isProject.has(slug),
        ...neighbours(projectPages, slug),
      },
    });
  }

  // /yoga: its copy and the ebook it offers are read here rather than
  // imported, so the site still builds while content/ has neither.
  const copy = loadYogaCopy(CONTENT);
  const ebooks = loadEbooks(CONTENT, (msg) => reporter.warn(msg));
  const active = copy && ebooks.find((ebook) => ebook.slug === copy.ebook);
  if (copy && copy.ebook && !active) {
    reporter.warn(
      `content/site/yoga.json: ebook "${copy.ebook}" not found; /yoga will show no signup form.`,
    );
  }

  createPage({
    path: "/yoga/",
    component: path.resolve("src/templates/yoga.js"),
    context: {
      copy: copy ? { en: copy.en || {}, pt: copy.pt || {} } : { en: {}, pt: {} },
      // Title and cover only; the PDF's address is handed out by
      // /api/subscribe once an email is in.
      ebook: active
        ? {
            slug: active.slug,
            title: active.title,
            description: active.description,
            language: active.language,
            coverUrl: publicPaths(active).coverUrl,
          }
        : null,
    },
  });
};

// The home page is a file in src/pages; hand it the projects from
// content/projects placed on "home" (products) or "work" (projects) as page
// context, read here so the site still builds without that folder. /projects
// was taken down: projects
// with any other placement stay in the CMS but show nowhere until a page
// for them comes back (add its path here).
const PROJECT_PAGES = {
  "/": (project) => ["home", "work"].includes(project.placement),
};

exports.onCreatePage = ({ page, actions, reporter }) => {
  const shows = PROJECT_PAGES[page.path];
  if (!shows) return;
  const projects = loadProjects(CONTENT, (msg) => reporter.warn(msg))
    .filter(shows)
    .map(({ image, ...project }) => ({ ...project, imageUrl: imageUrl({ ...project, image }) }));
  actions.deletePage(page);
  actions.createPage({ ...page, context: { ...page.context, projects } });
};

const activeEbook = () => (loadYogaCopy(CONTENT) || {}).ebook;

exports.onPostBuild = ({ reporter }) => {
  publishEbooks(
    loadEbooks(CONTENT, (msg) => reporter.warn(msg)),
    activeEbook(),
    path.join(__dirname, "public"),
  );
  publishProjects(loadProjects(CONTENT), path.join(__dirname, "public"));
  publishPageMedia(CONTENT, path.join(__dirname, "public"));
};

// gatsby develop serves public/ too, so publish there on start; restart
// develop to pick up an ebook or project added or swapped while it runs.
exports.onCreateDevServer = ({ reporter }) => {
  publishEbooks(
    loadEbooks(CONTENT, (msg) => reporter.warn(msg)),
    activeEbook(),
    path.join(__dirname, "public"),
  );
  publishProjects(loadProjects(CONTENT), path.join(__dirname, "public"));
  publishPageMedia(CONTENT, path.join(__dirname, "public"));
};
