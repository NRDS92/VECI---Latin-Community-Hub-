import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./primitives.module.css";

export type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  leadingIcon?: ReactNode;
};

export function Button({ variant = "primary", size = "md", type = "button", disabled,
  loading = false, leadingIcon, children, className, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      className={[styles.button, className].filter(Boolean).join(" ")}
      data-variant={variant} data-size={size}>
      {loading ? <span className={styles.spinner} aria-hidden="true" />
        : leadingIcon && <span className={styles.icon} aria-hidden="true">{leadingIcon}</span>}
      <span>{children}</span>
    </button>
  );
}
