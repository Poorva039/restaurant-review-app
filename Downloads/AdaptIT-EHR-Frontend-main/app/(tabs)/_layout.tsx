// app/(tabs)/_layout.tsx
import ThemedText from "@/components/ui/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Modal,
  Platform,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import DrawerLayout from "./drawer";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const [isDrawerVisible, setDrawerVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  const handleDrawer = () => setDrawerVisible((v) => !v);
  const handleMenuToggle = () => setMenuVisible((v) => !v);

  const handleMenuOption = (option: string) => {
    setMenuVisible(false);
    if (option === "My Profile") router.push("/profile");
    else if (option === "Change Password") router.push("/changepassword");
    else if (option === "Logout") console.log("Logout clicked");
    else if (option === "Logout Everywhere")
      console.log("Logout Everywhere clicked");
  };

  const theme = Colors[colorScheme ?? "light"];

  return (
    // ✅ Full-height root container
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: true,
          contentStyle: {
            flex: 1,
            backgroundColor: theme.background,
          },
          headerRight: () => (
            <>
              <TouchableOpacity
                onPress={handleMenuToggle}
                style={{
                  borderRadius: 100,
                  borderColor: theme.primary,
                  borderWidth: 2,
                  padding: 5,
                  marginRight: 10,
                }}
              >
                <Image
                  source={require("@/assets/images/AdaptIT_logo.png")}
                  style={{ width: 40, height: 40, borderRadius: 20 }}
                />
              </TouchableOpacity>

              {/* Dropdown Menu */}
              <Modal
                transparent
                visible={menuVisible}
                animationType="fade"
                onRequestClose={() => setMenuVisible(false)}
              >
                <TouchableWithoutFeedback
                  onPress={() => setMenuVisible(false)}
                >
                  <View style={st.overlay}>
                    <View style={st.menuContainer}>
                      <TouchableOpacity
                        style={st.menuItem}
                        onPress={() => handleMenuOption("My Profile")}
                      >
                        <FontAwesome5
                          name="user"
                          size={16}
                          color={theme.primary}
                          style={st.menuIcon}
                        />
                        <ThemedText style={st.menuText}>
                          My Profile
                        </ThemedText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={st.menuItem}
                        onPress={() => handleMenuOption("Change Password")}
                      >
                        <FontAwesome5
                          name="lock"
                          size={16}
                          color={theme.primary}
                          style={st.menuIcon}
                        />
                        <ThemedText style={st.menuText}>
                          Change Password
                        </ThemedText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={st.menuItem}
                        onPress={() => handleMenuOption("Logout")}
                      >
                        <FontAwesome5
                          name="sign-out-alt"
                          size={16}
                          color={theme.primary}
                          style={st.menuIcon}
                        />
                        <ThemedText style={st.menuText}>
                          Logout
                        </ThemedText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={st.menuItem}
                        onPress={() => handleMenuOption("Logout Everywhere")}
                      >
                        <FontAwesome5
                          name="sign-out-alt"
                          size={16}
                          color={theme.primary}
                          style={st.menuIcon}
                        />
                        <ThemedText style={st.menuText}>
                          Logout Everywhere
                        </ThemedText>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableWithoutFeedback>
              </Modal>
            </>
          ),

          headerLeft: () => (
            <TouchableOpacity onPress={handleDrawer}>
              <MaterialCommunityIcons
                name="menu"
                size={35}
                color={theme.primary}
                style={{ marginLeft: 10, marginTop: 5 }}
              />
            </TouchableOpacity>
          ),

          // Keep your tall header
          headerStyle: { height: 120, backgroundColor: theme.background },
        }}
      >
        {/* Stack screens for routes in this group */}
        <Stack.Screen
          name="index"
          options={{ title: "Dashboard" }}
        />
        <Stack.Screen
          name="appointments"
          options={{ title: "Appointments" }}
        />
        <Stack.Screen
          name="encounters"
          options={{ title: "Encounters" }}
        />
      </Stack>

      {/* Drawer overlay — left side navigation */}
      {isDrawerVisible && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
          }}
          pointerEvents="box-none"
        >
          <DrawerLayout closeDrawer={handleDrawer} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: Platform.OS === "ios" ? 80 : 70,
    paddingRight: 15,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  menuContainer: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    width: 200,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  menuIcon: { marginRight: 10 },
  menuText: { fontSize: 14 },
});
