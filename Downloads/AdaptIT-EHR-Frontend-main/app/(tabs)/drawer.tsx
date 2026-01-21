// app/(tabs)/drawer.tsx
import React, { useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  Image,
  useWindowDimensions,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome5 } from "@expo/vector-icons";
import { FontAwesome6 } from "@expo/vector-icons";

import RoutingLinks, { NavItem, NavIconBundle } from "@/constants/RoutingLinks";
import { ThemedText } from "@/components/ThemedText";

type Props = {
  closeDrawer: () => void;
  currentRole?: string; // optional: filter by role later
};

export default function DrawerLayout({ closeDrawer, currentRole }: Props) {
  const pathname = usePathname();
  const links = useMemo(() => {
    const all = RoutingLinks();
    if (!currentRole) return all;
    // if you want role filtering later:
    const filterByRole = (item: NavItem): boolean =>
      !item.allowedRoles || item.allowedRoles.includes(currentRole) || !!item.submenu;
    return all
      .filter(filterByRole)
      .map((it) =>
        it.submenu ? { ...it, submenu: it.submenu!.filter(filterByRole) } : it
      );
  }, [currentRole]);

  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(300, Math.max(260, Math.floor(width * 0.82)));

  // Expand Encounters or Settings if current path is inside them
  const initiallyOpen = (k: string) =>
    (k === "Encounters" && pathname.includes("/encounter")) ||
    (k === "Settings" && pathname.includes("/(tabs)/") && pathname.includes("google"));

  const [open, setOpen] = useState<Record<string, boolean>>({
    Encounters: initiallyOpen("Encounters"),
    Settings: initiallyOpen("Settings"),
  });

  const toggle = (k: string) => setOpen((p) => ({ ...p, [k]: !p[k] }));

  const Icon = (bundle: NavIconBundle) =>
    bundle === "Ionicons"
      ? Ionicons
      : bundle === "MaterialIcons"
      ? MaterialIcons
      : bundle === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : bundle === "FontAwesome6"
      ? FontAwesome6
      : FontAwesome5; // default

  const go = (link?: string) => {
    if (!link) return;
    router.replace(link);
    closeDrawer();
  };

  return (
    <View style={styles.overlay}>
      {/* click outside to close */}
      <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />

      {/* drawer panel */}
      <SafeAreaView style={[styles.panel, { width: drawerWidth }]}>
        <LinearGradient
          colors={["#DDEAFB", "#BFD4F0"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image
              source={require("@/assets/images/AdaptIT-Logo-1.png")}
              style={{ width: 110, height: 36 }}
              resizeMode="contain"
            />
          </View>

          <Pressable onPress={closeDrawer} hitSlop={12} style={styles.hamburger}>
            <MaterialCommunityIcons name="menu-open" size={26} color="#234E8D" />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
          {links.map((item) => {
            const ActiveIcon = Icon(item.iconBundle);
            const isActive = item.link ? pathname === item.link : false;

            // Top-level button (with or without submenu)
            return (
              <View key={item.key}>
                <Pressable
                  onPress={() => (item.submenu ? toggle(item.key) : go(item.link))}
                  style={({ pressed }) => [
                    styles.item,
                    isActive && styles.activeItem,
                    pressed && styles.pressed,
                  ]}
                >
                  <ActiveIcon
                    name={item.iconName as any}
                    size={20}
                    color={isActive ? "#fff" : "#274B74"}
                    style={{ width: 26 }}
                  />
                  <ThemedText
                    style={[styles.itemText, { color: isActive ? "#fff" : "#1F2A44" }]}
                  >
                    {item.key}
                  </ThemedText>
                  {item.submenu ? (
                    <Ionicons
                      name={open[item.key] ? "chevron-down" : "chevron-forward"}
                      size={18}
                      color="#1F2A44"
                      style={{ marginLeft: "auto" }}
                    />
                  ) : null}
                </Pressable>

                {/* submenu */}
                {item.submenu && open[item.key] ? (
                  <View style={styles.submenu}>
                    {item.submenu.map((sub) => {
                      const SubIcon = Icon(sub.iconBundle);
                      const subActive = pathname === sub.link;
                      return (
                        <Pressable
                          key={sub.key}
                          onPress={() => go(sub.link)}
                          style={({ pressed }) => [
                            styles.subItem,
                            subActive && styles.activeSubItem,
                            pressed && styles.pressed,
                          ]}
                        >
                          <SubIcon
                            name={sub.iconName as any}
                            size={18}
                            color={subActive ? "#fff" : "#274B74"}
                            style={{ width: 24 }}
                          />
                          <ThemedText
                            style={[
                              styles.subItemText,
                              { color: subActive ? "#fff" : "#1F2A44" },
                            ]}
                          >
                            {sub.key}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    inset: 0 as any,
    backgroundColor: "rgba(0,0,0,0.25)",
    zIndex: 9999,
    flexDirection: "row",
  },
  panel: {
    height: "100%",
    maxWidth: 320,
    backgroundColor: "transparent",
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: Platform.OS === "android" ? 8 : 0,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  hamburger: { marginLeft: "auto", padding: 6, borderRadius: 20 },

  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginHorizontal: 8,
    borderRadius: 8,
  },
  itemText: { fontSize: 15, marginLeft: 8 },

  pressed: { opacity: 0.85 },
  activeItem: { backgroundColor: "#3A6BB7" },

  submenu: { marginLeft: 18, marginTop: 4, marginBottom: 6 },
  subItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  activeSubItem: { backgroundColor: "#3A6BB7" },
  subItemText: { fontSize: 14, marginLeft: 8 },
});
