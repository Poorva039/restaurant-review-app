// app/(tabs)/doctors.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  FlatList,
  Alert,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { ThemedText } from "@/components/ThemedText";
import { useClinicData } from "@/context/ClinicDataContext";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

import doctorsSeed from "@/assets/data/doctors.json";

// ---- Types only ----
export type Doctor = {
  id: number | string;
  name: string;
  clinic: string;
  email: string;
  mobile: string;
  specialization?: string;
  active: boolean;

  // optional extra fields (used by add-doctors screen)
  firstName?: string;
  lastName?: string;
  experienceYears?: number;
  gender?: "Male" | "Female" | "Other";
  status?: "Active" | "Inactive";
  dob?: string;
  address?: string;
  country?: string;
  city?: string;
  postalCode?: string;
  description?: string;
  qualifications?: {
    id: number;
    degree: string;
    university: string;
    year: string;
  }[];
  docModWebmaster?: string;
  docModAdmin2?: string;
  imageUri?: string;
};

type FieldKey =
  | "id"
  | "name"
  | "clinic"
  | "email"
  | "mobile"
  | "specialization"
  | "status";

const FIELDS: { key: FieldKey; label: string; placeholder: string }[] = [
  { key: "id", label: "ID", placeholder: "Search by ID" },
  { key: "name", label: "Name", placeholder: "Search by name" },
  { key: "clinic", label: "Clinic", placeholder: "Search by clinic" },
  { key: "email", label: "Email", placeholder: "Search by email" },
  { key: "mobile", label: "Mobile", placeholder: "Search by mobile" },
  {
    key: "specialization",
    label: "Specialization",
    placeholder: "Search by specialization",
  },
  { key: "status", label: "Status", placeholder: "active | inactive | 1 | 0" },
];

const { width } = Dimensions.get("window");
const isMobile = width < 768;
const STORE_PATH = `${FileSystem.documentDirectory}doctors.json`;

// null-safe helper
const safe = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

