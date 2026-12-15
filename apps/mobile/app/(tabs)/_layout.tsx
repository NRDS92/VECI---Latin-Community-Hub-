import { Tabs } from "expo-router";
import { useState } from "react";
import { Keyboard } from "react-native";
import CreateContentSheet from "../../src/features/user/profile/CreateContentSheet";
import { CreateContentContext } from "../../src/features/user/profile/CreateContentContext";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/shared/context/AuthContext";
import { NavigationMotionProvider } from "../../src/shared/navigation/NavigationMotion";
import FloatingTabBar from "../../src/shared/navigation/FloatingTabBar";
import { Avatar, useTheme } from "../../src/shared/ui/primitives";
import { communityLocale } from "../../src/features/discover/communities/communityDiscover.copy";

const labels = {
  en: { discover: "Discover", communities: "Communities", create: "Create", favorites: "Favorites", profile: "Profile" },
  es: { discover: "Descubrir", communities: "Comunidades", create: "Crear", favorites: "Favoritos", profile: "Perfil" },
  de: { discover: "Entdecken", communities: "Communitys", create: "Erstellen", favorites: "Favoriten", profile: "Profil" },
};

export default function TabsLayout() {
  const { user, setShowLoginModal } = useAuth();
  const [creating, setCreating] = useState(false);
  function openCreate() {
    Keyboard.dismiss();
    if (user) setCreating(true);
    else setShowLoginModal(true);
  }
  const copy = labels[communityLocale()];
  const { color } = useTheme();

  const requireLogin = (event: { preventDefault: () => void }) => {
    if (!user) {
      event.preventDefault();
      setShowLoginModal(true);
    }
  };

  return (
    <CreateContentContext.Provider value={openCreate}>
    <NavigationMotionProvider>
    <Tabs
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: { position: "absolute" },
        // Keep each scene background behind the transparent system navigation area.
        sceneStyle: { backgroundColor: ["index", "profile", "communities"].includes(route.name) ? color.canvas : "#0B0F1A" },
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: copy.discover,
          tabBarButtonTestID: "nav-discover",
          tabBarIcon: ({ color, size }) => <Ionicons name="compass-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="communities"
        options={{
          title: copy.communities,
          tabBarButtonTestID: "nav-communities",
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create-event"
        listeners={{ tabPress: event => { event.preventDefault(); openCreate(); } }}
        options={{
          title: copy.create,
          tabBarButtonTestID: "nav-create",
          tabBarIcon: ({ color, size }) => <Ionicons name="add" size={size + 3} color={color} />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: copy.favorites,
          tabBarButtonTestID: "nav-favorites",
          tabBarIcon: ({ color, size }) => <Ionicons name="heart-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        listeners={{ tabPress: requireLogin }}
        options={{
          title: copy.profile,
          tabBarButtonTestID: "nav-profile",
          tabBarIcon: ({ color, size }) => user?.profileImage?.trim()
            ? <Avatar size="sm" source={user.profileImage.trim()} />
            : <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
    </NavigationMotionProvider>
    <CreateContentSheet visible={creating && Boolean(user)} dismiss={() => setCreating(false)} />
    </CreateContentContext.Provider>
  );
}
