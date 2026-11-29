import { useLayoutEffect, useRef, useState } from "react";
import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { TechChip } from "../cv/TechChip";
import { useLang } from "../i18n/LangContext";
import { hasWebGL } from "../stage/environment";
import { heroSlot } from "../stage/scenes/phone/slot";
import styles from "./Hero.module.css";

/** Opening screen: who I am, where I come from and how to reach me, with the phone (on the stage) beside it. */
export function Hero() {
  const { t } = useLang();
  const { email, github, linkedin } = profile.socials;
  // the phone only exists on the stage
  const [webgl] = useState(hasWebGL);
  const text = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);

  // tell the phone camera where the text ends and, on phones, where its slot below it is
  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    const measure = () => {
      heroSlot.textBottom = (el.offsetTop + el.offsetHeight) / window.innerHeight;
      const box = slot.current?.getBoundingClientRect();
      heroSlot.slotTop = box ? box.top + window.scrollY : 0;
      heroSlot.slotHeight = box?.height ?? 0;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (slot.current) observer.observe(slot.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return (
    <section className={styles.hero} id="top" data-scene="phone">
      <div className={styles.text} ref={text}>
        <div className={styles.head}>
          <img className={styles.photo} src={profile.picture} alt="" width={112} height={112} />
          <h1 className={styles.name}>{profile.name}</h1>
        </div>
        <p className={styles.role}>{profile.role}</p>
        <p className={styles.tagline}>{t(profile.tagline)}</p>
        <ul className={styles.skills} aria-label={t(ui.stack)}>
          {profile.skills.map((id) => (
            <li key={id}>
              <TechChip id={id} />
            </li>
          ))}
        </ul>
        <ul className={`mono ${styles.links}`}>
          <li>
            <a href={`mailto:${email}`}>
              <span className={styles.full}>{email}</span>
              <span className={styles.short}>E-Mail</span>
            </a>
          </li>
          <li>
            <a href={github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
          </li>
          <li>
            <a href={linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
          </li>
        </ul>
        {webgl && (
          <p className={`mono ${styles.tryPhone}`}>
            <span className={styles.full}>{t(ui.tryPhone)} →</span>
            <span className={styles.short}>{t(ui.tryPhone)} ↓</span>
          </p>
        )}
        <a className={`mono ${styles.hint}`} href="#story">
          {t(ui.scrollHint)} ↓
        </a>
      </div>
      {/* phones: room for the phone below the text, so it scrolls in before the story starts */}
      {webgl && <div className={styles.phoneSlot} ref={slot} aria-hidden="true" />}
    </section>
  );
}
