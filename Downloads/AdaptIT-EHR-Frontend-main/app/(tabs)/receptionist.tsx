// app/(tabs)/receptionist.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";

import receptionistsSeed from "@/assets/data/receptionists.json";

type Gender = "Male" | "Female" | "Other";
type Status = "Active" | "Inactive";
type Mode = "list" | "form";

type Receptionist = {
  id: number | string;
  clinic: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCode: string;
  phoneNumber: string;
  dob: string;
  gender: Gender;
  status: Status;
  address: string;
  country: string;
  city: string;
  postalCode: string;
  photoUri?: string;
};

const { width } = Dimensions.get("window");
const isMobile = width < 768;

const STORE_PATH = `${FileSystem.documentDirectory}receptionists.json`;

const COUNTRY_CODES: { code: string; label: string }[] = [
  { code: "+1", label: "United States / Canada" },
  { code: "+44", label: "United Kingdom" },
  { code: "+91", label: "India" },
  { code: "+92", label: "Pakistan" },
  { code: "+61", label: "Australia" },
  { code: "+971", label: "United Arab Emirates" },
  { code: "+33", label: "France" },
  { code: "+34", label: "Spain" },
  { code: "+39", label: "Italy" },
  { code: "+81", label: "Japan" },
  { code: "+82", label: "South Korea" },
  { code: "+86", label: "China" },
  { code: "+49", label: "Germany" },
];

const safe = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

const isValidDate = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map((n) => Number(n));
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
};

