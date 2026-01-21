// app/login.tsx
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  ImageBackground,
  Platform,
  StyleSheet,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

// ✅ use default imports
import ThemedText from "@/components/ui/ThemedText";
import ThemedButton from "@/components/ui/ThemedButton";
import ThemedTextInput from "@/components/ui/ThemedTextInput";
import { Colors } from "@/constants/Colors";

const DEMO = { user: "demo@adaptit.com", pass: "AdaptIT@123" };
const DASHBOARD_ROUTE = "/(tabs)";

export default function Login() {
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const isNarrow = width < 500;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);

  const canSubmit = username.trim().length > 0 && password.length > 0;

  const handleLogin = () => {
    if (busy) return;
    setBusy(true);

    setTimeout(() => {
      const ok =
        username.trim().toLowerCase() === DEMO.user && password === DEMO.pass;

      if (ok) {
        Toast.show({ type: "success", text1: "Login successful!" });
        router.replace(DASHBOARD_ROUTE);
      } else {
        Toast.show({
          type: "error",
          text1: "Invalid credentials",
          text2: "Try demo@adaptit.com / AdaptIT@123",
        });
      }
      setBusy(false);
    }, 600);
  };

  return (
    <ImageBackground
      source={require("@/assets/images/Login-Backround.jpg")}
      resizeMode="cover"
      style={styles.bg}                    // full-bleed background
      imageStyle={{ resizeMode: "cover" }} // guard for Web
    >
      <LinearGradient
        colors={["rgba(144,183,229,0.35)", "rgba(47,128,237,0.35)"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating Bubbles */}
      <View style={styles.bubbles}>
        <Bubble top={60} right={60} icon="git-network-outline" />
        <Bubble top={180} left={100} icon="hand-left-outline" />
        <Bubble bottom={180} left={80} icon="medkit-outline" />
        <Bubble bottom={140} right={110} icon="heart-outline" />
      </View>

      {/* Use only top inset to avoid bottom white strip on Android */}
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.center}>
          <LinearGradient
            colors={["rgba(255,255,255,0.85)", "rgba(255,255,255,0.65)"]}
            style={[
              styles.card,
              {
                width: isNarrow ? "92%" : 500,
                minHeight: isNarrow ? 420 : 480,
                paddingHorizontal: isNarrow ? 18 : 34,
                paddingTop: isNarrow ? 28 : 36,
              },
            ]}
          >
            {/* Logo */}
            <Image
              source={require("@/assets/images/AdaptIT-Logo-1.png")}
              style={{ width: 120, height: 65, marginBottom: 15 }}
              resizeMode="contain"
            />

            <ThemedText type="subtitle" style={[styles.title, { textAlign: "center" }]}>
              Welcome back to AdaptIT
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={[styles.sub, { marginBottom: 22 }]}>
              Sign in to your account
            </ThemedText>

            {/* Username */}
            <View style={styles.fieldRow}>
              <Ionicons
                name="person-outline"
                size={20}
                color={Colors[colorScheme ?? "light"].primary}
                style={styles.leadingIcon}
              />
              <ThemedTextInput
                value={username}
                onChangeText={setUsername}
                placeholder="Email Address"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.fieldInput}
              />
            </View>

            {/* Password */}
            <View style={[styles.fieldRow, { marginTop: 16 }]}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={Colors[colorScheme ?? "light"].primary}
                style={styles.leadingIcon}
              />
              <ThemedTextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry={!showPass}
                style={styles.fieldInput}
              />
              {/* <Ionicons
                name={showPass ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#6b7280"
                style={styles.trailingIcon}
                onPress={() => setShowPass((v) => !v)}
              /> */}
            </View>

         <ThemedButton type="positive" size="medium" disabled={!canSubmit || busy} onPress={handleLogin} style={styles.loginBtn}>
  {busy ? "Logging in..." : "Log In"}
</ThemedButton>
          </LinearGradient>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

/** Bubble */
function Bubble({
  top,
  bottom,
  left,
  right,
  icon,
}: {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  icon: string;
}) {
  return (
    <View style={[styles.bubble, { top, bottom, left, right }]}>
      <Ionicons name={icon as any} size={26} color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  // Full-bleed bg + fallback color eliminates white strip on bottom
  bg: { flex: 1, backgroundColor: "#8FB7EA" },
  safe: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  bubbles: { position: "absolute", inset: 0 },

  bubble: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.25)",
    ...Platform.select({
      web: { boxShadow: "0px 8px 20px rgba(0,0,0,0.1)" },
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
      },
      android: { elevation: 5 },
    }),
  },

  card: {
    alignItems: "center",
    borderRadius: 18,
    paddingBottom: 26,
    borderWidth: Platform.OS === "web" ? 0.6 : 0.4,
    borderColor: "rgba(255,255,255,0.55)",
    ...Platform.select({
      web: { boxShadow: "0px 12px 30px rgba(0,0,0,0.18)" },
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 22 },
        shadowOpacity: 0.15,
        shadowRadius: 26,
      },
      android: { elevation: 8 },
    }),
  },

  title: { letterSpacing: 0.2 },
  sub: { opacity: 0.85 },

  /** Input rows with perfectly centered icons */
  fieldRow: {
    width: "100%",
    height: 46,
    justifyContent: "center",
    position: "relative",
  },
  fieldInput: {
    width: "100%",
    height: 46,
    paddingLeft: 38,   // space for left icon
    paddingRight: 42,  // space for right icon
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.2)",
  },
  leadingIcon: {
    position: "absolute",
    left: 8,
    top: "50%",
    transform: [{ translateY: -10 }], // half of icon size (20/2)
    zIndex: 2,
  },
  trailingIcon: {
    position: "absolute",
    right: 8,
    top: "50%",
    transform: [{ translateY: -10 }],
    zIndex: 2,
  },

  loginBtn: {
    width: "100%",
    height: 48,
    borderRadius: 28,
    marginTop: 22,
  },
});
