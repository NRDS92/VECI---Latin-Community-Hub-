import ProtectedRoute from "@/components/auth/ProtectedRoute";
import BusinessForm from "@/components/create/BusinessForm";

export default function CreateBusinessPage() {
    return (
        <ProtectedRoute>
            <main className="min-h-screen bg-veci-canvas text-veci-text px-4 sm:px-6 pb-20 pt-32">
                <div className="mx-auto max-w-3xl">
                    <div className="mb-10">
                        <h1 className="text-3xl font-bold text-veci-text sm:text-4xl">
                            Add a Business
                        </h1>

                        <p className="mt-2 text-veci-muted">
                            Help the Veci community discover a
                            business.
                        </p>
                    </div>

                    <div className="rounded-2xl bg-veci-surface p-4 shadow-sm sm:p-8">
                        <BusinessForm />
                    </div>
                </div>
            </main>
        </ProtectedRoute>
    );
}