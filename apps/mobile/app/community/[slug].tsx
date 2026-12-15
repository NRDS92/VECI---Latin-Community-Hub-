import { useLocalSearchParams } from "expo-router";
import { useAuth } from "../../src/shared/context/AuthContext";
import CommunityDetailScreen from "../../src/features/communities/CommunityDetailScreen";

export default function CommunityPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { token } = useAuth();
  return <CommunityDetailScreen key={JSON.stringify([slug, token])} slug={slug} />;
}
