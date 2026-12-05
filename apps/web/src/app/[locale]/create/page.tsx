import {Link} from "../../../i18n/navigation";
import { useTranslations } from "next-intl";

import ProtectedRoute from "@/components/auth/ProtectedRoute";

export default function CreatePage() {
    const t = useTranslations("CommunityCreation");
    const freelancer = useTranslations("Freelancer");
    return (
        <ProtectedRoute>
            <main className="min-h-screen bg-veci-canvas px-6 pb-20 pt-32">
                <div className="mx-auto max-w-4xl">
                    <div className="mb-10 text-center">
                        <h1 className="text-3xl font-bold text-veci-text sm:text-4xl">
                            Create on Veci
                        </h1>

                        <p className="mx-auto mt-3 max-w-xl text-veci-muted">
                            Share an event or add a business to the
                            community.
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <Link
                            href="/create/event"
                            className="group rounded-2xl border border-veci-divider/45 bg-veci-surface p-8 shadow-sm transition hover:-translate-y-1 hover:border-veci-focus hover:shadow-md"
                        >
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-veci-subtle text-2xl">
                                🎉
                            </div>

                            <h2 className="text-xl font-semibold text-veci-text">
                                Create an Event
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-veci-muted">
                                Share an event with the Veci community
                                and help people discover what is happening
                                in their city.
                            </p>

                            <span className="mt-6 inline-block text-sm font-semibold text-veci-action">
                                Create Event →
                            </span>
                        </Link>

                        <Link
                            href="/create/business"
                            className="group rounded-2xl border border-veci-divider/45 bg-veci-surface p-8 shadow-sm transition hover:-translate-y-1 hover:border-veci-focus hover:shadow-md"
                        >
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-veci-subtle text-2xl">
                                🏪
                            </div>

                            <h2 className="text-xl font-semibold text-veci-text">
                                Create a Business
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-veci-muted">
                                Add a business to Veci and make it easier
                                for the community to discover it.
                            </p>

                            <span className="mt-6 inline-block text-sm font-semibold text-veci-action">
                                Add Business →
                            </span>
                        </Link>

                        <Link
                            href="/create/community"
                            className="group rounded-2xl border border-veci-divider/45 bg-veci-surface p-8 shadow-sm transition hover:-translate-y-1 hover:border-veci-focus hover:shadow-md"
                        >
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-veci-subtle text-2xl">
                                🤝
                            </div>

                            <h2 className="text-xl font-semibold text-veci-text">
                                {t("card.title")}
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-veci-muted">
                                {t("card.description")}
                            </p>

                            <span className="mt-6 inline-block text-sm font-semibold text-veci-action">
                                {t("card.cta")} →
                            </span>
                        </Link>
                        <Link
                            href="/freelancer/create"
                            className="group rounded-2xl border border-veci-divider/45 bg-veci-surface p-8 shadow-sm transition hover:-translate-y-1 hover:border-veci-focus hover:shadow-md"
                        >
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-veci-subtle text-2xl">🧰</div>
                            <h2 className="text-xl font-semibold text-veci-text">{freelancer("create.cardTitle")}</h2>
                            <p className="mt-2 text-sm leading-6 text-veci-muted">{freelancer("create.cardDescription")}</p>
                            <span className="mt-6 inline-block text-sm font-semibold text-veci-action">{freelancer("create.cardCta")} →</span>
                        </Link>
                    </div>
                </div>
            </main>
        </ProtectedRoute>
    );
}
