// app/(tabs)/encounter-templates.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  FlatList,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ui/ThemedButton";
import * as FileSystem from "expo-file-system";

import templatesSeed from "@/assets/data/encounterTemplates.json";

// ---- Types ----
type EncounterTemplate = {
  id: number | string;
  name: string;
  active: boolean;
};

type FieldKey = "id" | "name" | "status";

const FIELDS: { key: FieldKey; label: string; placeholder: string }[] = [
  {
    key: "id",
    label: "ID",
    placeholder: "Search by ID",
  },
  {
    key: "name",
    label: "Template Name",
    placeholder: "Search by template name",
  },
  {
    key: "status",
    label: "Status",
    placeholder: "Search by status",
  },
];

const { width } = Dimensions.get("window");
const isMobile = width < 768;
const STORE_PATH = `${FileSystem.documentDirectory}encounterTemplates.json`;

const safe = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

/* ---------------- Screen ---------------- */
export default function EncounterTemplateListScreen() {
  const router = useRouter();

  const [templates, setTemplates] = useState<EncounterTemplate[]>([]);

  // Search
  const [field, setField] = useState<FieldKey>("id");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(20);

  // Add/Edit modal
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [tId, setTId] = useState(""); // ID field in popup
  const [tName, setTName] = useState("");

  // ---------- LOAD DATA ----------
  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) {
            setTemplates(parsed);
            return;
          }
        }
        setTemplates(templatesSeed);
      } catch {
        setTemplates(templatesSeed);
      }
    })();
  }, []);

  // Save file
  const saveTemplates = async (list: EncounterTemplate[]) => {
    setTemplates(list);
    await FileSystem.writeAsStringAsync(
      STORE_PATH,
      JSON.stringify(list, null, 2)
    ).catch(() => {});
  };

  // CRUD
  const addTemplate = async (t: EncounterTemplate) => {
    setTemplates((prev) => {
      const updated = [...prev, t];
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      );
      return updated;
    });
  };

  const updateTemplate = async (
    id: string | number,
    t: Partial<EncounterTemplate>
  ) => {
    setTemplates((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, ...t } : d
      );
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      );
      return updated;
    });
  };

  const deleteTemplate = async (id: string | number) => {
    setTemplates((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      );
      return updated;
    });
  };

  // Modal handlers
  const openAddModal = () => {
    setEditingId(null);
    setTId("");
    setTName("");
    setShowForm(true);
  };

  const openEditModal = (tpl: EncounterTemplate) => {
    setEditingId(tpl.id);
    setTId(String(tpl.id));
    setTName(tpl.name);
    setShowForm(true);
  };

  const handleSaveTemplate = async () => {
    if (!tName.trim()) {
      Alert.alert("Missing", "Template name is required.");
      return;
    }

    const idFromInput = tId.trim();
    const nextId =
      templates.length > 0
        ? Math.max(...templates.map((x) => Number(x.id) || 0)) + 1
        : 1;
    let idToUse: string | number;

    if (editingId != null) {
      idToUse = idFromInput || editingId;
      const payload: Partial<EncounterTemplate> = {
        id: idToUse,
        name: tName.trim(),
        active: true,
      };
      await updateTemplate(editingId, payload);
    } else {
      idToUse = idFromInput || nextId;
      const payload: EncounterTemplate = {
        id: idToUse,
        name: tName.trim(),
        active: true,
      };
      await addTemplate(payload);
    }

    setShowForm(false);
  };

  // Filter
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return templates;

    return templates.filter((d) => {
      switch (field) {
        case "id":
          return String(d.id).toLowerCase().includes(q);
        case "name":
          return d.name.toLowerCase().includes(q);
        case "status":
          return (d.active ? "active1true" : "inactive0false").includes(q);
        default:
          return true;
      }
    });
  }, [search, templates, field]);

  const data = safe(filtered).slice(0, visible);
  const loadMore = () => setVisible((v) => v + 20);

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.topBar}>
        <ThemedText style={styles.topTitle}>
          Encounter Template List
        </ThemedText>
      </View>

      {/* Buttons - right side, same background color */}
      <View style={styles.topActions}>
        <Pressable
          style={styles.btnPrimary}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={18} color="#fff" />
          <ThemedText style={styles.btnText}>Back</ThemedText>
        </Pressable>

        <Pressable style={styles.btnPrimary} onPress={openAddModal}>
          <Ionicons name="add" size={18} color="#fff" />
          <ThemedText style={styles.btnText}>
            Add Encounter Template
          </ThemedText>
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Pressable style={styles.dropBtn} onPress={() => setOpen(!open)}>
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
            placeholderTextColor="#A0AEC0"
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
                    style={styles.menuItem}
                  >
                    <ThemedText
                      style={[
                        styles.menuText,
                        field === f.key && {
                          fontWeight: "600",
                          color: "#0F3F8E",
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

      {/* List / Table */}
      <View style={styles.tableCard}>
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          onEndReached={loadMore}
          ListHeaderComponent={!isMobile ? <TableHeader /> : null}
          renderItem={({ item }) =>
            isMobile ? (
              <TemplateCard template={item} router={router} />
            ) : (
              <TableRow template={item} router={router} />
            )
          }
        />
      </View>

      {/* Modal */}
      <Modal visible={showForm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ThemedText type="subtitle">
              {editingId ? "Edit Template" : "Add Template"}
            </ThemedText>

            <TextInput
              placeholder="ID (optional)"
              style={styles.modalInput}
              value={tId}
              onChangeText={setTId}
              placeholderTextColor="#A0AEC0"
            />

            <TextInput
              placeholder="Template Name *"
              style={styles.modalInput}
              value={tName}
              onChangeText={setTName}
              placeholderTextColor="#A0AEC0"
            />

            <View style={styles.modalActions}>
              <ThemedButton
                title="Cancel"
                onPress={() => setShowForm(false)}
              />
              <ThemedButton
                title="Save"
                type="positive"
                onPress={handleSaveTemplate}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------- Subcomponents ---------- */

function TableHeader() {
  return (
    <View style={styles.headRow}>
      <ThemedText style={styles.hText}>ID</ThemedText>
      <ThemedText style={styles.hText}>Template Name</ThemedText>
      <ThemedText style={[styles.hText, styles.hTextAction]}>
        Action
      </ThemedText>
    </View>
  );
}

function TableRow({
  template,
  router,
}: {
  template: EncounterTemplate;
  router: any;
}) {
  return (
    <View style={styles.row}>
      <Cell>{template.id}</Cell>
      <Cell>{template.name}</Cell>

      <View style={[styles.cell, styles.actions]}>
        {/* Send button only, aligned to end with right padding */}
        <IconBtn
          name="send-outline"
          onPress={() => router.push(`/encounter/${template.id}`)}
        />
      </View>
    </View>
  );
}

function TemplateCard({
  template,
  router,
}: {
  template: EncounterTemplate;
  router: any;
}) {
  return (
    <View style={styles.card}>
      <ThemedText>
        <ThemedText style={styles.k}>ID: </ThemedText>
        {template.id}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Template Name: </ThemedText>
        {template.name}
      </ThemedText>

      <View style={styles.cardFooter}>
        <View style={{ flex: 1 }} />
        <View style={styles.cardActions}>
          <IconBtn
            name="send-outline"
            onPress={() => router.push(`/encounter/${template.id}`)}
          />
        </View>
      </View>
    </View>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.cell}>
      <ThemedText style={styles.cellText}>{children}</ThemedText>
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
  screen: { flex: 1, backgroundColor: "#EEF4FB", padding: 16 },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  topTitle: { fontSize: 18, fontWeight: "600" },

  topActions: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
    marginBottom: 8,
  },

  btnPrimary: {
    backgroundColor: "#27354A",
    borderRadius: 32,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  btnText: { color: "#fff", marginLeft: 6 },

  searchContainer: {
    marginTop: 10,
    ...Platform.select({
      web: { position: "relative", zIndex: 20 } as any,
      default: { position: "relative", zIndex: 20 },
    }),
  },

  searchBar: {
    backgroundColor: "#fff",
    borderRadius: 8,
    height: 45,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  dropBtn: {
    backgroundColor: "#E6EEF8",
    paddingHorizontal: 10,
    borderRadius: 6,
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 10,
    ...Platform.select({
      web: { outlineStyle: "none" as any }, // remove black rectangle
      default: {},
    }),
  },
  dropBtnText: { color: "#0F3F8E", fontWeight: "600", fontSize: 13 },

  vDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#D7E1F0",
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    ...Platform.select({
      web: { outlineStyle: "none" as any }, // remove black rectangle
      default: {},
    }),
  },

  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },

  menu: {
    position: "absolute",
    left: 8,
    top: 46,
    width: 220,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D7E1F0",
    zIndex: 30,
  },

  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  menuText: { color: "#0F3F8E", fontSize: 14 },

  tableCard: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 12,
    marginTop: 12,
  },

  headRow: {
    flexDirection: "row",
    backgroundColor: "#E6EEF8",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 6,
  },
  hText: {
    flex: 1,
    color: "#0F3F8E",
    fontWeight: "600",
    fontSize: 14,
  },
  hTextAction: {
    textAlign: "right",
    paddingRight: 12,
  },

  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E6EE",
    paddingVertical: 12,
  },

  cell: { flex: 1 },
  cellText: { color: "#000" },

  iconFrame: {
    width: 32,
    height: 32,
    backgroundColor: "#E6EEF8",
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingRight: 12, // right padding for action column
  },

  // Mobile card per row
  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    marginHorizontal: 2,
    gap: 6,
  },
  k: { fontWeight: "600" },

  cardFooter: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingRight: 12, // right padding for send button in card
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  modalCard: {
    width: 400,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    gap: 10,
  },
  modalInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#C8D3E2",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    marginVertical: 6,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    gap: 10,
  },
});
