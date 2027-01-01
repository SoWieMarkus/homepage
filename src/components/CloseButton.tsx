import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./CloseButton.module.css";

/** Closes a dialog, from its top right corner. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  const { t } = useLang();
  return (
    <button type="button" className={styles.close} onClick={onClick} aria-label={t(ui.close)}>
      <svg width={20} height={20} viewBox="0 0 20 20" aria-hidden="true">
        <path d="M5 5 L15 15 M15 5 L5 15" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </button>
  );
}
