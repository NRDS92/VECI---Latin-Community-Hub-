import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Share, StatusBar, useColorScheme, useWindowDimensions, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useFloatingTabBarScrollInset } from "../../../shared/navigation/FloatingTabBar";
import { getPublicBusinessBySlug } from "../api/publicBusiness.api";
import { businessCopy } from "../businessDetail.copy";
import { BusinessAbout, BusinessContact, BusinessGallery, BusinessHero, BusinessIdentity, BusinessLocation, BusinessOpeningHours } from "./BusinessPresentation";
import BusinessSocialActions from "./BusinessSocialActions";
import RelatedBusinesses from "./RelatedBusinesses";

export default function BusinessDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  const publicationSlug = typeof slug === "string" ? slug.trim() : "";
  const query = useQuery({ queryKey: ["public-business", publicationSlug],
    queryFn: () => getPublicBusinessBySlug(publicationSlug), enabled: Boolean(publicationSlug), retry: false });
  const business = query.data;
  const { color, space } = useTheme();
  const { top } = useSafeAreaInsets();
  const bottom = useFloatingTabBarScrollInset();
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const { width } = useWindowDimensions();
  const [pastHero, setPastHero] = useState(false);
  const copy = businessCopy();
  const back = () => router.canGoBack() ? router.back() : router.replace("/");
  const share = () => {
    if (!business) return;
    const url = "https://veci-latin.com/business/" + encodeURIComponent(business.slug);
    void Share.share({ title: business.name, message: business.name + "\n" + url }).catch(() => Alert.alert(copy.failed));
  };

  if (!business) return <View style={{ flex: 1, backgroundColor: color.canvas, padding: space[16], paddingTop: top + space[8], gap: space[12] }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <View style={{ alignSelf: "flex-start" }}><Button label={copy.back} variant="ghost" size="small" onPress={back} /></View>
    {query.isLoading ? <ActivityIndicator color={color.action} accessibilityLabel={copy.loading} />
      : <><Text accessibilityLiveRegion="polite">{copy.unavailable}</Text>
        {query.isError && <Button label={copy.retry} size="small" onPress={() => void query.refetch()} />}</>}
  </View>;

  return <View style={{ flex: 1, backgroundColor: color.canvas }}>
  <ScrollView key={business.id} style={{ flex: 1, backgroundColor: color.canvas }} showsVerticalScrollIndicator={false}
    contentContainerStyle={{ paddingBottom: bottom }} scrollEventThrottle={32}
    onScroll={({ nativeEvent }) => setPastHero(nativeEvent.contentOffset.y >= Math.max(top, width * 0.625 - top))}>
    {focused && <StatusBar barStyle={dark || (!pastHero && Boolean(business.coverImage || business.image)) ? "light-content" : "dark-content"} backgroundColor="transparent" />}
    <BusinessHero business={business} top={top} back={back} share={share} />
    <View style={{ padding: space[16], gap: space[16] }}>
      <BusinessIdentity business={business} social={<BusinessSocialActions id={business.id} slug={publicationSlug} />} />
      <BusinessContact business={business} />
      <BusinessAbout description={business.description} />
      <BusinessOpeningHours hours={business.profile.openingHours} country={business.country} />
      <BusinessGallery gallery={business.gallery} />
      <BusinessLocation business={business} />
      <RelatedBusinesses business={business} />
    </View>
  </ScrollView>
  {pastHero && <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0,
    height: top, backgroundColor: color.canvas }} />}
  </View>;
}
