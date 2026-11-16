import { useLang } from "../../../i18n/LangContext";
import { useStory } from "../../../story/store";
import { COLS, DEFAULT_REQUEST, ROWS } from "./cortex";
import styles from "./CortexConsole.module.css";
import { hallPresence } from "./earth";
import { type Phase, useCortex } from "./store";

const HOSTS = ROWS * COLS;

const text = {
  request: { de: "VM anfragen", en: "Request a VM" },
  running: { de: "Cortex entscheidet …", en: "Cortex is deciding…" },
  again: { de: "Noch eine VM", en: "Another VM" },
  full: { de: "Halle voll", en: "Hall is full" },
  reset: { de: "zurücksetzen", en: "reset" },
  weights: { de: "Gewichtung der besten Hosts", en: "Weights of the best hosts" },
  placed: { de: "VMs platziert", en: "VMs placed" },
  cpu: { de: "CPU belegt", en: "CPU allocated" },
  hint: {
    de: "Harte Bedingungen filtern, Metriken gewichten, der beste Host gewinnt.",
    en: "Hard constraints filter, metrics weigh, the best host wins.",
  },
};

const STEPS: { id: Phase; label: string }[] = [
  { id: "filter", label: "FILTER" },
  { id: "weigh", label: "WEIGH" },
  { id: "place", label: "PLACE" },
];
const ORDER: Phase[] = ["idle", "filter", "weigh", "place", "done"];

function Spark({ values }: { values: number[] }) {
  const w = 120;
  const h = 28;
  const pts = values.map(
    (v, i) => `${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - v * h).toFixed(1)}`,
  );
  return (
    <svg className={styles.spark} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts.join(" ")} fill="none" />
    </svg>
  );
}

/** The Cortex demo: request a VM and watch filter → weigh → place. */
export function CortexConsole() {
  const { t } = useLang();
  // gone again once the CV scrolls in
  const visible = useStory((s) => hallPresence(s.progress) > 0.4 && s.landing < 0.3);
  const { phase, decision, placed, history, request, reset } = useCortex();
  const running = phase === "filter" || phase === "weigh" || phase === "place";
  const step = ORDER.indexOf(phase);
  const passed = decision?.scores.size ?? 0;
  const best = decision?.chosen ? decision.scores.get(decision.chosen) : undefined;
  const full = phase === "done" && decision !== null && decision.chosen === null;
  const allocation = history.at(-1) ?? 0;
  // the weighing, as the user sees it: the best hosts and their scores
  const ranked = decision ? [...decision.scores].toSorted((a, b) => b[1] - a[1]).slice(0, 6) : [];
  const weighing = step >= ORDER.indexOf("weigh") && ranked.length > 0;
  const decided = step >= ORDER.indexOf("place");

  const detail: Record<string, string> = {
    filter: decision ? `${HOSTS} → ${passed}` : `${HOSTS}`,
    weigh: best !== undefined ? `best ${best.toFixed(2)}` : "—",
    place: decision?.chosen ?? "—",
  };

  return (
    <aside
      className={`${styles.console} ${visible ? styles.visible : ""}`}
      aria-hidden={!visible}
      aria-label="Cortex"
    >
      <header className={styles.head}>
        <span>CORTEX · SCHEDULER</span>
        <span className={styles.dim}>WALLDORF · 3 AZ</span>
      </header>

      <button
        type="button"
        className={styles.button}
        onClick={request}
        disabled={running || full}
        tabIndex={visible ? 0 : -1}
      >
        {running ? t(text.running) : full ? t(text.full) : placed > 0 ? t(text.again) : t(text.request)}
        <span className={styles.dim}>
          {DEFAULT_REQUEST.cpu} vCPU · {DEFAULT_REQUEST.ram} GB
        </span>
      </button>

      <ol className={styles.graph}>
        {STEPS.map((s) => {
          const index = ORDER.indexOf(s.id);
          const state = step === index ? styles.active : step > index ? styles.passed : "";
          return (
            <li key={s.id} className={state}>
              <span>{s.label}</span>
              <span className={styles.detail}>{step >= index ? detail[s.id] : "·"}</span>
            </li>
          );
        })}
      </ol>

      {weighing && (
        <ol className={styles.weights} aria-label={t(text.weights)}>
          {ranked.map(([id, s]) => (
            <li key={id} className={decided && id === decision?.chosen ? styles.best : ""}>
              <span>{id}</span>
              <span className={styles.bar}>
                <span style={{ width: `${(s * 100).toFixed(1)}%` }} />
              </span>
              <span className={styles.detail}>{s.toFixed(2)}</span>
            </li>
          ))}
        </ol>
      )}

      <dl className={styles.metrics}>
        <div>
          <dt>{t(text.placed)}</dt>
          <dd>{placed}</dd>
        </div>
        <div>
          <dt>{t(text.cpu)}</dt>
          <dd>{(allocation * 100).toFixed(1)} %</dd>
        </div>
        <Spark values={history} />
      </dl>

      <footer className={styles.foot}>
        <span className={styles.dim}>{t(text.hint)}</span>
        {placed > 0 && (
          <button type="button" className={styles.link} onClick={reset} tabIndex={visible ? 0 : -1}>
            {t(text.reset)}
          </button>
        )}
      </footer>
    </aside>
  );
}
