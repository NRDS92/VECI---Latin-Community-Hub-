import styles from "./primitives.module.css";

export type DividerProps = {
  decorative?: boolean;
};

export function Divider({ decorative = false }: DividerProps) {
  return <hr className={styles.divider} aria-hidden={decorative || undefined} />;
}
