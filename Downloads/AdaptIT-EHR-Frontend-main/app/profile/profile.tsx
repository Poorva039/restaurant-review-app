import { FontAwesome5 } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  DeviceEventEmitter,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

/* ---------- Types & Constants ---------- */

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

const PLACEHOLDER_COLOR = "#A0AEC0";
const BORDER_COLOR = "#9CC5FF";

// /assets/data/profile.json under documentDirectory
const PROFILE_FILE_URI =
  (FileSystem.documentDirectory || "") + "assets/data/profile.json";

/* ---------- Reusable PhoneInput Component ---------- */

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
      {/* country code drop-down */}
      <View style={styles.dropdownWrapper}>
        <TouchableOpacity
          style={styles.flagBox}
          onPress={onToggleDropdown}
          activeOpacity={0.8}
        >
          <Image
            source={{ uri: selectedCountry.flag }}
            style={{ width: 20, height: 14 }}
          />
          <Text style={styles.countryCode}>{selectedCountry.dialCode}</Text>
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

      {/* phone number input */}
      <TextInput
        style={styles.phoneInput}
        value={value}
        onChangeText={onChangeText}
        placeholder="Enter phone number"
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

/* ---------- Main Screen ---------- */

export default function ProfileScreen() {
  const screenWidth = Dimensions.get("window").width;
  const isMobile = screenWidth < 768;

  const [adminImage, setAdminImage] = useState<string | null>(null);

  // Clinic
  const [clinicName, setClinicName] = useState("AdaptIT Sample Clinic 2");
  const [clinicEmail, setClinicEmail] = useState(
    "adaptitsampleclinic2@zodiac.tech"
  );
  const [clinicPhone, setClinicPhone] = useState("(987) 654-3210");

  // Contact info
  const [address, setAddress] = useState("456 Fake Street");
  const [country, setCountry] = useState("Canada");
  const [city, setCity] = useState("Toronto");
  const [postal, setPostal] = useState("4D3 C2B");

  // Admin
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState(
    "adaptitsampleclinicadmin2temp@zodiac.tech"
  );
  const [adminPhone, setAdminPhone] = useState("(987) 654-3210");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | null>(
    "Male"
  );

  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [selectedSpecialty, setSelectedSpecialty] = useState(
    "Allergy And Immunology"
  );

  // which phone dropdown open: "clinic" | "admin" | null
  const [openPhoneDropdown, setOpenPhoneDropdown] = useState<
    "clinic" | "admin" | null
  >(null);
  const [specialtyPickerOpen, setSpecialtyPickerOpen] = useState(false);

  const closeAllDropdowns = () => {
    setOpenPhoneDropdown(null);
    setSpecialtyPickerOpen(false);
  };

  const handleImageUpload = async (setter: (uri: string) => void) => {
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

      if (!result.canceled) setter(result.assets[0].uri);
    } catch (error) {
      console.log("Image picker error:", error);
      Alert.alert("Error", "Failed to open image picker.");
    }
  };

  const handleSave = async () => {
    try {
      if (!FileSystem.documentDirectory) {
        Alert.alert(
          "Save not supported",
          "Saving profile data is not supported on this platform."
        );
        return;
      }

      await FileSystem.makeDirectoryAsync(
        FileSystem.documentDirectory + "assets/data",
        { intermediates: true }
      );

      const profileData = {
        clinic: {
          name: clinicName,
          email: clinicEmail,
          phone: clinicPhone,
          countryDialCode: selectedCountry.dialCode,
          countryCode: selectedCountry.code,
          specialty: selectedSpecialty,
        },
        contactInformation: {
          address,
          country,
          city,
          postalCode: postal,
        },
        admin: {
          firstName: adminFirstName,
          lastName: adminLastName,
          email: adminEmail,
          phone: adminPhone,
          dob,
          gender,
        },
        imageUri: adminImage,
        updatedAt: new Date().toISOString(),
      };

      await FileSystem.writeAsStringAsync(
        PROFILE_FILE_URI,
        JSON.stringify(profileData, null, 2),
        { encoding: FileSystem.EncodingType.UTF8 }
      );

      DeviceEventEmitter.emit("profileUpdated", profileData);

      Alert.alert("Success", "Profile saved successfully.");
    } catch (e) {
      console.log("Error saving profile:", e);
      Alert.alert("Error", "Failed to save profile.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContentContainer}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      onTouchStart={closeAllDropdowns}
    >
      <View style={styles.contentContainer}>
        <Text style={styles.pageTitle}>Edit profile</Text>

        {/* ONE BIG CARD containing all three sections */}
        <View style={styles.card}>
          {/* ---------- Clinic Information ---------- */}
          <Text style={styles.sectionTitle}>Clinic Information</Text>

          <View style={[styles.row, isMobile && styles.col]}>
            <View
              style={[
                styles.half,
                isMobile && styles.full,
                { marginBottom: 12 },
              ]}
            >
              <Text style={styles.label}>Clinic name *</Text>
              <TextInput
                style={styles.input}
                value={clinicName}
                onChangeText={setClinicName}
                placeholder="Enter clinic name"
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
              <Text style={styles.label}>Email address *</Text>
              <TextInput
                style={styles.input}
                value={clinicEmail}
                onChangeText={setClinicEmail}
                placeholder="Enter clinic email address"
                placeholderTextColor={PLACEHOLDER_COLOR}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={[styles.row, isMobile && styles.col]}>
            <View style={[styles.half, isMobile && styles.full]}>
              <PhoneInput
                label="Contact no *"
                value={clinicPhone}
                onChangeText={setClinicPhone}
                selectedCountry={selectedCountry}
                onSelectCountry={setSelectedCountry}
                isDropdownOpen={openPhoneDropdown === "clinic"}
                onToggleDropdown={() =>
                  setOpenPhoneDropdown((prev) =>
                    prev === "clinic" ? null : "clinic"
                  )
                }
              />
            </View>

            {/* Specialities dropdown */}
            <View
              style={[
                styles.half,
                isMobile && styles.full,
                specialtyPickerOpen && { zIndex: 9999 },
              ]}
            >
              <Text style={styles.label}>Specialities *</Text>

              <View style={[styles.dropdownField, styles.dropdownWrapper]}>
                <TouchableOpacity
                  style={styles.dropdownPressable}
                  activeOpacity={0.9}
                  onPress={() => {
                    setOpenPhoneDropdown(null);
                    setSpecialtyPickerOpen((v) => !v);
                  }}
                >
                  <View style={styles.specialtyPill}>
                    <Text style={styles.specialtyText}>
                      {selectedSpecialty}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setSelectedSpecialty("Allergy And Immunology")
                      }
                      style={styles.specialtyRemove}
                    >
                      <FontAwesome5 name="times" size={10} color="#fff" />
                    </TouchableOpacity>
                  </View>
                  <FontAwesome5
                    name={specialtyPickerOpen ? "chevron-up" : "chevron-down"}
                    size={12}
                    color="#1E3A8A"
                  />
                </TouchableOpacity>

                {specialtyPickerOpen && (
                  <View style={styles.specialtyDropdown}>
                    <ScrollView
                      style={styles.dropdownScroll}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                    >
                      {SPECIALTIES.map((s) => (
                        <TouchableOpacity
                          key={s}
                          style={styles.specialtyItem}
                          onPress={() => {
                            setSelectedSpecialty(s);
                            setSpecialtyPickerOpen(false);
                          }}
                        >
                          <Text style={styles.specialtyItemText}>{s}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              <Text style={styles.note}>
                Note: Type and press enter to add new specialization
              </Text>
            </View>
          </View>

          {/* Divider between sections */}
          <View style={styles.sectionDivider} />

          {/* ---------- Contact Information ---------- */}
          <Text style={styles.sectionTitle}>Contact Information</Text>

          <View style={[styles.row, isMobile && styles.col]}>
            <View style={[styles.full, { marginBottom: 12 }]}>
              <Text style={styles.label}>Address *</Text>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Enter street address"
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
              <Text style={styles.label}>Country *</Text>
              <TextInput
                style={styles.input}
                value={country}
                onChangeText={setCountry}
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
              <Text style={styles.label}>City *</Text>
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
              <Text style={styles.label}>Postal code *</Text>
              <TextInput
                style={styles.input}
                value={postal}
                onChangeText={setPostal}
                placeholder="Enter postal code"
                placeholderTextColor={PLACEHOLDER_COLOR}
              />
            </View>
          </View>

          {/* Divider */}
          <View style={styles.sectionDivider} />

          {/* ---------- Clinic Admin Detail ---------- */}
          <Text style={styles.sectionTitle}>Clinic Admin Detail</Text>

          <View style={[styles.rowTop, isMobile && styles.col]}>
            {/* LEFT: form */}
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
                    value={adminFirstName}
                    onChangeText={setAdminFirstName}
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
                    value={adminLastName}
                    onChangeText={setAdminLastName}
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
                    value={adminEmail}
                    onChangeText={setAdminEmail}
                    placeholder="Enter admin email"
                    placeholderTextColor={PLACEHOLDER_COLOR}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={[styles.half, isMobile && styles.full]}>
                  <PhoneInput
                    label="Contact no *"
                    value={adminPhone}
                    onChangeText={setAdminPhone}
                    selectedCountry={selectedCountry}
                    onSelectCountry={setSelectedCountry}
                    isDropdownOpen={openPhoneDropdown === "admin"}
                    onToggleDropdown={() =>
                      setOpenPhoneDropdown((prev) =>
                        prev === "admin" ? null : "admin"
                      )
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
                    { marginBottom: 12 },
                  ]}
                >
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
            </View>

            {/* RIGHT: upload photo only */}
            <View
              style={[
                styles.rightImageContainer,
                isMobile && { alignSelf: "center", marginTop: 20 },
              ]}
            >
              <View style={styles.imageWrapper}>
                <Image
                  source={
                    adminImage
                      ? { uri: adminImage }
                      : require("@/assets/images/image-upload.jpg")
                  }
                  style={[
                    styles.adminImage,
                    isMobile && { width: 120, height: 120 },
                  ]}
                />
                <TouchableOpacity
                  style={styles.editIcon}
                  onPress={() => handleImageUpload(setAdminImage)}
                >
                  <FontAwesome5 name="pen" size={12} color="#1E3A8A" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <FontAwesome5 name="save" color="#fff" size={14} />
            <Text style={styles.saveText}> Save</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

/* --------------------------- Styles --------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F8FD",
  },
  scrollContentContainer: {
    flexGrow: 1,
  },
  contentContainer: {
    paddingHorizontal: 15,
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 40,
    alignItems: "center",
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 10,
    alignSelf: "flex-start",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    width: "100%",
    maxWidth: 1100,
    overflow: "visible",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 15,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "#E5E9F0",
    marginVertical: 18,
  },

  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 20,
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

  half: { flexBasis: "46%", flexGrow: 0 },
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
    borderRadius: 10,
    paddingVertical: Platform.OS === "ios" ? 10 : 6,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    fontSize: 13,
    color: "#333",
  },
  note: { fontSize: 10, color: "#444", marginTop: 4 },

  /* Phone Input */
  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 10,
    paddingHorizontal: 8,
    backgroundColor: "#fff",
  },
  dropdownWrapper: {
    position: "relative",
    zIndex: 40,
  },
  flagBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRightWidth: 1,
    borderColor: BORDER_COLOR,
    paddingRight: 8,
    marginRight: 8,
  },
  countryCode: {
    color: "#1E3A8A",
    fontWeight: "600",
    fontSize: 13,
    marginLeft: 5,
  },
  phoneInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    paddingVertical: 8,
  },
  countryDropdown: {
    position: "absolute",
    top: 38,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 9999,
  },
  dropdownScroll: {
    maxHeight: 190,
    backgroundColor: "#fff",      // ⬅ solid white backdrop
  },
  countryItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#fff",      // ⬅ prevents seeing content behind
  },
  countryItemText: {
    fontSize: 12,
    color: "#1E3A8A",
  },

  /* Specialties dropdown */
  dropdownField: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 10,
    backgroundColor: "#fff",
    marginTop: 0,
  },
  dropdownPressable: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  specialtyPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E3A8A",
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  specialtyText: {
    color: "#fff",
    fontSize: 12,
    marginRight: 6,
  },
  specialtyRemove: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#1E3A8A",
    alignItems: "center",
    justifyContent: "center",
  },
  specialtyDropdown: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    backgroundColor: "#fff",      // ⬅ solid white
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 9999,
  },
  specialtyItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#fff",      // ⬅ solid white rows
  },
  specialtyItemText: {
    fontSize: 13,
    color: "#1E3A8A",
  },

  /* Image upload block */
  imageWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  adminImage: {
    width: 160,
    height: 160,
    borderRadius: 100,
    backgroundColor: "#E0E8F8",
  },
  editIcon: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 6,
    borderWidth: 1,
    borderColor: "#D0D8EA",
    elevation: 2,
  },

  genderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    marginTop: 6,
  },
  radioGroup: { flexDirection: "row", alignItems: "center", gap: 4 },
  radioCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#1E3A8A",
  },
  radioActive: { backgroundColor: "#1E3A8A" },
  radioText: { color: "#1E3A8A", fontSize: 13 },

  saveBtn: {
    flexDirection: "row",
    backgroundColor: "#1E3A8A",
    borderRadius: 25,
    alignSelf: "flex-end",
    marginTop: 15,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "700", marginLeft: 8, fontSize: 13 },
});
