import * as React from "react";
import { Link } from "gatsby";

import { handle, name, contact } from "../data/site";

/* ------------------------------------------------------------------ */
/*  The shell every page renders inside.                               */
/*                                                                     */
/*  Three grid rows on a viewport-tall box: header, content, footer.   */
/*  Only the middle row scrolls, so the chrome stays put at every      */
/*  width without any of it being position: fixed — fixed bars have to */
/*  be paid for twice, once to lift them out of flow and again as      */
/*  padding on the content so it clears them, and the two drift apart  */
/*  the moment either height changes.                                  */
/* ------------------------------------------------------------------ */

// .site-bar runs on the same column as the page under it, so the handle,
// the menu and the footer links line up with the text.
// The menu jumps to the two lists on the home page, from anywhere on the
// site. /notes/ and /yoga/ still build; they're just not linked here.
export const Header = () => (
  <header className="site-header">
    <div className="site-bar">
      <Link className="site-handle" to="/" aria-label={`${handle} — ${name}`}>
        {handle}
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link to="/#projects">projects</Link>
        <Link to="/#thoughts">thoughts</Link>
      </nav>
    </div>
  </header>
);

export const Footer = () => (
  <footer className="site-footer">
    <div className="site-bar">
      <ul className="site-contact" aria-label="Contact">
        <li>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </li>
        {contact.links.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);

const Layout = ({ children, location }) => {
  const main = React.useRef(null);
  const pathname = location?.pathname;
  const hash = location?.hash;
  // Only counts with a hash, so picking the same menu link twice scrolls again.
  const visit = hash ? location.key : null;

  // The shell outlives a route change, and so does the scroll offset of
  // the element carrying it: without this, leaving /notes/ halfway down
  // lands you halfway down the next page. Keyed on the pathname rather
  // than on location, which is a new object on every render and would
  // pin the content to the top. A link to a list on the home page
  // (/#projects) lands on that list instead.
  React.useEffect(() => {
    if (!main.current) return;
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else main.current.scrollTop = 0;
  }, [pathname, hash, visit]);

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main" ref={main}>
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
