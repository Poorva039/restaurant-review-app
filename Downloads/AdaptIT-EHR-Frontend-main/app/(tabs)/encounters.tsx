// app/(tabs)/encounters.tsx
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ui/ThemedButton";
import { useClinicData } from "@/context/ClinicDataContext";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import encountersSeed from "@/assets/data/encounterslist.json";

// ---- Types ----
type Encounter = {
  id: number | string;
  doctorName: string;
  clinicName: string;
  patientName: string;
  date: string;
  status: string; // "Active", "Completed", etc.
};

type FieldKey =
  | "id"
  | "doctorName"
  | "clinicName"
  | "patientName"
  | "date"
  | "status";

const FIELDS: { key: FieldKey; label: string; placeholder: string }[] = [
  { key: "id",          label: "ID",        placeholder: "Search by ID" },
  { key: "doctorName",  label: "Doctor",    placeholder: "Search by doctor" },
  { key: "clinicName",  label: "Clinic",    placeholder: "Search by clinic" },
  { key: "patientName", label: "Patient",   placeholder: "Search by patient" },
  { key: "date",        label: "Date",      placeholder: "Search by date (YYYY-MM-DD)" },
  { key: "status",      label: "Status",    placeholder: "Search by status" },
];

const { width } = Dimensions.get("window");
const isMobile = width < 768;
const STORE_PATH = `${FileSystem.documentDirectory}encounters.json`;

// null-safe helper
const safe = <T,>(x: T[] | undefined | null): T[] => (Array.isArray(x) ? x : []);

// Status badge style helper
const getStatusStyle = (status: string) => {
  const s = status.toLowerCase();
  if (s.includes("active")) {
    return { backgroundColor: "#D1F2E0" }; // green-ish
  }
  if (s.includes("inactive") || s.includes("cancel")) {
    return { backgroundColor: "#FFE4E6" }; // red-ish
  }
  return { backgroundColor: "#E0EAFF" }; // default bluish
};