export default function ReceptionistScreen() {
  const [mode, setMode] = useState<Mode>("list");
  const [receptionists, setReceptionists] = useState<Receptionist[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | Status>("All");

  // form state
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCode, setPhoneCode] = useState("+1");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [status, setStatus] = useState<Status | null>("Active");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);

  const [codeDropdownOpen, setCodeDropdownOpen] = useState(false);

  // load data
  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) {
            setReceptionists(parsed as Receptionist[]);
            return;
          }
        }
        if (Array.isArray(receptionistsSeed)) {
          setReceptionists(receptionistsSeed as Receptionist[]);
        }
      } catch {
        if (Array.isArray(receptionistsSeed)) {
          setReceptionists(receptionistsSeed as Receptionist[]);
        }
      }
    })();
  }, []);

  const persist = async (list: Receptionist[]) => {
    setReceptionists(list);
    try {
      await FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(list, null, 2)
      );
    } catch (e) {
      console.warn("Failed to save receptionists.json:", e);
    }
  };

  const addReceptionist = async (rec: Omit<Receptionist, "id">) => {
    setReceptionists((prev) => {
      const nextId =
        prev.length > 0
          ? Math.max(...prev.map((d) => Number(d.id) || 0)) + 1
          : 1;
      const updated = [...prev, { id: nextId, ...rec }];
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const updateReceptionist = async (
    id: string | number,
    rec: Partial<Receptionist>
  ) => {
    setReceptionists((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, ...rec } : d
      );
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const deleteReceptionist = async (id: string | number) => {
    // Pressable + direct onPress works reliably on web
    setReceptionists((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const importFromFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        type: Platform.select({
          web: ["text/csv", "application/json", "text/plain"] as any,
          default: "*/*" as any,
        }),
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];
      const uri = file.uri;
      const content = await FileSystem.readAsStringAsync(uri);

      let imported: any[] = [];
      const lower = (file.name || "").toLowerCase();

      if (lower.endsWith(".json")) {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed))
          throw new Error("JSON must be an array of receptionists.");
        imported = parsed;
      } else if (lower.endsWith(".csv") || file.mimeType === "text/csv") {
        imported = parseCsv(content);
      } else {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed))
          throw new Error("Unsupported file (use .json or .csv)");
        imported = parsed;
      }

      const normalized: Receptionist[] = imported.map((r) => {
        const d: any = r || {};
        return {
          id: d.id ?? "",
          clinic: d.clinic ?? d.clinicName ?? "AdaptIT Sample Clinic 2",
          firstName: d.firstName ?? d.firstname ?? "",
          lastName: d.lastName ?? d.lastname ?? "",
          email: d.email ?? "",
          phoneCode: d.phoneCode ?? d.phone_code ?? "+1",
          phoneNumber: d.phoneNumber ?? d.mobile ?? "",
          dob: d.dob ?? d.DOB ?? "",
          gender:
            (d.gender as Gender) ||
            (String(d.gender ?? "").toLowerCase() === "female"
              ? "Female"
              : String(d.gender ?? "").toLowerCase() === "other"
              ? "Other"
              : "Male"),
          status:
            String(d.status ?? "")
              .toLowerCase()
              .includes("inactive") || String(d.status ?? "") === "0"
              ? "Inactive"
              : "Active",
          address: d.address ?? "",
          country: d.country ?? "",
          city: d.city ?? "",
          postalCode: d.postalCode ?? d.postal_code ?? "",
          photoUri: d.photoUri ?? "",
        };
      });

      setReceptionists((prev) => {
        let maxId = prev.reduce(
          (m, x) => Math.max(m, Number(x.id) || 0),
          0
        );
        const dedupe = new Set(
          prev.map((x) =>
            `${x.email}|${x.firstName}|${x.lastName}`.toLowerCase()
          )
        );
        const toAdd = normalized
          .filter(
            (x) =>
              !dedupe.has(
                `${x.email}|${x.firstName}|${x.lastName}`.toLowerCase()
              )
          )
          .map((x) => ({
            ...x,
            id: x.id && Number(x.id) > 0 ? x.id : ++maxId,
          }));

        const updated = [...prev, ...toAdd];
        FileSystem.writeAsStringAsync(
          STORE_PATH,
          JSON.stringify(updated, null, 2)
        ).catch(() => {});
        Alert.alert("Imported", `Added ${toAdd.length} receptionist(s).`);
        return updated;
      });
    } catch (e: any) {
      Alert.alert("Import error", e?.message ?? "Failed to import file.");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFirstName("");
    setLastName("");
    setEmail("");
    setPhoneCode("+1");
    setPhoneNumber("");
    setDob("");
    setGender(null);
    setStatus("Active");
    setAddress("");
    setCountry("");
    setCity("");
    setPostalCode("");
    setPhotoUri(undefined);
    setCodeDropdownOpen(false);
  };

  const openAddForm = () => {
    resetForm();
    setMode("form");
  };

  const openEditForm = (r: Receptionist) => {
    setEditingId(r.id);
    setFirstName(r.firstName);
    setLastName(r.lastName);
    setEmail(r.email);
    setPhoneCode(r.phoneCode || "+1");
    setPhoneNumber(r.phoneNumber);
    setDob(r.dob);
    setGender(r.gender);
    setStatus(r.status);
    setAddress(r.address);
    setCountry(r.country);
    setCity(r.city);
    setPostalCode(r.postalCode);
    setPhotoUri(r.photoUri);
    setMode("form");
  };

  const validateForm = (): boolean => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phoneNumber.trim() ||
      !dob.trim() ||
      !gender ||
      !status ||
      !address.trim() ||
      !country.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      Alert.alert(
        "Missing information",
        "Please fill all required fields (*) before saving."
      );
      return false;
    }

    if (!email.includes("@")) {
      Alert.alert("Invalid email", "Please enter a valid email.");
      return false;
    }

    if (!isValidDate(dob)) {
      Alert.alert(
        "Invalid DOB",
        "Please enter DOB in yyyy-mm-dd format (e.g. 1995-03-15)."
      );
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const payload: Omit<Receptionist, "id"> = {
      clinic: "AdaptIT Sample Clinic 2",
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phoneCode: phoneCode.trim() || "+1",
      phoneNumber: phoneNumber.trim(),
      dob: dob.trim(),
      gender: gender || "Male",
      status: status || "Active",
      address: address.trim(),
      country: country.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      photoUri,
    };

    if (editingId != null) {
      await updateReceptionist(editingId, payload);
    } else {
      await addReceptionist(payload);
    }
    setMode("list");
  };

  const pickImage = async () => {
    const { status: permStatus } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permStatus !== "granted") {
      Alert.alert(
        "Permission required",
        "Camera roll permission is required to upload a photo."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receptionists.filter((r) => {
      const statusOk =
        statusFilter === "All" ? true : r.status === statusFilter;
      if (!statusOk) return false;

      if (!q) return true;
      const fullName = `${r.firstName} ${r.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        String(r.id).toLowerCase().includes(q) ||
        (r.phoneNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [receptionists, search, statusFilter]);

  // ----------------------------------------------------------------
  // FORM VIEW
  // ----------------------------------------------------------------
  if (mode === "form") {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.formWrap}>
        {/* Top bar */}
        <View style={styles.formTopBar}>
          <ThemedText style={styles.formTitle}>
            {editingId != null ? "Edit receptionist" : "Add receptionist"}
          </ThemedText>

          <Pressable
            style={({ pressed }) => [
              styles.backBtn,
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => setMode("list")}
          >
            <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            <ThemedText style={styles.backBtnText}>Back</ThemedText>
          </Pressable>
        </View>

        {/* BASIC DETAILS */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Basic details</ThemedText>

          {/* row 1: first / last / email */}
          <View style={styles.rowFirst}>
            <FormInput
              label="First Name *"
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Enter first name"
              containerStyle={styles.colThird}
            />
            <FormInput
              label="Last Name *"
              value={lastName}
              onChangeText={setLastName}
              placeholder="Enter last name"
              containerStyle={styles.colThird}
            />
            <FormInput
              label="Email *"
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email"
              keyboardType="email-address"
              containerStyle={styles.colThird}
            />
          </View>

          {/* row 2: contact (narrow) + DOB + avatar (large & close) */}
          <View style={styles.rowContactDob}>
            {/* Contact */}
            <View style={[styles.fieldGroup, styles.colContact]}>
              <ThemedText style={styles.label}>Contact no. *</ThemedText>
              <ThemedText style={styles.smallLabel}>Country code</ThemedText>

              <View style={styles.phoneContainer}>
                <Pressable
                  style={styles.codeDropBox}
                  onPress={() =>
                    setCodeDropdownOpen((prev) => !prev)
                  }
                >
                  <ThemedText style={styles.codeText}>
                    {phoneCode}
                  </ThemedText>
                  <Ionicons
                    name={
                      codeDropdownOpen ? "chevron-up" : "chevron-down"
                    }
                    size={14}
                    color="#6B7280"
                  />
                </Pressable>
                <TextInput
                  style={styles.phoneInput}
                  value={phoneNumber}
                  placeholder="Phone number"
                  keyboardType="phone-pad"
                  onChangeText={setPhoneNumber}
                />
              </View>

              {codeDropdownOpen && (
                <View style={styles.codeMenu}>
                  <ScrollView
                    style={{ maxHeight: 220 }}
                    nestedScrollEnabled
                  >
                    {COUNTRY_CODES.map((c) => (
                      <Pressable
                        key={c.code}
                        style={styles.codeMenuItem}
                        onPress={() => {
                          setPhoneCode(c.code);
                          setCodeDropdownOpen(false);
                        }}
                      >
                        <ThemedText style={styles.codeMenuText}>
                          {c.code} — {c.label}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* DOB */}
            <View style={[styles.fieldGroup, styles.colDob]}>
              <ThemedText style={styles.label}>DOB *</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="yyyy-mm-dd"
                value={dob}
                onChangeText={setDob}
              />
            </View>

            {/* Avatar */}
            <View style={[styles.avatarWrapperBig, styles.colAvatar]}>
              <Pressable onPress={pickImage}>
                <View style={styles.avatarCircleBig}>
                  {photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.avatarImage}
                    />
                  ) : (
                    <Ionicons
                      name="image-outline"
                      size={72}
                      color="#A5B4FC"
                    />
                  )}
                </View>
              </Pressable>
              <Pressable style={styles.avatarEdit} onPress={pickImage}>
                <Ionicons name="pencil" size={14} color="#374151" />
              </Pressable>
            </View>
          </View>

          {/* row 3: Status (narrow) + Gender */}
          <View style={styles.rowStatusGender}>
            <View style={[styles.fieldGroup, styles.colStatus]}>
              <ThemedText style={styles.label}>Status *</ThemedText>
              <DropdownInline
                value={status || "Active"}
                options={["Active", "Inactive"]}
                onChange={(val) => setStatus(val as Status)}
              />
            </View>

            <View style={[styles.fieldGroup, styles.colGender]}>
              <ThemedText style={styles.label}>Gender *</ThemedText>
              <View style={styles.genderRow}>
                {(["Male", "Female", "Other"] as Gender[]).map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setGender(g)}
                    style={styles.genderItem}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        gender === g && styles.radioOuterActive,
                      ]}
                    >
                      {gender === g && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <ThemedText style={styles.genderLabel}>{g}</ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* OTHER DETAILS */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Other details</ThemedText>

          <FormInput
            label="Address *"
            value={address}
            onChangeText={setAddress}
            placeholder="Enter address"
            multiline
          />

          <View style={styles.rowFirst}>
            <FormInput
              label="Country *"
              value={country}
              onChangeText={setCountry}
              placeholder="Enter country"
              containerStyle={styles.colThird}
            />
            <FormInput
              label="City *"
              value={city}
              onChangeText={setCity}
              placeholder="Enter city"
              containerStyle={styles.colThird}
            />
            <FormInput
              label="Postal code *"
              value={postalCode}
              onChangeText={setPostalCode}
              placeholder="Enter postal code"
              keyboardType="number-pad"
              containerStyle={styles.colThird}
            />
          </View>
        </View>

        {/* ACTION BUTTONS (solid blue) */}
        <View style={styles.saveRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.cancelBtn,
              pressed && styles.actionPressed,
            ]}
            onPress={() => setMode("list")}
          >
            <ThemedText style={styles.actionText}>Cancel</ThemedText>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              styles.saveBtn,
              pressed && styles.actionPressed,
            ]}
            onPress={handleSave}
          >
            <Ionicons name="lock-closed" size={18} color="#FFFFFF" />
            <ThemedText style={[styles.actionText, { marginLeft: 6 }]}>
              Save
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  // ----------------------------------------------------------------
  // LIST VIEW
  // ----------------------------------------------------------------
  return (
    <View style={styles.screen}>
      <View style={styles.listTopBar}>
        <ThemedText style={styles.listTitle}>Receptionists List</ThemedText>

        <View style={styles.listTopButtons}>
          <Pressable
            style={({ pressed }) => [
              styles.btnPrimary,
              pressed && { opacity: 0.85 },
            ]}
            onPress={importFromFile}
          >
            <MaterialCommunityIcons
              name="database-import"
              size={18}
              color="#fff"
            />
            <ThemedText style={styles.btnText}>Import data</ThemedText>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.btnPrimary,
              pressed && { opacity: 0.85 },
            ]}
            onPress={openAddForm}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <ThemedText style={styles.btnText}>Add receptionist</ThemedText>
          </Pressable>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color="#9CA3AF" />
        <TextInput
          placeholder="Search receptionist by ID, name, email and status(0 or 1)"
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.tableCard}>
        {/* mobile -> cards */}
        {isMobile ? (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <ReceptionistCard
                rec={item}
                onEdit={() => openEditForm(item)}
                onDelete={() =>
                  Alert.alert("Delete receptionist", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deleteReceptionist(item.id),
                    },
                  ])
                }
              />
            )}
            ListEmptyComponent={
              <View style={styles.noDataBox}>
                <ThemedText style={styles.noDataText}>No Data Found</ThemedText>
              </View>
            }
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        ) : (
          <View style={{ flex: 1 }}>
            {/* header row */}
            <View style={styles.headRow}>
              {[
                "ID",
                "Name",
                "Clinic Name",
                "Email",
                "Mobile No",
                "Status",
                "Action",
              ].map((t) => (
                <ThemedText key={t} style={styles.hText}>
                  {t}
                </ThemedText>
              ))}
            </View>

            {/* quick filter row (dummy inputs for now) */}
            <View style={styles.filterRow}>
              <FilterCell placeholder="ID" />
              <FilterCell placeholder="Filter receptionist by name" />
              <FilterCell placeholder="Clinic name" editable={false} />
              <FilterCell placeholder="Filter receptionist by email" />
              <FilterCell placeholder="Filter receptionist by mobile" />
              <View style={[styles.filterCell, { flex: 1 }]}>
                <Pressable
                  style={styles.statusDrop}
                  onPress={() =>
                    setStatusFilter((prev) =>
                      prev === "All"
                        ? "Active"
                        : prev === "Active"
                        ? "Inactive"
                        : "All"
                    )
                  }
                >
                  <ThemedText style={styles.statusDropText}>
                    {statusFilter === "All"
                      ? "All"
                      : statusFilter === "Active"
                      ? "Active"
                      : "Inactive"}
                  </ThemedText>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color="#4B5563"
                  />
                </Pressable>
              </View>
              <View style={[styles.filterCell, { flex: 1 }]} />
            </View>

            {filtered.length === 0 ? (
              <View style={styles.noDataBox}>
                <ThemedText style={styles.noDataText}>No Data Found</ThemedText>
              </View>
            ) : (
              <FlatList
                data={filtered}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                  <ReceptionistRow
                    rec={item}
                    onEdit={() => openEditForm(item)}
                    onDelete={() =>
                      Alert.alert(
                        "Delete receptionist",
                        "Are you sure?",
                        [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => deleteReceptionist(item.id),
                          },
                        ]
                      )
                    }
                  />
                )}
                contentContainerStyle={{ paddingBottom: 16 }}
              />
            )}

            {/* simple footer / pagination text only */}
            <View style={styles.paginationRow}>
              <ThemedText style={styles.paginationText}>
                Rows per page: 10
              </ThemedText>
              <ThemedText style={styles.paginationText}>
                Page 1 of 1
              </ThemedText>
              <View style={styles.paginationNav}>
                <Ionicons name="chevron-back" size={16} color="#9CA3AF" />
                <ThemedText style={styles.paginationText}>Prev</ThemedText>
                <View style={{ width: 12 }} />
                <ThemedText style={styles.paginationText}>Next</ThemedText>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="#9CA3AF"
                />
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

// CSV helper
function parseCsv(csv: string): any[] {
  const lines = csv
    .replace(/\r/g, "")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const split = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        q = !q;
      } else if (ch === "," && !q) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };

  const headers = split(lines[0]).map((h) => h.toLowerCase());
  const idx = (k: string) => headers.indexOf(k);

  const res: any[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = split(lines[i]);
    if (cols.length === 1 && !cols[0]) continue;

    const row: any = {};
    const mapField = (key: string, ...aliases: string[]) => {
      const all = [key, ...aliases].map((x) => x.toLowerCase());
      let j = -1;
      for (const k of all) {
        j = idx(k);
        if (j >= 0) break;
      }
      if (j >= 0) row[key] = cols[j];
    };

    mapField("id");
    mapField("clinic", "clinicname");
    mapField("firstName", "firstname", "first_name");
    mapField("lastName", "lastname", "last_name");
    mapField("email");
    mapField("phoneCode", "phone_code");
    mapField("phoneNumber", "mobile", "phone");
    mapField("dob", "DOB");
    mapField("gender");
    mapField("status");
    mapField("address");
    mapField("country");
    mapField("city");
    mapField("postalCode", "postal_code");
    mapField("photoUri");

    res.push(row);
  }
  return res;
}

// small helpers
function FormInput(props: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  containerStyle?: any;
  keyboardType?: any;
  multiline?: boolean;
}) {
  const {
    label,
    value,
    onChangeText,
    placeholder,
    containerStyle,
    keyboardType,
    multiline,
  } = props;
  return (
    <View style={[styles.fieldGroup, containerStyle]}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <TextInput
        style={[
          styles.input,
          multiline && { height: 80, textAlignVertical: "top" },
        ]}
        value={value}
        placeholder={placeholder}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );
}

function DropdownInline({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        style={styles.statusDrop}
        onPress={() => setOpen((x) => !x)}
      >
        <ThemedText style={styles.statusDropText}>{value}</ThemedText>
        <Ionicons name="chevron-down" size={16} color="#4B5563" />
      </Pressable>
      {open && (
        <View style={styles.inlineMenu}>
          {options.map((opt) => (
            <Pressable
              key={opt}
              style={styles.inlineMenuItem}
              onPress={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              <ThemedText>{opt}</ThemedText>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function ReceptionistRow({
  rec,
  onEdit,
  onDelete,
}: {
  rec: Receptionist;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.row}>
      <Cell>{rec.id}</Cell>
      <Cell>{`${rec.firstName} ${rec.lastName}`}</Cell>
      <Cell>{rec.clinic}</Cell>
      <Cell>{rec.email}</Cell>
      <Cell>{`${rec.phoneCode} ${rec.phoneNumber}`}</Cell>
      <Cell>{rec.status}</Cell>
      <View style={[styles.cell, styles.actions]}>
        <IconBtn name="create-outline" onPress={onEdit} />
        <IconBtn name="trash-outline" onPress={onDelete} />
      </View>
    </View>
  );
}

function ReceptionistCard({
  rec,
  onEdit,
  onDelete,
}: {
  rec: Receptionist;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.card}>
      <ThemedText style={styles.cardName}>
        {rec.firstName} {rec.lastName}
      </ThemedText>
      <ThemedText>{rec.clinic}</ThemedText>
      <ThemedText>{rec.email}</ThemedText>
      <ThemedText>
        {rec.phoneCode} {rec.phoneNumber}
      </ThemedText>
      <ThemedText>Status: {rec.status}</ThemedText>

      <View style={styles.cardFooter}>
        <View
          style={[
            styles.badge,
            rec.status === "Active" ? styles.badgeActive : styles.badgeInactive,
          ]}
        >
          <ThemedText style={styles.badgeText}>{rec.status}</ThemedText>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <IconBtn name="create-outline" onPress={onEdit} />
          <IconBtn name="trash-outline" onPress={onDelete} />
        </View>
      </View>
    </View>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.cell}>
      <ThemedText style={styles.cellText}>{children as any}</ThemedText>
    </View>
  );
}

function IconBtn({
  name,
  onPress,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.iconFrame,
        pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] },
      ]}
      onPress={onPress}
    >
      <Ionicons name={name} size={18} color="#2653A1" />
    </Pressable>
  );
}

function FilterCell({
  placeholder,
  editable = true,
}: {
  placeholder: string;
  editable?: boolean;
}) {
  return (
    <View style={[styles.filterCell, { flex: 1 }]}>
      <TextInput
        placeholder={placeholder}
        style={styles.filterInput}
        editable={editable}
      />
    </View>
  );
}

// styles
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#EEF4FB",
    padding: 16,
  },

  // list view
  listTopBar: {
    flexDirection: isMobile ? "column" : "row",
    alignItems: isMobile ? "flex-start" : "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  listTitle: { fontSize: 18, fontWeight: "600", color: "#111827" },
  listTopButtons: {
    flexDirection: "row",
    gap: 8,
    alignSelf: isMobile ? "flex-end" : "auto",
  },
  btnPrimary: {
    backgroundColor: "#27354A",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
  },
  btnText: { color: "#fff", marginLeft: 6, fontSize: 13 },

  searchBar: {
    backgroundColor: "#fff",
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#111827",
    // hide web focus box, but keep TS happy
    outlineStyle: "none" as any,
  },

  tableCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
  },
  headRow: {
    flexDirection: "row",
    backgroundColor: "#E6EEF8",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 6,
  },
  hText: { flex: 1, color: "#0F3F8E", fontWeight: "600", fontSize: 14 },

  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 4,
    paddingVertical: 6,
    marginBottom: 4,
  },
  filterCell: { paddingHorizontal: 4 },
  filterInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 6,
    height: 34,
    paddingHorizontal: 8,
    fontSize: 13,
    outlineStyle: "none" as any,
  },
  statusDrop: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 6,
    height: 34,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
  },
  statusDropText: { fontSize: 13, color: "#111827" },
  inlineMenu: {
    marginTop: 4,
    borderRadius: 6,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  inlineMenuItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F3F4F6",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  cell: { flex: 1, paddingHorizontal: 4 },
  cellText: { fontSize: 13, color: "#111827" },

  actions: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  iconFrame: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: "#E6EEF8",
    alignItems: "center",
    justifyContent: "center",
  },

  noDataBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
  },
  noDataText: { color: "#EF4444", fontWeight: "500" },

  paginationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  paginationText: {
    fontSize: 12,
    color: "#6B7280",
  },
  paginationNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  // mobile card
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
    elevation: 2,
  },
  cardName: { fontWeight: "600", fontSize: 15, marginBottom: 4 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeActive: { backgroundColor: "#DCFCE7" },
  badgeInactive: { backgroundColor: "#FEE2E2" },
  badgeText: { fontSize: 12, color: "#166534", fontWeight: "600" },

  // form view
  formWrap: { paddingBottom: 24 },
  formTopBar: {
    flexDirection: isMobile ? "column" : "row",
    justifyContent: "space-between",
    alignItems: isMobile ? "flex-start" : "center",
    marginBottom: 12,
    gap: 8,
  },
  formTitle: { fontSize: 18, fontWeight: "600", color: "#111827" },

  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#27354A",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: isMobile ? "flex-end" : "auto",
  },
  backBtnText: {
    color: "#FFFFFF",
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "500",
  },

  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: "600",
    fontSize: 15,
    marginBottom: 10,
  },

  rowFirst: {
    flexDirection: isMobile ? "column" : "row",
    gap: 10,
  },
  colThird: {
    flex: 1,
  },

  rowContactDob: {
    flexDirection: isMobile ? "column" : "row",
    alignItems: isMobile ? "flex-start" : "center",
    justifyContent: "space-between",
    gap: 14,
    marginTop: 10,
  },
  colContact: {
    width: isMobile ? "100%" : "32%",
  },
  colDob: {
    width: isMobile ? "100%" : "22%",
  },
  colAvatar: {
    width: isMobile ? "100%" : "28%",
    alignItems: isMobile ? "center" : "flex-start",
  },

  rowStatusGender: {
    flexDirection: isMobile ? "column" : "row",
    gap: 14,
    marginTop: 10,
  },
  colStatus: {
    width: isMobile ? "100%" : "26%",
  },
  colGender: {
    width: isMobile ? "100%" : "50%",
  },

  fieldGroup: {
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    marginBottom: 4,
    color: "#4B5563",
  },
  smallLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#C8D3E2",
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 10,
    fontSize: 14,
    backgroundColor: "#fff",
    outlineStyle: "none" as any,
  },

  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#C8D3E2",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    height: 40,
  },
  codeDropBox: {
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
    minWidth: 70,
    justifyContent: "space-between",
  },
  codeText: { fontSize: 14, color: "#111827" },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 10,
    fontSize: 14,
    outlineStyle: "none" as any,
  },
  codeMenu: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  codeMenuItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F3F4F6",
  },
  codeMenuText: {
    fontSize: 13,
    color: "#111827",
  },

  avatarWrapperBig: {
    position: "relative",
    justifyContent: "center",
  },
  avatarCircleBig: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "#E5ECFF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 110,
  },
  avatarEdit: {
    position: "absolute",
    right: 10,
    top: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },

  genderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  genderItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  radioOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: { borderColor: "#1D4ED8" },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 6,
    backgroundColor: "#1D4ED8",
  },
  genderLabel: { fontSize: 13 },

  saveRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  actionBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
  },
  cancelBtn: {
    backgroundColor: "#6B7280",
  },
  saveBtn: {
    backgroundColor: "#1D4ED8",
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
  },
});
