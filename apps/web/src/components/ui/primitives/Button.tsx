import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./primitives.module.css";

export type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  leadingIcon?: ReactNode;
};

export function Button({ variant = "primary", size = "md", type = "button", disabled,
  loading = false, leadingIcon, children, className, onClick, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} disabled={disabled}
      aria-disabled={loading || props["aria-disabled"]}
      aria-busy={loading || props["aria-busy"]}
      onClick={loading ? event => {
        event.preventDefault();
        event.stopPropagation();
      } : onClick}
      className={[styles.button, className].filter(Boolean).join(" ")}
      data-variant={variant} data-size={size} data-loading={loading || undefined}>
      {loading ? <span className={styles.spinner} aria-hidden="true" />
        : leadingIcon && <span className={styles.icon} aria-hidden="true">{leadingIcon}</span>}
      <span>{children}</span>
    </button>
  );
}
