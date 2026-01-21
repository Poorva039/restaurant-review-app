// app/profile/_layout.tsx
import { useColorScheme } from "@/hooks/useColorScheme";
import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
  Image,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import DrawerLayout from "../(tabs)/drawer";

export default function ProfileLayout() {
  const router = useRouter();
  useColorScheme();

  const [isDrawerVisible, setDrawerVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  const handleDrawer = () => setDrawerVisible(!isDrawerVisible);
  const handleMenuToggle = () => setMenuVisible(!menuVisible);

  const handleMenuOption = (option: string) => {
    setMenuVisible(false);
    if (option === "My Profile") router.push("/profile");
    else if (option === "Change Password") router.push("//changepassword");
    else if (option === "Logout") console.log("Logout clicked");
    else if (option === "Logout Everywhere")
      console.log("Logout Everywhere clicked");
  };

  const screenWidth = Dimensions.get("window").width;
  const isMobile = screenWidth < 768;

  return (
    <View style={st.screen}>
      {/* Header */}
      <View style={st.header}>
        <View style={st.headerLeft}>
          <TouchableOpacity onPress={handleDrawer}>
            <MaterialCommunityIcons name="menu" size={32} color="#1E3A8A" />
          </TouchableOpacity>
        </View>

        <View style={st.headerRight}>
          <TouchableOpacity>
            <FontAwesome5
              name="bell"
              size={18}
              color="#1E3A8A"
              style={{ marginRight: 18 }}
            />
          </TouchableOpacity>

          <Text style={st.headerUser}>AdaptIT_Sample_Clinic_Admin2</Text>

          <TouchableOpacity onPress={handleMenuToggle} style={st.avatarBox}>
            <Image
              source={require("@/assets/images/AdaptIT_logo.png")}
              style={st.avatar}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Header dropdown */}
      <Modal
        transparent
        visible={menuVisible}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
          <View style={st.overlay}>
            <View style={st.menuContainer}>
              {[
                { label: "My Profile", icon: "user" },
                { label: "Change Password", icon: "lock" },
                { label: "Logout", icon: "sign-out-alt" },
                { label: "Logout Everywhere", icon: "sign-out-alt" },
              ].map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={st.menuItem}
                  onPress={() => handleMenuOption(item.label)}
                >
                  <FontAwesome5
                    name={item.icon as any}
                    size={16}
                    color="#1E3A8A"
                    style={st.menuIcon}
                  />
                  <Text style={st.menuText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Body: this ScrollView should be the ONLY scrolling area */}
      <ScrollView
        contentContainerStyle={[
          st.body,
          { flexGrow: 1 },
          isMobile && {
            flexDirection: "column-reverse",
            paddingHorizontal: 10,
            paddingVertical: 8, // smaller top/bottom padding on mobile
            gap: 0,             // no big gap between summary card & form
          },
        ]}
        onScrollBeginDrag={Keyboard.dismiss}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Left (Profile form – rendered by the stack) */}
        <View
          style={[
            st.left,
            isMobile
              ? {
                  width: "100%",
                  marginTop: 0,
                  padding: 0,
                  backgroundColor: "transparent", // let inner cards control look
                  borderRadius: 0,
                  shadowColor: "transparent",
                  shadowOpacity: 0,
                  elevation: 0,
                  minHeight: 0,
                }
              : {
                  // WEB / TABLET: keep big card look
                  minHeight: 900,
                  paddingBottom: 60,
                },
          ]}
        >
          {/* screens inside this Stack SHOULD NOT add another ScrollView
              for the full page, otherwise the right card won't move. */}
          <Stack screenOptions={{ headerShown: false }} />
        </View>

        {/* Right (Summary card) */}
        <View
          style={[
            st.right,
            isMobile && {
              width: "100%",
              alignSelf: "center",
              marginTop: 10,
              marginBottom: 10,
            },
          ]}
        >
          <View style={st.summaryCard}>
            <Image
              source={require("@/assets/images/image-upload.jpg")}
              style={[
                st.profileImage,
                isMobile && { width: 110, height: 110 },
              ]}
            />
            <TouchableOpacity style={st.editIcon}>
              <FontAwesome5 name="pen" size={12} color="#1E3A8A" />
            </TouchableOpacity>
            <Text style={st.summaryName}>AdaptIT Sample Clinic 2</Text>
            <Text style={st.summaryEmail}>
              adaptitsampleclinic2@zodiac.tech
            </Text>
            <Text style={st.summaryAddress}>456 Fake Street</Text>
            <Text style={st.summarySpecialty}>Allergy And Immunology</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={st.footer}>
        <Text style={st.footerText}>
          © AdaptIT – Clinic And Patient Management System (EHR)
        </Text>
      </View>

      {/* Drawer */}
      {isDrawerVisible && (
        <SafeAreaProvider
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
          }}
        >
          <DrawerLayout closeDrawer={handleDrawer} />
        </SafeAreaProvider>
      )}
    </View>
  );
}

/* 🎨 Styles */
const st = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F4F8FD",
    paddingTop: Platform.OS === "ios" ? 40 : 0,
  },
  header: {
    height: 75,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderColor: "#E6ECF5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 15 },
  headerRight: { flexDirection: "row", alignItems: "center" },
  headerUser: {
    fontSize: 13,
    color: "#1E3A8A",
    fontWeight: "600",
    marginRight: 10,
  },
  avatarBox: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#1E3A8A",
    overflow: "hidden",
  },
  avatar: { width: 35, height: 35 },
  body: {
    flexGrow: 1,
    flexDirection: "row",
    paddingHorizontal: 30,
    paddingVertical: 20,
    gap: 20,
  },
  left: {
    flex: 2.3,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 25,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
  },
  right: {
    flex: 1,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  profileImage: {
    width: 140,
    height: 140,
    borderRadius: 100,
    backgroundColor: "#E0E8F8",
  },
  editIcon: {
    position: "absolute",
    right: 45,
    top: 45,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 6,
    borderWidth: 1,
    borderColor: "#D0D8EA",
    elevation: 2,
  },
  summaryName: {
    fontWeight: "700",
    color: "#1E3A8A",
    marginTop: 10,
    fontSize: 14,
  },
  summaryEmail: { fontSize: 12, color: "#555" },
  summaryAddress: {
    fontSize: 11,
    color: "#1E3A8A",
    marginTop: 2,
    fontWeight: "600",
  },
  summarySpecialty: { fontSize: 12, color: "#333", marginTop: 2 },
  footer: {
    height: 40,
    borderTopWidth: 1,
    borderColor: "#E5E9F0",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  footerText: { color: "#1E3A8A", fontSize: 13, fontWeight: "600" },
  overlay: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 80,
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
  menuText: { fontSize: 14, color: "#1E3A8A" },
});