export default function EncountersScreen() {
  const ctx = useClinicData();

  // ---------- Persistent local state (fallback + storage) ----------
  const [localEncounters, setLocalEncounters] = useState<Encounter[]>(
    Array.isArray(encountersSeed) ? (encountersSeed as Encounter[]) : []
  );

  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) setLocalEncounters(parsed as Encounter[]);
        }
      } catch {
        // ignore, fallback to seed
      }
    })();
  }, []);

  const saveEncounters = async (list: Encounter[]) => {
    try {
      await FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(list, null, 2)
      );
    } catch (e) {
      console.warn("Failed to save encounters.json:", e);
    }
  };

  // Prefer context if it has encounters; else use local JSON/persisted
  const encountersFromCtx = Array.isArray((ctx as any)?.encounters)
    ? ((ctx as any).encounters as Encounter[])
    : [];
  const encounters = encountersFromCtx.length > 0 ? encountersFromCtx : localEncounters;

  // ----- local fallback CRUD -----
  const addEncounterFallback = async (enc: any) => {
    setLocalEncounters((prev) => {
      const nextId = prev.length ? Math.max(...prev.map((d) => Number(d.id) || 0)) + 1 : 1;
      const updated = [...prev, { id: nextId, ...enc }];
      saveEncounters(updated);
      return updated;
    });
  };

  const updateEncounterFallback = async (id: any, enc: any) => {
    setLocalEncounters((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, ...enc } : d
      );
      saveEncounters(updated);
      return updated;
    });
  };

  const deleteEncounterFallback = async (id: any) => {
    setLocalEncounters((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      saveEncounters(updated);
      return updated;
    });
  };

  const addEncounter =
    (ctx as any)?.addEncounter ?? addEncounterFallback;
  const updateEncounter =
    (ctx as any)?.updateEncounter ?? updateEncounterFallback;
  const deleteEncounter =
    (ctx as any)?.deleteEncounter ?? deleteEncounterFallback;

  // ---------- Import (Web + Android) ----------
  const importEncountersFromFile =
    (ctx as any)?.importEncountersFromCSV ??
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

        let imported: Partial<Encounter>[] = [];
        const lowerName = (file.name || "").toLowerCase();

        if (lowerName.endsWith(".json")) {
          const parsed = JSON.parse(content);
          if (!Array.isArray(parsed))
            throw new Error("JSON must be an array of encounters.");
          imported = parsed;
        } else if (lowerName.endsWith(".csv") || file.mimeType === "text/csv") {
          imported = parseCsvToEncounters(content);
        } else {
          const parsed = JSON.parse(content);
          if (!Array.isArray(parsed))
            throw new Error("Unsupported file. Use .json or .csv");
          imported = parsed;
        }

        const normalized: Encounter[] = imported
          .map((e) => ({
            id: e.id ?? "",
            doctorName: (e.doctorName ?? "").toString().trim(),
            clinicName: (e.clinicName ?? "").toString().trim(),
            patientName: (e.patientName ?? "").toString().trim(),
            date: (e.date ?? "").toString().trim(),
            status: (e.status ?? "").toString().trim() || "Active",
          }))
          .filter(
            (e) =>
              e.doctorName && e.clinicName && e.patientName && e.date
          );

        setLocalEncounters((prev) => {
          let maxId = prev.reduce(
            (m, x) => Math.max(m, Number(x.id) || 0),
            0
          );
          const keySet = new Set(
            prev.map(
              (x) =>
                `${x.doctorName}|${x.patientName}|${x.date}`.toLowerCase()
            )
          );
          const toAdd = normalized
            .filter(
              (x) =>
                !keySet.has(
                  `${x.doctorName}|${x.patientName}|${x.date}`.toLowerCase()
                )
            )
            .map((x) => ({
              ...x,
              id: x.id && Number(x.id) > 0 ? x.id : ++maxId,
            }));

          const updated = [...prev, ...toAdd];
          saveEncounters(updated);
          Alert.alert("Imported", `Added ${toAdd.length} encounter(s).`);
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

  // Add/Edit modal state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [eDoctor, setEDoctor] = useState("");
  const [eClinic, setEClinic] = useState("AdaptIT Sample Clinic 3");
  const [ePatient, setEPatient] = useState("");
  const [eDate, setEDate] = useState("");
  const [eStatus, setEStatus] = useState("Active");

  const openAddModal = () => {
    setEditingId(null);
    setEDoctor("");
    setEClinic("AdaptIT Sample Clinic 3");
    setEPatient("");
    setEDate("");
    setEStatus("Active");
    setShowForm(true);
  };

  const openEditModal = (encounter: Encounter) => {
    setEditingId(encounter.id);
    setEDoctor(encounter.doctorName ?? "");
    setEClinic(encounter.clinicName ?? "");
    setEPatient(encounter.patientName ?? "");
    setEDate(encounter.date ?? "");
    setEStatus(encounter.status ?? "Active");
    setShowForm(true);
  };

  const handleSaveEncounter = async () => {
    if (!eDoctor.trim() || !eClinic.trim() || !ePatient.trim() || !eDate.trim()) {
      Alert.alert("Missing fields", "Please fill all required fields (*)");
      return;
    }
    const payload = {
      doctorName: eDoctor.trim(),
      clinicName: eClinic.trim(),
      patientName: ePatient.trim(),
      date: eDate.trim(),
      status: eStatus.trim() || "Active",
    };
    if (editingId != null) {
      await updateEncounter(editingId, payload);
    } else {
      await addEncounter(payload);
    }
    setShowForm(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return encounters;
    return encounters.filter((e: any) => {
      switch (field) {
        case "id":
          return String(e?.id ?? "").toLowerCase().includes(q);
        case "doctorName":
          return (e?.doctorName ?? "").toLowerCase().includes(q);
        case "clinicName":
          return (e?.clinicName ?? "").toLowerCase().includes(q);
        case "patientName":
          return (e?.patientName ?? "").toLowerCase().includes(q);
        case "date":
          return (e?.date ?? "").toLowerCase().includes(q);
        case "status":
          return (e?.status ?? "").toLowerCase().includes(q);
        default:
          return true;
      }
    });
  }, [encounters, search, field]);

  const data = safe(filtered).slice(0, visible);

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <ThemedText style={styles.topTitle}>Encounters List</ThemedText>
      </View>

      {/* Top Buttons (right aligned) */}
      <View style={styles.topActions}>
        <Pressable style={styles.btnPrimary} onPress={importEncountersFromFile}>
          <MaterialCommunityIcons
            name="database-import"
            size={18}
            color="#fff"
          />
          <ThemedText style={styles.btnText}>Import data</ThemedText>
        </Pressable>

        <Pressable style={styles.btnPrimary} onPress={openAddModal}>
          <Ionicons name="add" size={18} color="#fff" />
          <ThemedText style={styles.btnText}>Add encounter</ThemedText>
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
              <EncounterCard
                encounter={item}
                onEdit={() => openEditModal(item)}
                onDelete={() =>
                  Alert.alert("Delete encounter", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deleteEncounter(item.id),
                    },
                  ])
                }
              />
            ) : (
              <TableRow
                encounter={item}
                onEdit={() => openEditModal(item)}
                onDelete={() =>
                  Alert.alert("Delete encounter", "Are you sure?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => deleteEncounter(item.id),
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

      {/* Add/Edit Encounter Modal */}
      <Modal
        visible={showForm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ThemedText type="subtitle">
              {editingId != null ? "Edit encounter" : "Add encounter"}
            </ThemedText>

            <TextInput
              placeholder="Doctor *"
              style={styles.modalInput}
              value={eDoctor}
              onChangeText={setEDoctor}
            />
            <TextInput
              placeholder="Clinic *"
              style={styles.modalInput}
              value={eClinic}
              onChangeText={setEClinic}
            />
            <TextInput
              placeholder="Patient *"
              style={styles.modalInput}
              value={ePatient}
              onChangeText={setEPatient}
            />
            <TextInput
              placeholder="Date * (YYYY-MM-DD)"
              style={styles.modalInput}
              value={eDate}
              onChangeText={setEDate}
            />
            <TextInput
              placeholder="Status (e.g., Active, Completed)"
              style={styles.modalInput}
              value={eStatus}
              onChangeText={setEStatus}
            />

            <View style={styles.modalActions}>
              <ThemedButton title="Cancel" onPress={() => setShowForm(false)} />
              <ThemedButton
                title="Save"
                type="positive"
                onPress={handleSaveEncounter}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------- CSV parser ---------- */
function parseCsvToEncounters(csv: string): Partial<Encounter>[] {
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

  const res: Partial<Encounter>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = split(lines[i]);
    if (cols.length === 1 && !cols[0]) continue;

    const row: any = {};
    ["id", "doctorname", "clinicname", "patientname", "date", "status"].forEach(
      (k) => {
        const j = idx(k);
        if (j >= 0) {
          if (k === "doctorname") row["doctorName"] = cols[j];
          else if (k === "clinicname") row["clinicName"] = cols[j];
          else if (k === "patientname") row["patientName"] = cols[j];
          else row[k] = cols[j];
        }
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
      {["ID", "Doctor", "Clinic", "Patient", "Date", "Status", "Action"].map(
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
  encounter,
  onEdit,
  onDelete,
}: {
  encounter: Encounter;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.row}>
      <Cell>{encounter?.id}</Cell>
      <Cell>{encounter?.doctorName}</Cell>
      <Cell>{encounter?.clinicName}</Cell>
      <Cell>{encounter?.patientName}</Cell>
      <Cell>{encounter?.date}</Cell>

      <View style={[styles.cell, { alignItems: "flex-start" }]}>
        <View style={[styles.badge, getStatusStyle(encounter?.status || "")]}>
          <ThemedText style={styles.badgeText}>
            {encounter?.status || "-"}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.cell, styles.actions]}>
        <IconBtn name="create-outline" onPress={onEdit} />
        {/* send-outline removed per requirement */}
        <IconBtn name="trash-outline" onPress={onDelete} />
      </View>
    </View>
  );
}

function EncounterCard({
  encounter,
  onEdit,
  onDelete,
}: {
  encounter: Encounter;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.card}>
      <ThemedText>
        <ThemedText style={styles.k}>ID: </ThemedText>
        {encounter?.id}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Doctor: </ThemedText>
        {encounter?.doctorName}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Clinic: </ThemedText>
        {encounter?.clinicName}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Patient: </ThemedText>
        {encounter?.patientName}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Date: </ThemedText>
        {encounter?.date}
      </ThemedText>

      <View style={styles.cardFooter}>
        <View style={[styles.badge, getStatusStyle(encounter?.status || "")]}>
          <ThemedText style={styles.badgeText}>
            {encounter?.status || "-"}
          </ThemedText>
        </View>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <IconBtn name="create-outline" onPress={onEdit} />
          {/* send-outline removed per requirement */}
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

/* ---------- Styles (same as doctors.tsx) ---------- */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#EEF4FB", padding: 16, gap: 12 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topTitle: { color: "#000", fontSize: 18, fontWeight: "600" },

  // Buttons aligned to the right
  topActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 6,
    justifyContent: "flex-end",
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
    ...Platform.select({
      web: {
        outlineStyle: "none" as any,
      },
      default: {},
    }),
  },
  dropBtnText: { color: "#0F3F8E", fontSize: 13, fontWeight: "600" },
  vDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#D7E1F0",
    marginRight: 10,
  },
  // Remove black rectangle (focus outline) on web
  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 14,
    color: "#000",
    ...Platform.select({
      web: {
        outlineStyle: "none" as any,
      },
      default: {},
    }),
  },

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
  actions: { flexDirection: "row", gap: 8, justifyContent: "center" },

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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { color: "#024C1A", fontSize: 12, fontWeight: "600" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    width: 420,
    maxWidth: "100%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  modalInput: {
    backgroundColor: "#fff",
    borderColor: "#C8D3E2",
    borderWidth: 1,
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 10,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
  },
});

export {};
