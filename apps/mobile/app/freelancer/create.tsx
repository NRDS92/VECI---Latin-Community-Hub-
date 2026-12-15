import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import FreelancerFormScreen from "../../src/features/freelancer/screens/FreelancerFormScreen";
import { getMyFreelancers } from "../../src/features/freelancer/api/freelancer.api";
import { Button, Text, useTheme } from "../../src/shared/ui/primitives";
import { useAuth } from "../../src/shared/context/AuthContext";
import { profileCopy } from "../../src/features/user/profile/profile.copy";

export default function CreateProfessional() {
  const { user, token } = useAuth();
  const copy = profileCopy();
  const { color, space } = useTheme();
  const enabled = Boolean(user && token);
  const own = useQuery({ queryKey: ["professional-create-eligibility", user?.id], queryFn: getMyFreelancers,
    enabled, gcTime: 0, retry: false });
  if (!enabled || (own.isSuccess && !own.data.length)) return <FreelancerFormScreen />;

  return <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas, padding: space[16], gap: space[12] }}>
    <View style={{ alignSelf: "flex-start" }}><Button variant="ghost" size="small" label={copy.back}
      onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")} /></View>
    <Text variant="headingMd">{copy.createProfessional}</Text>
    {own.isPending ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
      : own.isError ? <><Text accessibilityRole="alert">{copy.failed}</Text>
        <Button label={copy.retry} onPress={() => void own.refetch()} /></>
      : <><Text>{copy.professionalLimit}</Text>
        <Button label={copy.myProfessional} onPress={() => router.replace("/freelancer/my")} /></>}
  </SafeAreaView>;
}
