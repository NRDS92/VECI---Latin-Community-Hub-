import ProtectedRoute from "@/components/auth/ProtectedRoute";
import MyEvents from "@/components/account/favorites/MyEvents";

export default function MyEventsPage() {
    return <ProtectedRoute><MyEvents /></ProtectedRoute>;
}
