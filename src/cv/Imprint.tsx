import { useEffect, useRef, useState } from "react";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./Imprint.module.css";

/**
 * Imprint data. It is not part of the build: the server mounts `imprint.json`
 * into the web root, so the address never lands in the image or the repository.
 */
interface ImprintData {
  name: string;
  /** Address lines in display order, e.g. street, postal code and city, country. */
  address: string[];
  email?: string;
  phone?: string;
}

type State = { status: "idle" | "loading" | "missing" } | { status: "ready"; data: ImprintData };

function isImprint(value: unknown): value is ImprintData {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.name === "string" &&
    Array.isArray(v.address) &&
    v.address.every((line) => typeof line === "string") &&
    (v.email === undefined || typeof v.email === "string") &&
    (v.phone === undefined || typeof v.phone === "string")
  );
}

async function loadImprint(): Promise<ImprintData | null> {
  try {
    const res = await fetch("/imprint.json", { cache: "no-cache" });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return isImprint(data) ? data : null;
  } catch {
    return null;
  }
}

/** Footer link that opens the imprint; the data is fetched on first open. */
export function Imprint() {
  const { t } = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ status: "idle" });

  const open = () => {
    dialog.current?.showModal();
    if (state.status === "idle" || state.status === "missing") {
      setState({ status: "loading" });
      void loadImprint().then((data) => setState(data ? { status: "ready", data } : { status: "missing" }));
    }
  };
  const close = () => dialog.current?.close();

  // a click on the backdrop (the dialog itself, outside the panel) closes it; Escape does too
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const onClick = (e: MouseEvent) => {
      if (e.target === d) d.close();
    };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <button type="button" className={`mono ${styles.link}`} onClick={open}>
        {t(ui.imprint)}
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="imprint-title">
        <div className={styles.panel}>
          <header className={styles.head}>
            <h2 id="imprint-title" className={styles.title}>
              {t(ui.imprint)}
            </h2>
            <button type="button" className={`mono ${styles.close}`} onClick={close} aria-label={t(ui.close)}>
              ✕
            </button>
          </header>
          {state.status === "ready" ? (
            <>
              <p className={`mono ${styles.kicker}`}>{t(ui.imprintLegal)}</p>
              <address className={styles.address}>
                {state.data.name}
                {state.data.address.map((line) => (
                  <span key={line}>
                    <br />
                    {line}
                  </span>
                ))}
              </address>
              {(state.data.email || state.data.phone) && (
                <>
                  <p className={`mono ${styles.kicker}`}>{t(ui.contact)}</p>
                  <p className={styles.address}>
                    {state.data.email && <a href={`mailto:${state.data.email}`}>{state.data.email}</a>}
                    {state.data.email && state.data.phone && <br />}
                    {state.data.phone && (
                      <a href={`tel:${state.data.phone.replace(/\s/g, "")}`}>{state.data.phone}</a>
                    )}
                  </p>
                </>
              )}
            </>
          ) : (
            <p className={styles.status}>{t(state.status === "missing" ? ui.imprintMissing : ui.loading)}</p>
          )}
        </div>
      </dialog>
    </>
  );
}
