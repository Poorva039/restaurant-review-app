// app/(tabs)/add-doctors.tsx
import React, { useEffect, useMemo, useState } from "react";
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
  Animated,
  Easing,
  TouchableWithoutFeedback,
} from "react-native";
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useClinicData } from "@/context/ClinicDataContext";
import type { Doctor } from "./doctors";

const BORDER_COLOR = "#9CC5FF"; // sky blue
const FOCUS_COLOR = "#3182CE"; // dark sky blue
const PLACEHOLDER_COLOR = "#A0AEC0";
const STORE_PATH = `${FileSystem.documentDirectory}doctors.json`;

/* ------------------------------------------------------------------ */
/*  COUNTRY LIST + SPECIALTIES                                        */
/* ------------------------------------------------------------------ */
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
const SPECIALTIES = [
  "Allergy And Immunology",
  "Dermatology",
  "Family Medicine",
  "Neurology",
];
const YEARS = Array.from({ length: 50 }, (_, i) => `${2025 - i}`);

/* ------------------------------------------------------------------ */
/*  PHONE INPUT COMPONENT                                             */
/* ------------------------------------------------------------------ */
const PhoneInput = ({
  label,
  value,
  onChangeText,
  selectedCountry,
  onSelectCountry,
  isDropdownOpen,
  onToggleDropdown,
}: {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  selectedCountry: Country;
  onSelectCountry: (country: Country) => void;
  isDropdownOpen: boolean;
  onToggleDropdown: () => void;
}) => {
  const fadeAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    if (isDropdownOpen) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 150,
        easing: Easing.ease,
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [isDropdownOpen]);

  return (
    <View style={[{ marginBottom: 14 }, isDropdownOpen && { zIndex: 9999 }]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.phoneContainer}>
        {/* Country Code Dropdown */}
        <View style={styles.dropdownWrapper}>
          <TouchableOpacity
            style={styles.flagBox}
            onPress={onToggleDropdown}
            activeOpacity={0.8}
          >
            <Image source={{ uri: selectedCountry.flag }} style={{ width: 20, height: 14 }} />
            <Text style={styles.countryCode}>{selectedCountry.dialCode}</Text>
            <FontAwesome5
              name={isDropdownOpen ? "chevron-up" : "chevron-down"}
              size={10}
              color="#1E3A8A"
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>

          {isDropdownOpen && (
            <Animated.View style={[styles.countryDropdown, { opacity: fadeAnim }]}>
              <ScrollView
                style={styles.dropdownScroll}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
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
            </Animated.View>
          )}
        </View>

        {/* Phone Input */}
        <TextInput
          style={styles.phoneInput}
          value={value}
          onChangeText={onChangeText}
          placeholder="Phone number"
          placeholderTextColor={PLACEHOLDER_COLOR}
          keyboardType="phone-pad"
        />
        {!!value && (
          <TouchableOpacity
            onPress={() => onChangeText("")}
            style={{ paddingHorizontal: 4, paddingVertical: 6 }}
          >
            <FontAwesome5 name="times" size={12} color="#A0AEC0" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

/* ------------------------------------------------------------------ */
/*  MAIN COMPONENT START                                              */
/* ------------------------------------------------------------------ */
export default function AddDoctorsScreen() {
  const router = useRouter();
  const screenWidth = Dimensions.get("window").width;
  const isMobile = screenWidth < 768; // tighter breakpoint for phones

  const [focusField, setFocusField] = useState<string | null>(null);

  // dropdown state
  const [openPhoneDropdown, setOpenPhoneDropdown] = useState(false);
  const [specialtyOpen, setSpecialtyOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const closeAllDropdowns = () => {
    setOpenPhoneDropdown(false);
    setSpecialtyOpen(false);
    setStatusOpen(false);
  };

  // form states
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [experience, setExperience] = useState("0");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);

  // additional states (for original Part 2)
  const [signatureText, setSignatureText] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [postal, setPostal] = useState("");
  const [qualifications, setQualifications] = useState<any[]>([]);
  const [qualFormVisible, setQualFormVisible] = useState(false);
  const [qualDegree, setQualDegree] = useState("");
  const [qualUniversity, setQualUniversity] = useState("");
  const [qualYear, setQualYear] = useState("");
  const [docModWeb, setDocModWeb] = useState("");
  const [docModAdmin2, setDocModAdmin2] = useState("");

  const handleImageUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission required", "Please allow access to your gallery.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });
      if (!result.canceled) setImageUri(result.assets[0].uri);
    } catch {
      Alert.alert("Error", "Failed to open image picker.");
    }
  };

  const handleSaveDoctor = () => {
    Alert.alert("Success", "Doctor details saved!");
  };

  return (
    <TouchableWithoutFeedback onPress={closeAllDropdowns}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, isMobile && styles.scrollContentMobile]}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
          <Text style={styles.pageTitle}>Add Doctor</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.push("/doctors")}>
            <Ionicons name="chevron-back" size={16} color="#fff" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, isMobile && styles.cardMobile]}>
          {/* ------------------------------------------------------------------ */}
          {/* BASIC DETAILS SECTION                                             */}
          {/* ------------------------------------------------------------------ */}
          <Text style={styles.sectionTitle}>Basic Details</Text>

          <View
            style={[
              styles.row,
              styles.rowSpace,
              isMobile && styles.rowMobile, // stack on mobile
            ]}
          >
            {/* Column 1 */}
            <View style={[styles.column, isMobile && styles.columnMobile]}>
              <Text style={styles.label}>First Name *</Text>
              <TextInput
                style={[
                  styles.input,
                  focusField === "first" && { borderColor: FOCUS_COLOR },
                ]}
                onFocus={() => setFocusField("first")}
                onBlur={() => setFocusField(null)}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Enter first name"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />

              <PhoneInput
                label="Contact No *"
                value={phone}
                onChangeText={setPhone}
                selectedCountry={selectedCountry}
                onSelectCountry={setSelectedCountry}
                isDropdownOpen={openPhoneDropdown}
                onToggleDropdown={() => {
                  closeAllDropdowns();
                  setOpenPhoneDropdown(!openPhoneDropdown);
                }}
              />

              <View style={{ zIndex: specialtyOpen ? 9999 : 0 }}>
                <Text style={styles.label}>Specialization *</Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownPressable,
                    { borderColor: specialtyOpen ? FOCUS_COLOR : BORDER_COLOR },
                  ]}
                  activeOpacity={0.9}
                  onPress={() => {
                    closeAllDropdowns();
                    setSpecialtyOpen(!specialtyOpen);
                  }}
                >
                  <Text style={styles.dropdownValue}>{specialty}</Text>
                  <FontAwesome5
                    name={specialtyOpen ? "chevron-up" : "chevron-down"}
                    size={12}
                    color="#1E3A8A"
                  />
                </TouchableOpacity>
                {specialtyOpen && (
                  <Animated.View style={styles.dropdownBox}>
                    <ScrollView style={styles.dropdownScroll}>
                      {SPECIALTIES.map((s) => (
                        <TouchableOpacity
                          key={s}
                          style={styles.dropdownItem}
                          onPress={() => {
                            setSpecialty(s);
                            setSpecialtyOpen(false);
                          }}
                        >
                          <Text style={styles.dropdownItemText}>{s}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </Animated.View>
                )}
              </View>

              <Text style={styles.label}>Gender *</Text>
              <View style={styles.genderRow}>
                {["Male", "Female", "Other"].map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={styles.radioGroup}
                    onPress={() => setGender(g as any)}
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

            {/* Column 2 */}
            <View style={[styles.column, isMobile && styles.columnMobile]}>
              <Text style={styles.label}>Last Name *</Text>
              <TextInput
                style={[
                  styles.input,
                  focusField === "last" && { borderColor: FOCUS_COLOR },
                ]}
                onFocus={() => setFocusField("last")}
                onBlur={() => setFocusField(null)}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Enter last name"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />

              <Text style={styles.label}>DOB</Text>
              <TextInput
                style={[
                  styles.input,
                  focusField === "dob" && { borderColor: FOCUS_COLOR },
                ]}
                onFocus={() => setFocusField("dob")}
                onBlur={() => setFocusField(null)}
                value={dob}
                onChangeText={setDob}
                placeholder="yyyy-mm-dd"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />

              <Text style={styles.label}>Experience (Years)</Text>
              <TextInput
                style={[
                  styles.input,
                  focusField === "exp" && { borderColor: FOCUS_COLOR },
                ]}
                onFocus={() => setFocusField("exp")}
                onBlur={() => setFocusField(null)}
                value={experience}
                onChangeText={setExperience}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />

              <View style={{ zIndex: statusOpen ? 9999 : 0 }}>
                <Text style={styles.label}>Status *</Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownPressable,
                    { borderColor: statusOpen ? FOCUS_COLOR : BORDER_COLOR },
                  ]}
                  activeOpacity={0.9}
                  onPress={() => {
                    closeAllDropdowns();
                    setStatusOpen(!statusOpen);
                  }}
                >
                  <Text style={styles.dropdownValue}>{status}</Text>
                  <FontAwesome5
                    name={statusOpen ? "chevron-up" : "chevron-down"}
                    size={12}
                    color="#1E3A8A"
                  />
                </TouchableOpacity>
                {statusOpen && (
                  <Animated.View style={styles.dropdownBox}>
                    {(["Active", "Inactive"] as const).map((s) => (
                      <TouchableOpacity
                        key={s}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setStatus(s);
                          setStatusOpen(false);
                        }}
                      >
                        <Text style={styles.dropdownItemText}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </Animated.View>
                )}
              </View>
            </View>

            {/* Column 3 (Email + Image) */}
            <View
              style={[
                styles.column,
                styles.columnImage,
                isMobile && styles.columnMobileImage,
              ]}
            >
              <Text style={styles.label}>Email *</Text>
              <TextInput
                style={[
                  styles.input,
                  { width: "100%" },
                  focusField === "email" && { borderColor: FOCUS_COLOR },
                ]}
                onFocus={() => setFocusField("email")}
                onBlur={() => setFocusField(null)}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter email"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />

              <View style={[styles.imageWrapperLarge, isMobile && styles.imageWrapperMobile]}>
                <Image
                  source={
                    imageUri
                      ? { uri: imageUri }
                      : require("@/assets/images/image-upload.jpg")
                  }
                  style={[
                    styles.imageLarge,
                    isMobile && styles.imageLargeMobile,
                  ]}
                />
                <TouchableOpacity
                  style={styles.editIconRound}
                  onPress={handleImageUpload}
                >
                  <FontAwesome5 name="pen" size={12} color="#1E3A8A" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* SIGNATURE SECTION                                                  */}
          {/* ------------------------------------------------------------------ */}
          <Text style={[styles.label, { marginTop: 18 }]}>Signature</Text>
          <View style={styles.signatureBox}>
            <TextInput
              style={styles.signatureInput}
              value={signatureText}
              onChangeText={setSignatureText}
              multiline
              placeholder=""
              placeholderTextColor={PLACEHOLDER_COLOR}
            />
          </View>
          <View style={styles.signatureButtonsRow}>
            <TouchableOpacity style={styles.undoBtn} onPress={() => setSignatureText("")}>
              <Text style={styles.undoText}>Undo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.clearBtn} onPress={() => setSignatureText("")}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* DESCRIPTION SECTION                                                */}
          {/* ------------------------------------------------------------------ */}
          <Text style={[styles.sectionTitle, { marginTop: 26 }]}>Description</Text>
          <View style={styles.richTextBox}>
            <View style={styles.richToolbar} />
            <TextInput
              style={styles.richInput}
              multiline
              value={description}
              onChangeText={setDescription}
              placeholder=""
              placeholderTextColor={PLACEHOLDER_COLOR}
            />
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* ADDRESS DETAILS                                                    */}
          {/* ------------------------------------------------------------------ */}
          <Text style={[styles.sectionTitle, { marginTop: 26 }]}>Address details</Text>
          <View style={[styles.row, styles.rowSpace, isMobile && styles.rowMobile]}>
            <View style={[styles.full, { marginBottom: 10 }]}>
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
          <View style={[styles.row, styles.rowSpace, isMobile && styles.rowMobile]}>
            <View style={[styles.third, isMobile && styles.full]}>
              <Text style={styles.label}>Country</Text>
              <TextInput
                style={styles.input}
                value={country}
                onChangeText={setCountry}
                placeholder="Enter country"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View style={[styles.third, isMobile && styles.full]}>
              <Text style={styles.label}>City</Text>
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="Enter city"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View style={[styles.third, isMobile && styles.full]}>
              <Text style={styles.label}>Postal code</Text>
              <TextInput
                style={styles.input}
                value={postal}
                onChangeText={setPostal}
                placeholder="Enter pin code"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* QUALIFICATION SECTION                                              */}
          {/* ------------------------------------------------------------------ */}
          <Text style={[styles.sectionTitle, { marginTop: 26 }]}>Add Qualification</Text>
          {!qualFormVisible && (
            <View style={{ alignItems: "flex-end", marginBottom: 14 }}>
              <TouchableOpacity
                style={styles.addQualBtn}
                onPress={() => setQualFormVisible(true)}
              >
                <FontAwesome5 name="plus" size={12} color="#fff" />
                <Text style={styles.addQualText}> Add Qualification</Text>
              </TouchableOpacity>
            </View>
          )}

          {qualFormVisible && (
            <>
              <View style={[styles.row, styles.rowSpace, isMobile && styles.rowMobile]}>
                <View style={[styles.third, isMobile && styles.full]}>
                  <Text style={styles.label}>Degree *</Text>
                  <TextInput
                    style={styles.input}
                    value={qualDegree}
                    onChangeText={setQualDegree}
                    placeholder="Enter degree"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                  />
                </View>
                <View style={[styles.third, isMobile && styles.full]}>
                  <Text style={styles.label}>University *</Text>
                  <TextInput
                    style={styles.input}
                    value={qualUniversity}
                    onChangeText={setQualUniversity}
                    placeholder="Enter university name"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                  />
                </View>
                <View style={[styles.third, isMobile && styles.full]}>
                  <Text style={styles.label}>Year *</Text>
                  <View style={styles.dropdownField}>
                    <TouchableOpacity
                      style={styles.dropdownPressable}
                      activeOpacity={0.9}
                      onPress={() => {
                        // simple cycle through YEARS for now
                        const idx = Math.max(
                          0,
                          YEARS.findIndex((y) => y === qualYear)
                        );
                        const next = YEARS[(idx + 1) % YEARS.length];
                        setQualYear(next);
                      }}
                    >
                      <Text style={styles.dropdownValue}>
                        {qualYear || "Tap to cycle year"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.qualActionsRow}>
                <TouchableOpacity
                  style={styles.saveQualBtn}
                  onPress={() => {
                    if (!qualDegree || !qualUniversity || !qualYear) {
                      Alert.alert("Missing fields", "Please fill all qualification fields.");
                      return;
                    }
                    setQualifications((prev) => [
                      ...prev,
                      {
                        id: Date.now(),
                        degree: qualDegree,
                        university: qualUniversity,
                        year: qualYear,
                      },
                    ]);
                    setQualDegree("");
                    setQualUniversity("");
                    setQualYear("");
                    setQualFormVisible(false);
                  }}
                >
                  <FontAwesome5 name="save" size={12} color="#fff" />
                  <Text style={styles.saveQualText}> Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelQualBtn}
                  onPress={() => setQualFormVisible(false)}
                >
                  <Text style={styles.cancelQualText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={styles.qualTable}>
            <View style={styles.qualHeaderRow}>
              <Text style={[styles.qualHeaderCell, { flex: 0.5 }]}>SR NO</Text>
              <Text style={styles.qualHeaderCell}>DEGREE</Text>
              <Text style={styles.qualHeaderCell}>COLLEGE/UNIVERSITY</Text>
              <Text style={[styles.qualHeaderCell, { flex: 0.8 }]}>YEAR</Text>
              <Text style={[styles.qualHeaderCell, { flex: 0.7 }]}>ACTION</Text>
            </View>
            {qualifications.length === 0 ? (
              <View style={styles.qualEmptyRow}>
                <Text style={styles.qualEmptyText}>No records found</Text>
              </View>
            ) : (
              qualifications.map((q, idx) => (
                <View key={q.id} style={styles.qualRow}>
                  <Text style={[styles.qualCell, { flex: 0.5 }]}>{idx + 1}</Text>
                  <Text style={styles.qualCell}>{q.degree}</Text>
                  <Text style={styles.qualCell}>{q.university}</Text>
                  <Text style={[styles.qualCell, { flex: 0.8 }]}>{q.year}</Text>
                  <View
                    style={[
                      styles.qualCell,
                      { flex: 0.7, flexDirection: "row", justifyContent: "center" },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.deleteQualBtn}
                      onPress={() =>
                        setQualifications((prev) => prev.filter((x) => x.id !== q.id))
                      }
                    >
                      <FontAwesome5 name="trash" size={10} color="#E11D48" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* OTHER DETAILS                                                      */}
          {/* ------------------------------------------------------------------ */}
          <Text style={[styles.sectionTitle, { marginTop: 26 }]}>Other detail</Text>
          <View style={[styles.row, styles.rowSpace, isMobile && styles.rowMobile]}>
            <View style={[styles.half, isMobile && styles.full]}>
              <Text style={styles.label}>DOC MOD From Webmaster</Text>
              <TextInput
                style={styles.input}
                value={docModWeb}
                onChangeText={setDocModWeb}
                placeholder=""
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
            <View style={[styles.half, isMobile && styles.full]}>
              <Text style={styles.label}>DOC MOD From Admin2</Text>
              <TextInput
                style={styles.input}
                value={docModAdmin2}
                onChangeText={setDocModAdmin2}
                placeholder=""
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          {/* ------------------------------------------------------------------ */}
          {/* FOOTER BUTTONS                                                     */}
          {/* ------------------------------------------------------------------ */}
          <View style={styles.footerButtonsRow}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveDoctor}>
              <FontAwesome5 name="save" size={14} color="#fff" />
              <Text style={styles.saveBtnText}> Save</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => router.push("/doctors")}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </TouchableWithoutFeedback>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F8FD" },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    alignItems: "center",
  },
  scrollContentMobile: {
    paddingHorizontal: 12,
    paddingBottom: 32,
  },
  headerRow: {
    width: "100%",
    maxWidth: 1200,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerRowMobile: {
    alignItems: "center",
  },
  pageTitle: { fontSize: 16, fontWeight: "700", color: "#1E3A8A" },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#27354A",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 30,
  },
  backText: { color: "#fff", marginLeft: 4, fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 22,
    width: "100%",
    maxWidth: 1200,
    elevation: 2,
  },
  cardMobile: {
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 8,
  },
  row: { flexDirection: "row", flexWrap: "wrap" },
  rowSpace: { justifyContent: "space-between", marginBottom: 10 },
  rowMobile: {
    flexDirection: "column",
  },
  column: { flexBasis: "32%", flexGrow: 0 },
  columnMobile: {
    flexBasis: "100%",
    width: "100%",
    marginBottom: 12,
  },
  columnImage: { alignItems: "center" },
  columnMobileImage: {
    alignItems: "center",
    marginTop: 4,
  },
  label: { fontSize: 11, color: "#1E3A8A", fontWeight: "600", marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 22,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
    fontSize: 13,
    color: "#333",
    marginBottom: 10,
  },
  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 22,
    paddingHorizontal: 8,
    backgroundColor: "#fff",
  },
  dropdownWrapper: {
    justifyContent: "center",
  },
  flagBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRightWidth: 1,
    borderColor: BORDER_COLOR,
    paddingRight: 8,
    marginRight: 8,
  },
  countryCode: { color: "#1E3A8A", fontWeight: "600", fontSize: 13, marginLeft: 5 },
  phoneInput: { flex: 1, fontSize: 13, color: "#333", paddingVertical: 8 },
  countryDropdown: {
    position: "absolute",
    top: 38,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 9999,
  },
  dropdownScroll: { maxHeight: 190, backgroundColor: "#fff" },
  countryItem: { flexDirection: "row", alignItems: "center", padding: 8 },
  countryItemText: { fontSize: 12, color: "#1E3A8A" },
  dropdownPressable: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  dropdownValue: { fontSize: 13, color: "#1E3A8A" },
  dropdownBox: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 9999,
  },
  dropdownItem: { paddingVertical: 8, paddingHorizontal: 12 },
  dropdownItemText: { fontSize: 13, color: "#1E3A8A" },
  genderRow: { flexDirection: "row", gap: 18, marginTop: 4 },
  radioGroup: { flexDirection: "row", alignItems: "center", gap: 4 },
  radioCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#1E3A8A",
  },
  radioActive: { backgroundColor: "#1E3A8A" },
  radioText: { color: "#1E3A8A", fontSize: 12 },
  imageWrapperLarge: { position: "relative", alignItems: "center", marginTop: 10 },
  imageWrapperMobile: {
    marginTop: 12,
  },
  imageLarge: {
    width: 190,
    height: 190,
    borderRadius: 999,
    backgroundColor: "#E0E8F8",
  },
  imageLargeMobile: {
    width: 150,
    height: 150,
  },
  editIconRound: {
    position: "absolute",
    top: 14,
    right: 16,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 6,
    borderWidth: 1,
    borderColor: "#D0D8EA",
    elevation: 2,
  },
  signatureBox: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 6,
    backgroundColor: "#F8FAFF",
    minHeight: 110,
    marginTop: 4,
  },
  signatureInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: "#333",
  },
  signatureButtonsRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  undoBtn: {
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: "#E5ECFF",
  },
  clearBtn: {
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: "#27354A",
  },
  undoText: { color: "#1E3A8A", fontWeight: "600", fontSize: 12 },
  clearText: { color: "#fff", fontWeight: "600", fontSize: 12 },
  richTextBox: {
    borderWidth: 1,
    borderColor: "#E1E4EC",
    borderRadius: 6,
    overflow: "hidden",
  },
  richToolbar: {
    height: 36,
    borderBottomWidth: 1,
    borderBottomColor: "#E1E4EC",
    backgroundColor: "#F9FAFB",
  },
  richInput: {
    minHeight: 170,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: "#333",
  },
  addQualBtn: {
    flexDirection: "row",
    backgroundColor: "#27354A",
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 30,
    alignItems: "center",
  },
  addQualText: { color: "#fff", marginLeft: 6, fontSize: 13, fontWeight: "600" },
  qualActionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 12,
    marginBottom: 10,
  },
  saveQualBtn: {
    flexDirection: "row",
    backgroundColor: "#27354A",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 30,
    alignItems: "center",
  },
  saveQualText: { color: "#fff", marginLeft: 6, fontSize: 13, fontWeight: "600" },
  cancelQualBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#CBD5F5",
  },
  cancelQualText: { color: "#1E3A8A", fontWeight: "600", fontSize: 13 },
  qualTable: {
    borderWidth: 1,
    borderColor: "#E1E4EC",
    borderRadius: 6,
    marginTop: 6,
    overflow: "hidden",
  },
  qualHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#F4F7FB",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  qualHeaderCell: { flex: 1, fontSize: 11, color: "#1E3A8A", fontWeight: "700" },
  qualRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: "#E1E4EC",
  },
  qualCell: { flex: 1, fontSize: 12, color: "#111827" },
  qualEmptyRow: { paddingVertical: 10, paddingHorizontal: 10 },
  qualEmptyText: { fontSize: 12, color: "#6B7280" },
  deleteQualBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
  },
  half: { flexBasis: "48%", flexGrow: 0 },
  full: { width: "100%" },
  third: { flexBasis: "31%", flexGrow: 0 },
  footerButtonsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginTop: 32,
  },
  saveBtn: {
    flexDirection: "row",
    backgroundColor: "#27354A",
    borderRadius: 26,
    paddingHorizontal: 24,
    paddingVertical: 10,
    alignItems: "center",
  },
  saveBtnText: { color: "#fff", marginLeft: 8, fontWeight: "700", fontSize: 13 },
  cancelBtn: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    paddingHorizontal: 24,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: { color: "#1E3A8A", fontWeight: "700", fontSize: 13 },
});
