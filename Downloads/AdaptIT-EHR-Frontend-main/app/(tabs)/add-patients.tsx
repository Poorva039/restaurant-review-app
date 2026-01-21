// app/patients/add-patients.tsx
import { FontAwesome5 } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Pressable,
  DeviceEventEmitter,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import patientsSeed from "@/assets/data/patients.json";

/* ---------- Shared types & constants ---------- */

type Country = {
  code: string;
  dialCode: string;
  flag: string;
  label: string;
};

const COUNTRIES: Country[] = [
  { code: "CA", dialCode: "+1", flag: "https://flagcdn.com/w20/ca.png", label: "Canada (+1)" },
  { code: "US", dialCode: "+1", flag: "https://flagcdn.com/w20/us.png", label: "United States (+1)" },
  { code: "GB", dialCode: "+44", flag: "https://flagcdn.com/w20/gb.png", label: "United Kingdom (+44)" },
  { code: "IN", dialCode: "+91", flag: "https://flagcdn.com/w20/in.png", label: "India (+91)" },
  { code: "AU", dialCode: "+61", flag: "https://flagcdn.com/w20/au.png", label: "Australia (+61)" },
  { code: "DE", dialCode: "+49", flag: "https://flagcdn.com/w20/de.png", label: "Germany (+49)" },
  { code: "FR", dialCode: "+33", flag: "https://flagcdn.com/w20/fr.png", label: "France (+33)" },
  { code: "SG", dialCode: "+65", flag: "https://flagcdn.com/w20/sg.png", label: "Singapore (+65)" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const PLACEHOLDER_COLOR = "#A0AEC0";
const BORDER_COLOR = "#9CC5FF";

const { width: screenWidth } = Dimensions.get("window");
const isMobile = screenWidth < 768;

const STORE_PATH = `${FileSystem.documentDirectory || ""}patients.json`;

type Patient = {
  id: number | string;
  name: string;
  clinic: string;
  email: string;
  mobile: string;
  registeredOn: string;
  active: boolean;

  dob?: string;
  bloodGroup?: string;
  gender?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  patModWebmaster?: string;
  patModAdmin2?: string;
  avatarUri?: string;
};

/* ---------- Reusable PhoneInput ---------- */

type PhoneInputProps = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  selectedCountry: Country;
  onSelectCountry: (country: Country) => void;
  isDropdownOpen: boolean;
  onToggleDropdown: () => void;
};

const PhoneInput: React.FC<PhoneInputProps> = ({
  label,
  value,
  onChangeText,
  selectedCountry,
  onSelectCountry,
  isDropdownOpen,
  onToggleDropdown,
}) => (
  <View style={[{ marginBottom: 12 }, isDropdownOpen && { zIndex: 9999 }]}>
    {label && <Text style={styles.label}>{label}</Text>}

    <View style={styles.phoneContainer}>
      <View style={styles.dropdownWrapper}>
        <TouchableOpacity
          style={styles.flagBox}
          onPress={onToggleDropdown}
          activeOpacity={0.85}
        >
          <Image
            source={{ uri: selectedCountry.flag }}
            style={{ width: 20, height: 14 }}
          />
          <View style={{ marginLeft: 6 }}>
            <Text style={styles.countryCodeLabel}>Country code</Text>
            <Text style={styles.countryCode}>{selectedCountry.dialCode}</Text>
          </View>
          <FontAwesome5
            name={isDropdownOpen ? "chevron-up" : "chevron-down"}
            size={10}
            color="#1E3A8A"
            style={{ marginLeft: 4 }}
          />
        </TouchableOpacity>

        {isDropdownOpen && (
          <View style={styles.countryDropdown}>
            <ScrollView
              style={styles.dropdownScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              {COUNTRIES.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  style={styles.countryItem}
                  onPress={() => {
                    onSelectCountry(c);
                    onToggleDropdown();
                  }}
                >
                  <Image
                    source={{ uri: c.flag }}
                    style={{ width: 20, height: 14, marginRight: 8 }}
                  />
                  <Text style={styles.countryItemText}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <TextInput
        style={styles.phoneInput}
        value={value}
        onChangeText={onChangeText}
        placeholder="Phone number"
        placeholderTextColor={PLACEHOLDER_COLOR}
        keyboardType="phone-pad"
      />
    </View>
  </View>
);

/* ---------- Screen ---------- */

export default function AddPatientScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!id;

  // basic
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | null>(null);

  // other
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [countryName, setCountryName] = useState("");
  const [postalCode, setPostalCode] = useState("");

  // extra
  const [patModWebmaster, setPatModWebmaster] = useState("");
  const [patModAdmin2, setPatModAdmin2] = useState("");

  // record details (table fields)
  const [patientIdInput, setPatientIdInput] = useState<string>("");
  const [clinic, setClinic] = useState<string>("AdaptIT Sample Clinic 1");
  const [registeredOn, setRegisteredOn] = useState<string>("");
  const [active, setActive] = useState<boolean>(true);

  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  const [openPhoneDropdown, setOpenPhoneDropdown] = useState(false);
  const [bloodDropdownOpen, setBloodDropdownOpen] = useState(false);

  /* ---------- Load existing patient when editing ---------- */
  useEffect(() => {
    if (!isEditing || !FileSystem.documentDirectory) return;

    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        let list: Patient[] = [];

        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) list = parsed as Patient[];
        } else if (Array.isArray(patientsSeed)) {
          list = patientsSeed as Patient[];
        }

        const p: Patient | undefined = list.find(
          (x: any) => String(x.id) === String(id)
        );
        if (!p) return;

        const [fName = "", ...rest] = (p.name || "").split(" ");
        const lName = rest.join(" ");

        setFirstName(fName);
        setLastName(lName);
        setEmail(p.email || "");
        setDob(p.dob || "");
        setBloodGroup(p.bloodGroup || "");
        setGender(
          p.gender === "Male" || p.gender === "Female" || p.gender === "Other"
            ? (p.gender as any)
            : null
        );
        setAddress(p.address || "");
        setCity(p.city || "");
        setCountryName(p.country || "");
        setPostalCode(p.postalCode || "");
        setPatModWebmaster(p.patModWebmaster || "");
        setPatModAdmin2(p.patModAdmin2 || "");
        setAvatarUri(p.avatarUri || null);

        setPatientIdInput(String(p.id ?? ""));
        setClinic(p.clinic || "AdaptIT Sample Clinic 1");
        setRegisteredOn(p.registeredOn || "");
        setActive(typeof p.active === "boolean" ? p.active : true);

        if (p.mobile) {
          const match = p.mobile.match(/^\+[\d]+/);
          const dial = match ? match[0] : "";
          const found = COUNTRIES.find((c) => c.dialCode === dial);
          if (found) setSelectedCountry(found);
          setPhone(p.mobile.replace(/^\+[\d]+\s*/, ""));
        }
      } catch (e) {
        console.log("Failed to load patient:", e);
      }
    })();
  }, [id, isEditing]);

  const closeAllDropdowns = () => {
    setOpenPhoneDropdown(false);
    setBloodDropdownOpen(false);
  };

  const handleAvatarUpload = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission required", "Please allow access to your gallery.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });

      if (!result.canceled) setAvatarUri(result.assets[0].uri);
    } catch (e) {
      console.log("Image picker error:", e);
      Alert.alert("Error", "Failed to open image picker.");
    }
  };

  /* ---------- SAVE ---------- */

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      Alert.alert(
        "Missing fields",
        "First name, last name, email and contact no. are required."
      );
      return;
    }

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const mobileCombined = `${selectedCountry.dialCode} ${phone.trim()}`;
      const today = new Date().toISOString().slice(0, 10);

      let list: Patient[] = [];

      // Load existing list: file -> seed -> empty
      if (FileSystem.documentDirectory) {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) list = parsed as Patient[];
        } else if (Array.isArray(patientsSeed)) {
          list = patientsSeed as Patient[];
        }
      }

      if (isEditing) {
        const existing = list.find((p) => String(p.id) === String(id));

        const existingRegistered =
          registeredOn.trim() ||
          existing?.registeredOn ||
          today;

        const existingClinic =
          clinic.trim() ||
          existing?.clinic ||
          "AdaptIT Sample Clinic 1";

        const idValue =
          patientIdInput.trim().length > 0
            ? patientIdInput.trim()
            : existing?.id ?? id ?? "";

        const activeValue =
          typeof active === "boolean"
            ? active
            : typeof existing?.active === "boolean"
            ? existing.active
            : true;

        list = list.map((p) =>
          String(p.id) === String(id)
            ? {
                ...p,
                // fields required by patients.tsx table:
                id: idValue,
                name: fullName,
                clinic: existingClinic,
                email: email.trim(),
                mobile: mobileCombined,
                registeredOn: existingRegistered,
                active: activeValue,
                // extra fields:
                dob,
                bloodGroup,
                gender: gender || "",
                address,
                city,
                country: countryName,
                postalCode,
                patModWebmaster,
                patModAdmin2,
                avatarUri: avatarUri || undefined,
              }
            : p
        );
      } else {
        // Create new row
        let nextId =
          list.length > 0
            ? list.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1
            : 1;

        if (patientIdInput.trim().length > 0) {
          const numeric = Number(patientIdInput.trim());
          if (!Number.isNaN(numeric)) nextId = numeric;
        }

        const newPatient: Patient = {
          id: nextId,
          name: fullName,
          clinic: clinic.trim() || "AdaptIT Sample Clinic 1",
          email: email.trim(),
          mobile: mobileCombined,
          registeredOn: registeredOn.trim() || today,
          active,
          dob,
          bloodGroup,
          gender: gender || "",
          address,
          city,
          country: countryName,
          postalCode,
          patModWebmaster,
          patModAdmin2,
          avatarUri: avatarUri || undefined,
        };

        list.push(newPatient);
      }

      // Write to file and notify patients.tsx
      if (FileSystem.documentDirectory) {
        await FileSystem.writeAsStringAsync(
          STORE_PATH,
          JSON.stringify(list, null, 2)
        );
      }

      DeviceEventEmitter.emit("patientsUpdated", list);

      Alert.alert("Success", isEditing ? "Patient updated." : "Patient added.", [
        {
          text: "OK",
          onPress: () => router.push("/patients"),
        },
      ]);
    } catch (e) {
      console.log("Error saving patient:", e);
      Alert.alert("Error", "Failed to save patient.");
    }
  };

  const handleCancel = () => {
    router.push("/patients");
  };

  /* ---------- UI ---------- */

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContentContainer}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      onTouchStart={closeAllDropdowns}
    >
      <View style={styles.contentContainer}>
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>
            {isEditing ? "Edit patient" : "Add patient"}
          </Text>
          <Pressable style={styles.backBtn} onPress={handleCancel}>
            <FontAwesome5 name="angle-double-left" size={14} color="#fff" />
            <Text style={styles.backBtnText}>Back</Text>
          </Pressable>
        </View>

        {/* Card */}
        <View style={styles.card}>
          {/* Basic details */}
          <Text style={styles.sectionTitle}>Basic details</Text>

          <View style={[styles.rowTop, isMobile && styles.col]}>
            {/* form */}
            <View style={[styles.leftForm, isMobile && styles.full]}>
              <View style={[styles.row, isMobile && styles.col]}>
                <View
                  style={[
                    styles.half,
                    isMobile && styles.full,
                    { marginBottom: 12 },
                  ]}
                >
                  <Text style={styles.label}>First Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="Enter first name"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                  />
                </View>
                <View
                  style={[
                    styles.half,
                    isMobile && styles.full,
                    { marginBottom: 12 },
                  ]}
                >
                  <Text style={styles.label}>Last Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="Enter last name"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                  />
                </View>
              </View>

              <View style={[styles.row, isMobile && styles.col]}>
                <View
                  style={[
                    styles.half,
                    isMobile && styles.full,
                    { marginBottom: 12 },
                  ]}
                >
                  <Text style={styles.label}>Email *</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter email"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={[styles.half, isMobile && styles.full]}>
                  <PhoneInput
                    label="Contact no. *"
                    value={phone}
                    onChangeText={setPhone}
                    selectedCountry={selectedCountry}
                    onSelectCountry={setSelectedCountry}
                    isDropdownOpen={openPhoneDropdown}
                    onToggleDropdown={() =>
                      setOpenPhoneDropdown((prev) => !prev)
                    }
                  />
                </View>
              </View>

              <View style={[styles.row, isMobile && styles.col]}>
                <View
                  style={[
                    styles.half,
                    isMobile && styles.full,
                    { marginBottom: 12 },
                  ]}
                >
                  <Text style={styles.label}>DOB.</Text>
                  <TextInput
                    style={styles.input}
                    value={dob}
                    onChangeText={setDob}
                    placeholder="yyyy-mm-dd"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                  />
                </View>

                <View
                  style={[
                    styles.half,
                    isMobile && styles.full,
                    bloodDropdownOpen && { zIndex: 9999 },
                  ]}
                >
                  <Text style={styles.label}>Blood group</Text>

                  <View style={[styles.dropdownField, styles.dropdownWrapper]}>
                    <TouchableOpacity
                      style={styles.dropdownPressable}
                      onPress={() => {
                        setBloodDropdownOpen((v) => !v);
                        setOpenPhoneDropdown(false);
                      }}
                      activeOpacity={0.9}
                    >
                      <Text
                        style={{
                          color: bloodGroup ? "#1E3A8A" : PLACEHOLDER_COLOR,
                          fontSize: 13,
                        }}
                      >
                        {bloodGroup || "-- Select blood group --"}
                      </Text>
                      <FontAwesome5
                        name={
                          bloodDropdownOpen ? "chevron-up" : "chevron-down"
                        }
                        size={12}
                        color="#1E3A8A"
                      />
                    </TouchableOpacity>

                    {bloodDropdownOpen && (
                      <View style={styles.specialtyDropdown}>
                        <ScrollView
                          style={styles.dropdownScroll}
                          nestedScrollEnabled
                          keyboardShouldPersistTaps="handled"
                          showsVerticalScrollIndicator
                        >
                          {BLOOD_GROUPS.map((g) => (
                            <TouchableOpacity
                              key={g}
                              style={styles.specialtyItem}
                              onPress={() => {
                                setBloodGroup(g);
                                setBloodDropdownOpen(false);
                              }}
                            >
                              <Text style={styles.specialtyItemText}>{g}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={styles.label}>Gender *</Text>
                <View style={styles.genderRow}>
                  {["Male", "Female", "Other"].map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={styles.radioGroup}
                      onPress={() =>
                        setGender(g as "Male" | "Female" | "Other")
                      }
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          gender === g && styles.radioActive,
                        ]}
                      />
                      <Text style={styles.radioText}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* avatar */}
            <View
              style={[
                styles.rightImageContainer,
                isMobile && { alignSelf: "center", marginTop: 24 },
              ]}
            >
              <View style={styles.imageWrapper}>
                <View style={styles.avatarOuterCircle}>
                  <Image
                    source={
                      avatarUri
                        ? { uri: avatarUri }
                        : require("@/assets/images/image-upload.jpg")
                    }
                    style={styles.avatarImage}
                  />
                </View>
                <TouchableOpacity
                  style={styles.editIcon}
                  onPress={handleAvatarUpload}
                >
                  <FontAwesome5 name="pen" size={12} color="#1E3A8A" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Other details */}
          <View style={styles.sectionDivider} />
          <Text style={styles.sectionTitle}>Other details</Text>

          <View style={[styles.row, isMobile && styles.col]}>
            <View style={[styles.full, { marginBottom: 12 }]}>
              <Text style={styles.label}>Address</Text>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Enter address"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          <View style={[styles.row, isMobile && styles.col]}>
            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>City</Text>
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="Enter city"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>Country</Text>
              <TextInput
                style={styles.input}
                value={countryName}
                onChangeText={setCountryName}
                placeholder="Enter country"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>Postal code</Text>
              <TextInput
                style={styles.input}
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="Enter pin code"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          {/* Extra detail */}
          <View style={styles.sectionDivider} />
          <Text style={styles.sectionTitle}>Extra detail</Text>

          <View style={[styles.row, isMobile && styles.col]}>
            <View
              style={[
                styles.half,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>PAT MOD From Webmaster</Text>
              <TextInput
                style={styles.input}
                value={patModWebmaster}
                onChangeText={setPatModWebmaster}
                placeholder=""
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View
              style={[
                styles.half,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>PAT MOD From Admin2</Text>
              <TextInput
                style={styles.input}
                value={patModAdmin2}
                onChangeText={setPatModAdmin2}
                placeholder=""
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          {/* Record details */}
          <View style={styles.sectionDivider} />
          <Text style={styles.sectionTitle}>Record details</Text>

          <View style={[styles.row, isMobile && styles.col]}>
            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>ID</Text>
              <TextInput
                style={styles.input}
                value={patientIdInput}
                onChangeText={setPatientIdInput}
                placeholder="Auto / custom ID"
                placeholderTextColor={PLACEHOLDER_COLOR}
                keyboardType="numeric"
              />
            </View>

            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>Clinic</Text>
              <TextInput
                style={styles.input}
                value={clinic}
                onChangeText={setClinic}
                placeholder="Enter clinic"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>

            <View
              style={[
                styles.third,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>Registered on</Text>
              <TextInput
                style={styles.input}
                value={registeredOn}
                onChangeText={setRegisteredOn}
                placeholder="yyyy-mm-dd"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          <View style={{ marginBottom: 12 }}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              <Pressable
                style={[
                  styles.statusPill,
                  active && styles.statusPillActive,
                ]}
                onPress={() => setActive(true)}
              >
                <Text
                  style={[
                    styles.statusText,
                    active && styles.statusTextActive,
                  ]}
                >
                  Active
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.statusPill,
                  !active && styles.statusPillActive,
                ]}
                onPress={() => setActive(false)}
              >
                <Text
                  style={[
                    styles.statusText,
                    !active && styles.statusTextActive,
                  ]}
                >
                  Inactive
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Buttons */}
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <FontAwesome5 name="save" size={14} color="#fff" />
              <Text style={styles.saveText}> Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/* --------------------------- Styles --------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EEF4FB",
  },
  scrollContentContainer: {
    flexGrow: 1,
  },
  contentContainer: {
    paddingHorizontal: 15,
    paddingTop: Platform.OS === "ios" ? 40 : 16,
    paddingBottom: 32,
    alignItems: "center",
  },
  titleRow: {
    width: "100%",
    maxWidth: 1200,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E3A8A",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#27354A",
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  backBtnText: {
    color: "#fff",
    marginLeft: 6,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 24,
    width: "100%",
    maxWidth: 1200,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: "visible",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 16,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "#E5E9F0",
    marginVertical: 18,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 24,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
  },
  col: {
    flexDirection: "column",
  },
  leftForm: { flex: 2, minWidth: 0 },
  rightImageContainer: {
    flex: 1,
    minWidth: 260,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  half: { flexBasis: "47%", flexGrow: 0 },
  third: { flexBasis: "30%", flexGrow: 0 },
  full: { width: "100%" },
  label: {
    fontSize: 12,
    color: "#1E3A8A",
    fontWeight: "600",
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    paddingVertical: Platform.OS === "ios" ? 10 : 7,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
    fontSize: 13,
    color: "#333",
  },

  /* phone input */
  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
  },
  dropdownWrapper: {
    position: "relative",
    zIndex: 40,
  },
  flagBox: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
    marginRight: 8,
    borderRightWidth: 1,
    borderColor: BORDER_COLOR,
  },
  countryCodeLabel: {
    fontSize: 9,
    color: "#64748B",
  },
  countryCode: {
    color: "#1E3A8A",
    fontWeight: "600",
    fontSize: 12,
  },
  phoneInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    paddingVertical: 8,
  },
  countryDropdown: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 9999,
    ...Platform.select({
      web: { zIndex: 9999 } as any,
    }),
  },
  dropdownScroll: {
    maxHeight: 220,
    backgroundColor: "#fff",
  },
  countryItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#fff",
  },
  countryItemText: {
    fontSize: 12,
    color: "#1E3A8A",
  },

  /* blood dropdown */
  dropdownField: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    backgroundColor: "#fff",
    marginTop: 0,
  },
  dropdownPressable: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  specialtyDropdown: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 9999,
    ...Platform.select({
      web: { zIndex: 9999 } as any,
    }),
  },
  specialtyItem: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },
  specialtyItemText: {
    fontSize: 13,
    color: "#1E3A8A",
  },

  /* avatar */
  imageWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOuterCircle: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: "#EDF3FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#E0E8F8",
  },
  editIcon: {
    position: "absolute",
    top: 38,
    right: 40,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 6,
    borderWidth: 1,
    borderColor: "#D0D8EA",
    elevation: 4,
    ...Platform.select({
      web: { boxShadow: "0 4px 10px rgba(0,0,0,0.1)" } as any,
    }),
  },

  genderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 6,
  },
  radioGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  radioCircle: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#1E3A8A",
  },
  radioActive: { backgroundColor: "#1E3A8A" },
  radioText: { color: "#1E3A8A", fontSize: 13 },

  statusRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#fff",
  },
  statusPillActive: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  statusText: {
    fontSize: 13,
    color: "#1E3A8A",
    fontWeight: "500",
  },
  statusTextActive: {
    color: "#fff",
  },

  footerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 22,
    gap: 14,
  },
  cancelBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#fff",
  },
  cancelText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "500",
  },
  saveBtn: {
    flexDirection: "row",
    backgroundColor: "#27354A",
    borderRadius: 25,
    paddingHorizontal: 28,
    paddingVertical: 10,
    alignItems: "center",
  },
  saveText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 8,
    fontSize: 13,
  },
});
