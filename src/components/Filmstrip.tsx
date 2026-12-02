"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Media } from "@/content/site";
import styles from "./Filmstrip.module.css";

/**
 * A single, linear row of photographs — same height, natural shape (no
 * crops), scroll/swipe with snap, Previous / Next and a counter.
 */
export function Filmstrip({ items }: { items: Media[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const photos = items.filter((m) => m.src);

  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const left = el.scrollLeft + 1;
    const slides = Array.from(el.children) as HTMLElement[];
    // the current photo is the last one whose start we've reached
    let i = 0;
    slides.forEach((s, k) => {
      if (s.offsetLeft - el.offsetLeft <= left + 40) i = k;
    });
    // at the very end, show the last number
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) i = slides.length - 1;
    if (i !== index) setIndex(i);
  };

  const go = (dir: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const next = Math.min(Math.max(index + dir, 0), photos.length - 1);
    const target = el.children[next] as HTMLElement | undefined;
    if (target) el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <span className="meta" aria-live="polite">
          {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
        </span>
        <span className={styles.nav}>
          <button type="button" className="meta" onClick={() => go(-1)} disabled={index === 0}>
            Previous
          </button>
          <button type="button" className="meta" onClick={() => go(1)} disabled={index >= photos.length - 1}>
            Next
          </button>
        </span>
      </div>

      <div
        ref={strip}
        className={styles.strip}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-label="Photographs — scroll sideways for more"
      >
        {photos.map((m, i) => (
          <figure key={m.src} className={styles.slide}>
            <Image
              src={m.src!}
              alt={m.alt}
              width={m.width ?? 1200}
              height={m.height ?? 1500}
              sizes="(max-width: 759px) 80vw, 45vw"
              className={styles.img}
              loading={i < 3 ? "eager" : "lazy"}
            />
            <figcaption className="meta">
              <span>{m.caption ?? "Craig Osae"}</span>
              <span>{String(i + 1).padStart(2, "0")}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
