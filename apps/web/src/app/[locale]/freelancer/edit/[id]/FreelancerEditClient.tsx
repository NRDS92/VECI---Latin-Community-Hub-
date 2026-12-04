"use client";

import { useEffect, useState } from "react";
import type { OwnerFreelancer } from "@ndrs92/contracts";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import FreelancerForm from "@/components/freelancer/FreelancerForm";
import { freelancerService } from "@/features/freelancers/freelancer.service";

export default function FreelancerEditClient({ id }: { id: string }) {
  const t = useTranslations("Freelancer");
  const [profile, setProfile] = useState<OwnerFreelancer | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    freelancerService.owner(id).then((item) => { if (active) setProfile(item); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [id]);
  return <ProtectedRoute><main className="min-h-screen bg-gray-50 px-5 pb-20 pt-28"><div className="mx-auto max-w-3xl"><h1 className="mb-8 text-3xl font-bold">{t("edit.title")}</h1>{profile ? <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8"><FreelancerForm id={profile.id} initial={profile} /></div> : error ? <p role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">{t("errors.load")}</p> : <p role="status">{t("actions.loading")}</p>}</div></main></ProtectedRoute>;
}
