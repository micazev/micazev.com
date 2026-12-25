import * as React from "react";
import { graphql, Link } from "gatsby";

import { ArrowUpRight } from "../components/icons";
import { useNotesLang, copy, tagLabels, withLang } from "../components/notes";
import { notesInSection, noteLang } from "../components/note-html.cjs";
import content from "../../content/site/home.json";

/* ------------------------------------------------------------------ */
/*  Bio, availability, a "more about me" that unfolds the about-me,    */
/*  product on show, past projects and the tech posts. Copy            */
/*  lives in content/site/home.json ("Site copy" -> "Home page" in the */
/*  CMS); the posts are the notes whose section is Tech; the product   */
/*  is every project placed on "home" and the projects list every one  */
/*  placed on "work", both handed in by gatsby-node.js.                */
/* ------------------------------------------------------------------ */

const displayHost = (href) =>
  href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

// The bio is one line of text with ***bold italic***, **bold** and
// [links](https://…), the only marks it needs, so the CMS field can stay
// a plain string.
const INLINE = /\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)/g;

const Inline = ({ text }) => {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [, boldItalic, bold, label, href] = match;
    parts.push(
      boldItalic ? (
        <strong key={match.index}>
          <em>{boldItalic}</em>
        </strong>
      ) : bold ? (
        <strong key={match.index}>{bold}</strong>
      ) : (
        <a key={match.index} href={href} target="_blank" rel="noreferrer">
          {label}
        </a>
      ),
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

// A project's address is its page on this site (/oracle-cloud-bots/) or a
// site of its own; without one the row is plain text.
const ProjectRow = ({ project, lang }) => {
  const row = (
    <>
      <span className="home-row-title">{project.name}</span>
      {project.summary ? (
        <span className="building-summary">{project.summary}</span>
      ) : null}
    </>
  );
  if (!project.href) return <div className="home-row">{row}</div>;
  return project.href.startsWith("/") ? (
    <Link className="home-row" to={withLang(project.href, lang)}>
      {row}
    </Link>
  ) : (
    <a className="home-row" href={project.href} target="_blank" rel="noreferrer">
      {row}
    </a>
  );
};

const IndexPage = ({ data, pageContext }) => {
  // No language toggle here; it follows whatever /notes was left on.
  const [lang] = useNotesLang({ inUrl: false });

  const projects = (pageContext.projects || []).filter((p) => p.placement === "home");
  const work = (pageContext.projects || []).filter((p) => p.placement === "work");
  const about = (content.about || []).filter((block) => block.title && block.text);
  const posts = notesInSection(data.allMarkdownRemark.nodes, "tech");

  return (
    <div className="home-page">
      <h1 className="sr-only">Michelle Azevedo</h1>

      <section className="home-bio reveal">
        <p>
          <Inline text={content.bio} />
        </p>
        {content.availability ? (
          <p className="home-status">
            <span className="status-dot" aria-hidden="true" />
            {content.availability}
          </p>
        ) : null}
        {about.length > 0 || content.signoff ? (
          <details className="home-more">
            <summary>
              <span className="home-more-closed">more about me ↓</span>
              <span className="home-more-open">less ↑</span>
            </summary>
            {/* Each block folds on its own too, so the titles read as a
                teaser list; the + in front turns into − when it's open. */}
            {about.map(({ title, text }) => (
              <details className="home-more-block" key={title}>
                <summary>
                  <h2 className="home-more-title">{title}</h2>
                </summary>
                <p>
                  <Inline text={text} />
                </p>
              </details>
            ))}
            {content.signoff ? (
              <p className="home-more-signoff">
                <Inline text={content.signoff} />
              </p>
            ) : null}
          </details>
        ) : null}
      </section>

      {projects.length > 0 ? (
        <section className="home-section reveal" style={{ animationDelay: "60ms" }}>
          <h2 className="home-label">products</h2>
          <div className="home-list">
            {projects.map((project) => (
              <article className="product" key={project.slug}>
                <div className="product-row">
                  <h3 className="product-name">{project.name}</h3>
                  {project.summary ? (
                    <p className="product-summary">{project.summary}</p>
                  ) : null}
                  {project.href ? (
                    <a
                      className="product-url"
                      href={project.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {displayHost(project.href)}
                      <ArrowUpRight />
                    </a>
                  ) : null}
                </div>
                {project.imageUrl ? (
                  <img
                    className="product-image"
                    src={project.imageUrl}
                    alt={project.imageAlt}
                    loading="lazy"
                    decoding="async"
                  />
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {work.length > 0 ? (
        <section id="projects" className="home-section reveal" style={{ animationDelay: "90ms" }}>
          <h2 className="home-label">projects</h2>
          <ul className="home-list">
            {work.map((project) => (
              <li key={project.slug}>
                <ProjectRow project={project} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {posts.length > 0 ? (
        <section id="thoughts" className="home-section reveal" style={{ animationDelay: "120ms" }}>
          <h2 className="home-label">thoughts</h2>
          <ul className="home-list">
            {posts.map((post) => {
              const { slug, tags, titles } = post;

              // Same resolution /notes uses, so the title you click is the
              // title and language you land on.
              const shown = noteLang(post.langs, lang);
              const tag = tags && tags[0];
              return (
                <li key={slug}>
                  <Link
                    className="home-row"
                    to={withLang(`/notes/${slug}/`, lang)}
                    lang={copy[shown].htmlLang}
                  >
                    <span className="home-row-title">{titles[shown]}</span>
                    {tag ? (
                      <span className="home-row-meta">
                        {(tagLabels[tag] && tagLabels[tag][lang]) || tag}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

    </div>
  );
};

export default IndexPage;

export const Head = () => (
  <>
    <title>Michelle Azevedo</title>
    <meta
      name="description"
      content="Michelle Azevedo (Mica) — software engineer and tech freelancer into cryptography, security, automation and urbanism. Based in Ho Chi Minh City."
    />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </>
);

export const query = graphql`
  query HomeNotes {
    allMarkdownRemark(
      filter: {
        fields: { collection: { eq: "notes" } }
        frontmatter: { draft: { ne: true } }
      }
      sort: [{ frontmatter: { date: DESC } }, { fields: { lang: ASC } }]
    ) {
      nodes {
        fields {
          slug
          lang
          hasBody
        }
        frontmatter {
          title
          date
          section
          tags
        }
      }
    }
  }
`;
