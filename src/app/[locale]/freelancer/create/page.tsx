import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import FreelancerForm from "@/components/freelancer/FreelancerForm";

export default function CreateFreelancerPage() {
  const t = useTranslations("Freelancer");
  return <ProtectedRoute><main className="min-h-screen bg-gray-50 px-5 pb-20 pt-28"><div className="mx-auto max-w-3xl"><header className="mb-8"><h1 className="text-3xl font-bold">{t("create.title")}</h1><p className="mt-2 text-gray-600">{t("create.description")}</p></header><div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8"><FreelancerForm /></div></div></main></ProtectedRoute>;
}
