import type { ReactNode } from "react";
import styles from "./primitives.module.css";

export type BadgeProps = {
  label: string;
  tone?: "neutral" | "success" | "warning" | "error" | "info";
  size?: "sm" | "md";
  icon?: ReactNode;
};

export function Badge({ label, tone = "neutral", size = "md", icon }: BadgeProps) {
  return (
    <span className={styles.badge} data-tone={tone} data-size={size}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <span>{label}</span>
    </span>
  );
}
