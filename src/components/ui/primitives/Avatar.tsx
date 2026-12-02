"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";
import styles from "./primitives.module.css";

export type AvatarProps = {
  src?: string;
  initials?: string;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
} & ({ label: string; decorative?: false } | { decorative: true; label?: never });

function AvatarContent({ src, initials, loading, size = "md", label, decorative }: AvatarProps) {
  const [imageState, setImageState] = useState<"loading" | "ready" | "error">("loading");
  const state = loading ? "loading" : src ? imageState : "missing";
  return (
    <span className={styles.avatar} data-size={size} data-image-state={state}
      role={decorative ? undefined : "img"} aria-label={label} aria-hidden={decorative || undefined}>
      <span className={styles.avatarFallback} aria-hidden="true">
        {initials || <UserRound />}
      </span>
      {src && imageState !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element -- Avatar sources need direct browser load/error handling without remote optimizer configuration.
        <img src={src} alt="" aria-hidden="true"
          ref={image => {
            if (image?.complete) setImageState(image.naturalWidth ? "ready" : "error");
          }}
          onLoad={() => setImageState("ready")} onError={() => setImageState("error")} />
      )}
    </span>
  );
}

export function Avatar(props: AvatarProps) {
  return <AvatarContent key={props.src} {...props} />;
}