export default function DoctorsScreen() {
  const ctx = useClinicData();
  const router = useRouter();

  // ---------- Persistent local state (fallback + storage) ----------
  const [localDoctors, setLocalDoctors] = useState<Doctor[]>(
    Array.isArray(doctorsSeed) ? (doctorsSeed as Doctor[]) : []
  );

  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) setLocalDoctors(parsed as Doctor[]);
        }
      } catch {
        // ignore, fallback to seed
      }
    })();
  }, []);

  const saveDoctors = async (list: Doctor[]) => {
    try {
      await FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(list, null, 2)
      );
    } catch (e) {
      console.warn("Failed to save doctors.json:", e);
    }
  };

  // Prefer context if it has data; else use local JSON/persisted
  const doctorsFromCtx = Array.isArray(ctx?.doctors)
    ? (ctx!.doctors as Doctor[])
    : [];
  const doctors = doctorsFromCtx.length > 0 ? doctorsFromCtx : localDoctors;

  // ----- local fallback CRUD -----
  const addDoctorFallback = async (doc: Partial<Doctor>) => {
    setLocalDoctors((prev) => {
      const nextId = prev.length
        ? Math.max(...prev.map((d) => Number(d.id) || 0)) + 1
        : 1;
      const updated: Doctor[] = [
        ...prev,
        {
          id: doc.id ?? nextId, // <-- respect ID coming from add-doctors screen
          name: doc.name ?? "",
          clinic: doc.clinic ?? "AdaptIT Sample Clinic 2",
          email: doc.email ?? "",
          mobile: doc.mobile ?? "",
          specialization: doc.specialization,
          active: doc.active ?? true,
          ...doc,
        } as Doctor,
      ];
      saveDoctors(updated);
      return updated;
    });
  };

  const updateDoctorFallback = async (
    id: string | number,
    doc: Partial<Doctor>
  ) => {
    setLocalDoctors((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? ({ ...d, ...doc } as Doctor) : d
      );
      saveDoctors(updated);
      return updated;
    });
  };

  const deleteDoctorFallback = async (id: string | number) => {
    setLocalDoctors((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      saveDoctors(updated);
      return updated;
    });
  };

  const toggleDoctorFallback = (id: string | number) => {
    setLocalDoctors((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, active: !d.active } : d
      );
      saveDoctors(updated);
      return updated;
    });
  };

  const addDoctor = (ctx?.addDoctor as any) ?? addDoctorFallback;
  const updateDoctor = (ctx?.updateDoctor as any) ?? updateDoctorFallback;
  const deleteDoctor = (ctx?.deleteDoctor as any) ?? deleteDoctorFallback;
  const toggleDoctor = (ctx?.toggleDoctor as any) ?? toggleDoctorFallback;

  // ---------- Import (Web + Android) ----------
  const importDoctorsFromFile =
    (ctx?.importDoctorsFromCSV as any) ??
    (async () => {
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

        let imported: Partial<Doctor>[] = [];
        const lowerName = (file.name || "").toLowerCase();

        if (lowerName.endsWith(".json")) {
          const parsed = JSON.parse(content);
          if (!Array.isArray(parsed))
            throw new Error("JSON must be an array of doctors.");
          imported = parsed as Partial<Doctor>[];
        } else if (lowerName.endsWith(".csv") || file.mimeType === "text/csv") {
          imported = parseCsvToDoctors(content);
        } else {
          const parsed = JSON.parse(content);
          if (!Array.isArray(parsed))
            throw new Error("Unsupported file. Use .json or .csv");
          imported = parsed as Partial<Doctor>[];
        }

        const normalized: Doctor[] = imported
          .map((d) => ({
            id: d.id ?? "",
            name: (d.name ?? "").toString().trim(),
            clinic: (d.clinic ?? "").toString().trim(),
            email: (d.email ?? "").toString().trim(),
            mobile: (d.mobile ?? "").toString().trim(),
            specialization:
              (d.specialization ?? "").toString().trim() || undefined,
            active:
              typeof d.active === "boolean"
                ? d.active
                : String(d.active ?? "").toLowerCase() === "true",
          }))
          .filter((d) => d.name && d.clinic && d.email);

        setLocalDoctors((prev) => {
          let maxId = prev.reduce(
            (m, x) => Math.max(m, Number(x.id) || 0),
            0
          );
          const dedupeKey = new Set(
            prev.map((x) => (x.email || x.id).toString().toLowerCase())
          );
          const toAdd = normalized
            .filter(
              (x) =>
                !dedupeKey.has(
                  (x.email || x.id).toString().toLowerCase()
                )
            )
            .map((x) => ({
              ...x,
              id: x.id && Number(x.id) > 0 ? x.id : ++maxId,
            }));

          const updated = [...prev, ...toAdd];
          saveDoctors(updated);
          Alert.alert("Imported", `Added ${toAdd.length} doctor(s).`);
          return updated;
        });
      } catch (e: any) {
        Alert.alert("Import error", e?.message ?? "Failed to import file.");
      }
    });

  // ---------- Search / Dropdown ----------
  const [field, setField] = useState<FieldKey>("id");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [visible, setVisible] = useState(20);
  const loadMore = () => setVisible((n) => n + 20);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d: any) => {
      switch (field) {
        case "id":
          return String(d?.id ?? "").toLowerCase().includes(q);
        case "name":
          return (d?.name ?? "").toLowerCase().includes(q);
        case "clinic":
          return (d?.clinic ?? "").toLowerCase().includes(q);
        case "email":
          return (d?.email ?? "").toLowerCase().includes(q);
        case "mobile":
          return (d?.mobile ?? "").toLowerCase().includes(q);
        case "specialization":
          return (d?.specialization ?? "").toLowerCase().includes(q);
        case "status":
          return (d?.active ? "active1true" : "inactive0false").includes(q);
        default:
          return true;
      }
    });
  }, [doctors, search, field]);

  const data = safe(filtered).slice(0, visible);

  const openAddScreen = () => {
    router.push("/add-doctors");
  };

  const openEditScreen = (id: string | number) => {
    router.push({
      pathname: "/add-doctors",
      params: { id: String(id) },
    });
  };

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <ThemedText style={styles.topTitle}>Doctors List</ThemedText>
      </View>

      {/* Top Buttons (right aligned) */}
      <View style={styles.topActions}>
        <Pressable style={styles.btnPrimary} onPress={importDoctorsFromFile}>
          <MaterialCommunityIcons
            name="database-import"
            size={18}
            color="#fff"
          />
          <ThemedText style={styles.btnText}>Import data</ThemedText>
        </Pressable>

        <Pressable style={styles.btnPrimary} onPress={openAddScreen}>
          <Ionicons name="add" size={18} color="#fff" />
          <ThemedText style={styles.btnText}>Add doctor</ThemedText>
        </Pressable>
      </View>

      {/* Search + Filter */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Pressable
            style={styles.dropBtn}
            onPress={() => setOpen((x) => !x)}
          >
            <ThemedText style={styles.dropBtnText}>
              {FIELDS.find((f) => f.key === field)?.label}
            </ThemedText>
            <Ionicons
              name={open ? "chevron-up" : "chevron-down"}
              size={18}
              color="#0F3F8E"
            />
          </Pressable>

          <View style={styles.vDivider} />
          <Ionicons name="search-outline" size={20} color="#2653A1" />
          <TextInput
            placeholder={FIELDS.find((f) => f.key === field)?.placeholder}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />

          {open && (
            <>
              <Pressable
                style={styles.backdrop}
                onPress={() => setOpen(false)}
              />
              <View style={styles.menu}>
                {FIELDS.map((f) => (
                  <Pressable
                    key={f.key}
                    onPress={() => {
                      setField(f.key);
                      setSearch("");
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.menuItem,
                      pressed && { backgroundColor: "#EEF4FB" },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.menuText,
                        field === f.key && {
                          color: "#0F3F8E",
                          fontWeight: "600",
                        },
                      ]}
                    >
                      {f.label}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      </View>

      {/* Table / Cards */}
      <View style={styles.tableCard}>
        <FlatList
          data={data}
          keyExtractor={(item: any) => String(item?.id)}
          renderItem={({ item }) =>
            isMobile ? (
              <DoctorCard
                doctor={item}
                onToggle={() => toggleDoctor(item.id)}
                onEdit={() => openEditScreen(item.id)}
                onDelete={() =>
                  Alert.alert("Delete doctor", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deleteDoctor(item.id),
                    },
                  ])
                }
              />
            ) : (
              <TableRow
                doctor={item}
                onToggle={() => toggleDoctor(item.id)}
                onEdit={() => openEditScreen(item.id)}
                onDelete={() =>
                  Alert.alert("Delete doctor", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deleteDoctor(item.id),
                    },
                  ])
                }
              />
            )
          }
          ListHeaderComponent={!isMobile ? <TableHeader /> : null}
          stickyHeaderIndices={!isMobile ? [0] : undefined}
          onEndReached={loadMore}
          onEndReachedThreshold={0.2}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

/* ---------- CSV parser ---------- */
function parseCsvToDoctors(csv: string): Partial<Doctor>[] {
  const lines = csv
    .replace(/\r/g, "")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const split = (line: string) => {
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

  const res: Partial<Doctor>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = split(lines[i]);
    if (cols.length === 1 && !cols[0]) continue;

    const row: any = {};
    ["id", "name", "clinic", "email", "mobile", "specialization", "active"].forEach(
      (k) => {
        const j = idx(k);
        if (j >= 0) row[k] = cols[j];
      }
    );

    res.push(row);
  }
  return res;
}

/* ---------- UI subcomponents ---------- */
function TableHeader() {
  return (
    <View style={styles.headRow}>
      {["ID", "Name", "Clinic", "Email", "Mobile", "Specialization", "Status", "Action"].map(
        (t) => (
          <ThemedText key={t} style={styles.hText}>
            {t}
          </ThemedText>
        )
      )}
    </View>
  );
}

function TableRow({
  doctor,
  onToggle,
  onEdit,
  onDelete,
}: {
  doctor: any;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.row}>
      <Cell>{doctor?.id}</Cell>
      <Cell>{doctor?.name}</Cell>
      <Cell>{doctor?.clinic}</Cell>
      <Cell>{doctor?.email}</Cell>
      <Cell>{doctor?.mobile}</Cell>
      <Cell>{doctor?.specialization || "-"}</Cell>

      <View style={[styles.cell, { alignItems: "center" }]}>
        <Pressable
          onPress={onToggle}
          style={[
            styles.switch,
            doctor?.active ? styles.switchOn : styles.switchOff,
          ]}
        >
          <View
            style={[
              styles.knob,
              doctor?.active && { alignSelf: "flex-end" },
            ]}
          />
        </Pressable>
      </View>

      <View style={[styles.cell, styles.actions]}>
        <IconBtn name="create-outline" onPress={onEdit} />
        <IconBtn name="trash-outline" onPress={onDelete} />
      </View>
    </View>
  );
}

function DoctorCard({
  doctor,
  onToggle,
  onEdit,
  onDelete,
}: {
  doctor: any;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.card}>
      <ThemedText>
        <ThemedText style={styles.k}>ID: </ThemedText>
        {doctor?.id}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Name: </ThemedText>
        {doctor?.name}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Clinic: </ThemedText>
        {doctor?.clinic}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Email: </ThemedText>
        {doctor?.email}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Mobile: </ThemedText>
        {doctor?.mobile}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Specialization: </ThemedText>
        {doctor?.specialization || "-"}
      </ThemedText>

      <View style={styles.cardFooter}>
        <View style={styles.badge}>
          <ThemedText style={styles.badgeText}>
            {doctor?.active ? "Active" : "Inactive"}
          </ThemedText>
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: 8,
            alignItems: "center",
          }}
        >
          <Pressable
            onPress={onToggle}
            style={[
              styles.switch,
              doctor?.active ? styles.switchOn : styles.switchOff,
            ]}
          >
            <View
              style={[
                styles.knob,
                doctor?.active && { alignSelf: "flex-end" },
              ]}
            />
          </Pressable>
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

