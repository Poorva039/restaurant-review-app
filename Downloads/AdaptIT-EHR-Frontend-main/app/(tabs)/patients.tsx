// app/(tabs)/patients.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  FlatList,
  Alert,
  DeviceEventEmitter,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useRouter, useFocusEffect } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

import patientsSeed from "@/assets/data/patients.json";

// ---- Types ----
type Patient = {
  id: number | string;
  name: string;
  clinic: string;
  email: string;
  mobile: string;
  registeredOn: string; // e.g. "2024-06-21"
  active: boolean;
};

type FieldKey =
  | "id"
  | "name"
  | "clinic"
  | "email"
  | "mobile"
  | "registeredOn"
  | "status";

const FIELDS: { key: FieldKey; label: string; placeholder: string }[] = [
  { key: "id", label: "ID", placeholder: "Search by ID" },
  { key: "name", label: "Name", placeholder: "Search by name" },
  { key: "clinic", label: "Clinic", placeholder: "Search by clinic" },
  { key: "email", label: "Email", placeholder: "Search by email" },
  { key: "mobile", label: "Mobile", placeholder: "Search by mobile" },
  {
    key: "registeredOn",
    label: "Registered On",
    placeholder: "Search by date (YYYY-MM-DD)",
  },
  {
    key: "status",
    label: "Status",
    placeholder: "active | inactive | 1 | 0",
  },
];

const { width } = Dimensions.get("window");
const isMobile = width < 768;
const STORE_PATH = `${FileSystem.documentDirectory}patients.json`;

const safe = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

