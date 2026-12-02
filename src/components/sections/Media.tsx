import { photos } from "@/content/site";
import { Filmstrip } from "../Filmstrip";
import styles from "./Media.module.css";

/** Gallery — one linear filmstrip, live and studio alternating. */
export function Media() {
  return (
    <section id="media" className={`pattern ${styles.section}`} aria-labelledby="media-title">
      <header className={styles.head}>
        <h2 id="media-title" className={`display ${styles.title}`} data-reveal="rise">
          Gallery
        </h2>
        <p className={`meta ${styles.sub}`}>
          Live &amp; studio — {photos.gallery.length} photographs
        </p>
      </header>

      <div data-reveal="fade">
        <Filmstrip items={photos.gallery} />
      </div>
    </section>
  );
}
