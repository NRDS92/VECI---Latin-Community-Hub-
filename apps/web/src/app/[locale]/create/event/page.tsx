import { getTranslations } from "next-intl/server";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import EventForm from "@/components/create/EventForm";

export default async function CreateEventPage({ searchParams }: { searchParams: Promise<{ community?: string | string[] }> }) {
    const { community } = await searchParams;
    const communityId = typeof community === "string" ? community : undefined;
    const t = await getTranslations("EventManagement");
    return (
        <ProtectedRoute>
            <main className="mx-auto min-h-screen max-w-4xl space-y-6 px-5 pb-16 pt-28 text-veci-text">
                <header className="space-y-1">
                    <h1 className="text-3xl font-semibold">{t("create")}</h1>
                    <p className="text-veci-muted">{t("createIntro")}</p>
                </header>
                <EventForm key={communityId} communityId={communityId} />
            </main>
        </ProtectedRoute>
    );
}
