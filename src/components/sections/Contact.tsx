import { artist, contact, socials, streaming } from "@/content/site";
import { ContactForm } from "../ContactForm";
import { Lines } from "../Lines";
import styles from "./Contact.module.css";

/** The follow/listen row at the very bottom — the essentials, in order. */
const FOOTER_LINKS = ["Instagram", "TikTok", "YouTube", "Spotify", "Apple Music"]
  .map((label) => [...socials, ...streaming].find((l) => l.label === label))
  .filter((l): l is { label: string; url: string } => Boolean(l?.url));

export function Contact() {
  return (
    <section id="contact" className={`pattern ${styles.section}`} aria-labelledby="contact-title">
      <div className={styles.left}>
        <p className={`meta ${styles.kicker}`}>
          Contact — bookings, collaborations, press
        </p>
        <h2 id="contact-title" className={`display ${styles.title}`}>
          <Lines lines={["Write", "to", "Craig."]} />
        </h2>
        {contact.email && (
          <a className={styles.mail} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        )}
      </div>
      <div className={styles.right} data-reveal="fade">
        {/* read on the server: the key itself never reaches the browser */}
        <ContactForm emailReady={Boolean(process.env.RESEND_API_KEY && process.env.BOOKINGS_TO_EMAIL)} />
      </div>

      <footer className={styles.footer}>
        <div className={`meta ${styles.colophon}`}>
          <span>
            © {artist.name} · {artist.genre} — {artist.country}
          </span>
          <nav aria-label="Follow and listen" className={styles.footLinks}>
            {FOOTER_LINKS.map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </nav>
        </div>
        {/* The wordmark is cropped by the bottom of the page */}
        <p className={`display ${styles.wordmark}`} aria-hidden>
          Craig Osae
        </p>
      </footer>
    </section>
  );
}
