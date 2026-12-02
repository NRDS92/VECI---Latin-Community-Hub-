import type { ComponentPropsWithoutRef } from "react";
import styles from "./primitives.module.css";

type TextStyle =
  | { variant: "heading"; size?: "sm" | "md" | "lg" }
  | { variant?: "display" | "body" | "metadata" | "control"; size?: never };

export type TextProps = ComponentPropsWithoutRef<"span"> & TextStyle & {
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  tone?: "default" | "muted";
};

export function Text({ as: Element = "span", variant = "body", size = "md",
  tone = "default", className, ...props }: TextProps) {
  const role = variant === "heading" ? `heading-${size}` : variant;
  return <Element {...props} className={[styles.text, className].filter(Boolean).join(" ")}
    data-typography={role} data-tone={tone} />;
}
