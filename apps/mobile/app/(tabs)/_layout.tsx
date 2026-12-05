import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/shared/context/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const { user, setShowLoginModal } = useAuth();
  const insets = useSafeAreaInsets();

  const requireLogin = (event: { preventDefault: () => void }) => {
    if (!user) {
      event.preventDefault();
      setShowLoginModal(true);
    }
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: [
          styles.tabBar,
          {
            paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
            height: 75 + insets.bottom,
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarActiveTintColor: "#FF7A00",
        tabBarInactiveTintColor: "#9ca3af",
      }}
    >
      {/* 🔍 DISCOVER */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Discover",
          tabBarIcon: ({ color }) => (
            <Ionicons name="compass-outline" size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="communities"
        options={{
          title: "Communities",
          tabBarIcon: ({ color }) => <Ionicons name="people-outline" size={24} color={color} />,
        }}
      />

      {/* ➕ CREATE */}
      <Tabs.Screen
        name="create-event"
        listeners={{ tabPress: requireLogin }}
        options={{
          title: "Create event",
          tabBarIcon: ({ color }) => (
            <Ionicons name="add" size={26} color={color} />
          ),
        }}
      />

      {/* ❤️ FAVORITES */}
      <Tabs.Screen
        name="favorites"
        options={{
          title: "Favorites",
          tabBarIcon: ({ color }) => (
            <Ionicons name="heart-outline" size={24} color={color} />
          ),
        }}
      />

      {/* 👤 PROFILE */}
      <Tabs.Screen
        name="profile"
        listeners={{ tabPress: requireLogin }}
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <Ionicons name="person-outline" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 75,
    paddingBottom: 10,
    backgroundColor: "rgba(15, 20, 32, 0.85)",
    borderTopWidth: 0,
    justifyContent: "center",
    alignItems: "center",
    elevation: 0,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -2 },
  },
  tabItem: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