export default function PatientsScreen() {
  const router = useRouter();

  // ---------- SINGLE SOURCE OF TRUTH ----------
  const [patients, setPatients] = useState<Patient[]>([]);

  // ---------- SEARCH / FILTER ----------
  const [field, setField] = useState<FieldKey>("id");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(20);

  // ---------- LOAD DATA ----------
  const loadPatients = useCallback(async () => {
    try {
      const info = await FileSystem.getInfoAsync(STORE_PATH);
      if (info.exists) {
        const txt = await FileSystem.readAsStringAsync(STORE_PATH);
        const parsed = JSON.parse(txt);
        if (Array.isArray(parsed)) {
          setPatients(parsed as Patient[]);
          return;
        }
      }
      if (Array.isArray(patientsSeed)) {
        setPatients(patientsSeed as Patient[]);
      }
    } catch {
      if (Array.isArray(patientsSeed)) {
        setPatients(patientsSeed as Patient[]);
      }
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useFocusEffect(
    useCallback(() => {
      loadPatients();
    }, [loadPatients])
  );

  // listen to saves from add-patients.tsx
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      "patientsUpdated",
      (list: Patient[]) => {
        if (Array.isArray(list)) {
          setPatients(list);
        }
      }
    );
    return () => {
      sub.remove();
    };
  }, []);

  const savePatientsFile = (list: Patient[]) => {
    FileSystem.writeAsStringAsync(
      STORE_PATH,
      JSON.stringify(list, null, 2)
    ).catch(() => {});
  };

  // ---------- CRUD HELPERS (used by list only) ----------
  const deletePatient = (id: string | number) => {
    setPatients((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      savePatientsFile(updated);
      return updated;
    });
  };

  const togglePatient = (id: string | number) => {
    setPatients((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, active: !d.active } : d
      );
      savePatientsFile(updated);
      return updated;
    });
  };

  // ---------- IMPORT (Web + Android local file) ----------
  const importPatientsFromFile = async () => {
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

      let imported: Partial<Patient>[] = [];
      const lowerName = (file.name || "").toLowerCase();

      if (lowerName.endsWith(".json")) {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed))
          throw new Error("JSON must be an array of patients.");
        imported = parsed;
      } else if (lowerName.endsWith(".csv") || file.mimeType === "text/csv") {
        imported = parseCsvToPatients(content);
      } else {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed))
          throw new Error("Unsupported file. Use .json or .csv");
        imported = parsed;
      }

      const normalized: Patient[] = imported
        .map((d: any) => ({
          id: d.id ?? "",
          name: (d.name ?? "").toString().trim(),
          clinic: (d.clinic ?? "").toString().trim(),
          email: (d.email ?? "").toString().trim(),
          mobile: (d.mobile ?? "").toString().trim(),
          registeredOn: (
            d.registeredOn ??
            d.registeredon ??
            new Date().toISOString().slice(0, 10)
          )
            .toString()
            .trim(),
          active:
            typeof d.active === "boolean"
              ? d.active
              : String(d.active ?? "").toLowerCase() === "true",
        }))
        .filter((d) => d.name && d.clinic && d.email);

      setPatients((prev) => {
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
        savePatientsFile(updated);
        Alert.alert("Imported", `Added ${toAdd.length} patient(s).`);
        return updated;
      });
    } catch (e: any) {
      Alert.alert("Import error", e?.message ?? "Failed to import file.");
    }
  };

  // ---------- NAV HELPERS ----------
  const goToAddPatient = () => {
    // keep this path same as your file structure
    router.push("/add-patients");
  };

  const goToEditPatient = (patient: Patient) => {
    router.push({
      pathname: "/add-patients",
      params: { id: String(patient.id) },
    });
  };

  // ---------- FILTERED DATA ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((d: any) => {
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
        case "registeredOn":
          return (d?.registeredOn ?? "").toLowerCase().includes(q);
        case "status":
          return (d?.active ? "active1true" : "inactive0false").includes(q);
        default:
          return true;
      }
    });
  }, [patients, search, field]);

  const data = safe(filtered).slice(0, visible);
  const loadMore = () => setVisible((n) => n + 20);

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <ThemedText style={styles.topTitle}>Patients List</ThemedText>
      </View>

      {/* Top Buttons – aligned right */}
      <View style={styles.topActions}>
        <Pressable style={styles.btnPrimary} onPress={importPatientsFromFile}>
          <MaterialCommunityIcons
            name="database-import"
            size={18}
            color="#fff"
          />
          <ThemedText style={styles.btnText}>Import data</ThemedText>
        </Pressable>

        <Pressable style={styles.btnPrimary} onPress={goToAddPatient}>
          <Ionicons name="add" size={18} color="#fff" />
          <ThemedText style={styles.btnText}>Add patient</ThemedText>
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
              <PatientCard
                patient={item}
                onToggle={() => togglePatient(item.id)}
                onEdit={() => goToEditPatient(item)}
                onDelete={() =>
                  Alert.alert("Delete patient", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deletePatient(item.id),
                    },
                  ])
                }
              />
            ) : (
              <TableRow
                patient={item}
                onToggle={() => togglePatient(item.id)}
                onEdit={() => goToEditPatient(item)}
                onDelete={() =>
                  Alert.alert("Delete patient", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deletePatient(item.id),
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
function parseCsvToPatients(csv: string): Partial<Patient>[] {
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

  const res: Partial<Patient>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = split(lines[i]);
    if (cols.length === 1 && !cols[0]) continue;

    const row: any = {};
    [
      "id",
      "name",
      "clinic",
      "email",
      "mobile",
      "registeredon",
      "registeredOn",
      "active",
    ].forEach((k) => {
      const j = idx(k.toLowerCase());
      if (j >= 0)
        row[k === "registeredon" ? "registeredOn" : k] = cols[j];
    });

    res.push(row);
  }
  return res;
}

/* ---------- UI subcomponents ---------- */

function TableHeader() {
  return (
    <View style={styles.headRow}>
      {[
        "ID",
        "Name",
        "Clinic",
        "Email",
        "Mobile",
        "Registered On",
        "Status",
        "Action",
      ].map((t) => (
        <ThemedText key={t} style={styles.hText}>
          {t}
        </ThemedText>
      ))}
    </View>
  );
}

function TableRow({
  patient,
  onToggle,
  onEdit,
  onDelete,
}: {
  patient: Patient;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.row}>
      <Cell>{patient?.id}</Cell>
      <Cell>{patient?.name}</Cell>
      <Cell>{patient?.clinic}</Cell>
      <Cell>{patient?.email}</Cell>
      <Cell>{patient?.mobile}</Cell>
      <Cell>{patient?.registeredOn || "-"}</Cell>

      <View style={[styles.cell, { alignItems: "center" }]}>
        <Pressable
          onPress={onToggle}
          style={[
            styles.switch,
            patient?.active ? styles.switchOn : styles.switchOff,
          ]}
        >
          <View
            style={[
              styles.knob,
              patient?.active && { alignSelf: "flex-end" },
            ]}
          />
        </Pressable>
      </View>

      <View style={[styles.cell, styles.actions]}>
        <IconBtn name="create-outline" onPress={onEdit} />
        {/* send icon removed */}
        <IconBtn name="trash-outline" onPress={onDelete} />
      </View>
    </View>
  );
}

function PatientCard({
  patient,
  onToggle,
  onEdit,
  onDelete,
}: {
  patient: Patient;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.card}>
      <ThemedText>
        <ThemedText style={styles.k}>ID: </ThemedText>
        {patient?.id}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Name: </ThemedText>
        {patient?.name}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Clinic: </ThemedText>
        {patient?.clinic}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Email: </ThemedText>
        {patient?.email}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Mobile: </ThemedText>
        {patient?.mobile}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Registered On: </ThemedText>
        {patient?.registeredOn || "-"}
      </ThemedText>

      <View style={styles.cardFooter}>
        <View style={styles.badge}>
          <ThemedText style={styles.badgeText}>
            {patient?.active ? "Active" : "Inactive"}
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
              patient?.active ? styles.switchOn : styles.switchOff,
            ]}
          >
            <View
              style={[
                styles.knob,
                patient?.active && { alignSelf: "flex-end" },
              ]}
            />
          </Pressable>
          <IconBtn name="create-outline" onPress={onEdit} />
          {/* send icon removed */}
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

  // aligned to right
  topActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 6,
    alignSelf: "flex-end",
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
    ...Platform.select({
      web: { position: "sticky", zIndex: 1 } as any,
    }),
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
  actions: { flexDirection: "row", gap: 8, justifyContent: "center" },

  switch: {
    width: 50,
    height: 26,
    borderRadius: 26,
    padding: 3,
    justifyContent: "center",
  },
  switchOn: { backgroundColor: "#3A6BB7" },
  switchOff: { backgroundColor: "#CBD5E1" },
  knob: {
    width: 20,
    height: 20,
    borderRadius: 20,
    backgroundColor: "#fff",
  },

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
