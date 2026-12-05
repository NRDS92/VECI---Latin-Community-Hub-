import type { ReactNode } from "react";
import { Button, type ButtonProps } from "./Button";
import styles from "./primitives.module.css";

export type IconButtonProps = Omit<ButtonProps,
  "children" | "leadingIcon" | "variant" | "size" | "aria-label" | "aria-labelledby" | "aria-pressed"> & {
  icon: ReactNode;
  label: string;
  pressed?: boolean;
  variant?: "secondary" | "ghost";
  size?: "sm" | "md";
};

export function IconButton({ icon, label, pressed, variant = "ghost", size = "md",
  className, loading, ...props }: IconButtonProps) {
  return (
    <Button {...props} aria-label={label} aria-pressed={pressed} loading={loading}
      variant={variant} size={size}
      className={[styles.iconButton, className].filter(Boolean).join(" ")}>
      {loading ? null : <span className={styles.icon} aria-hidden="true">{icon}</span>}
    </Button>
  );
}