function IconBtn({ name, onPress }: { name: any; onPress: () => void }) {
  return (
    <Pressable style={styles.iconFrame} onPress={onPress}>
      <Ionicons name={name} size={18} color="#2653A1" />
    </Pressable>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#EEF4FB", padding: 16, gap: 12 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topTitle: { color: "#000", fontSize: 18, fontWeight: "600" },

  topActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 6,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  btnPrimary: {
    backgroundColor: "#27354A",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
  },
  btnText: { color: "#fff", marginLeft: 6 },

  searchContainer: {
    marginBottom: 8,
    ...Platform.select({
      web: { position: "relative", zIndex: 20 } as any,
      default: { position: "relative", zIndex: 20 },
    }),
  },

  searchBar: {
    backgroundColor: "#fff",
    height: 45,
    borderRadius: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  dropBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#E6EEF8",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    marginRight: 8,
  },
  dropBtnText: { color: "#0F3F8E", fontSize: 13, fontWeight: "600" },
  vDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#D7E1F0",
    marginRight: 10,
  },
  searchInput: { flex: 1, marginLeft: 6, fontSize: 14, color: "#000" },

  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  menu: {
    position: "absolute",
    top: 46,
    left: 8,
    width: 220,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D7E1F0",
    overflow: "hidden",
    ...Platform.select({
      web: {
        zIndex: 30,
        boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
      } as any,
      default: { elevation: 8 },
    }),
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F1F5F9",
  },
  menuText: {
    color: "#0F3F8E",
    fontSize: 14,
  },

  tableCard: {
    backgroundColor: "#fff",
    flex: 1,
    borderRadius: 12,
    padding: 10,
    ...Platform.select({
      web: { position: "relative", zIndex: 0, overflow: "visible" } as any,
      default: {},
    }),
  },

  headRow: {
    flexDirection: "row",
    backgroundColor: "#E6EEF8",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 6,
    ...Platform.select({ web: { position: "sticky", zIndex: 1 } as any }),
    top: 0,
  },
  hText: { flex: 1, color: "#0F3F8E", fontWeight: "600", fontSize: 14 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E6EE",
  },
  cell: { flex: 1, paddingHorizontal: 4 },
  cellText: { color: "#000" },

  iconFrame: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: "#E6EEF8",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },

  switch: {
    width: 50,
    height: 26,
    borderRadius: 26,
    padding: 3,
    justifyContent: "center",
  },
  switchOn: { backgroundColor: "#3A6BB7" },
  switchOff: { backgroundColor: "#CBD5E1" },
  knob: { width: 20, height: 20, borderRadius: 20, backgroundColor: "#fff" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
    marginVertical: 6,
    gap: 6,
    ...Platform.select({
      web: { boxShadow: "0 8px 20px rgba(0,0,0,0.06)" } as any,
      default: { elevation: 2 },
    }),
  },
  k: { fontWeight: "600" },
  cardFooter: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    backgroundColor: "#D1F2E0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { color: "#24A859", fontSize: 12, fontWeight: "600" },
});
