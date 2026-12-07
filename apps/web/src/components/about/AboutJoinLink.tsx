"use client";

import { ArrowRight } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import styles from "./About.module.css";

export default function AboutJoinLink({ guest, member }: { guest: string; member: string }) {
  const { isAuthenticated } = useAuth();

  return (
    <Link className={styles.primary} href={isAuthenticated ? "/user/myCommunities" : "/register"}>
      {isAuthenticated ? member : guest}
      <ArrowRight size={17} aria-hidden="true" />
    </Link>
  );
}
