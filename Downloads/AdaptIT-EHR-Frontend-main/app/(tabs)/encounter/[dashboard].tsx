import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

/* -------------------------------------------
   CREATABLE DROPDOWN with options list
   - Type text, press Enter to create/select
   - Arrow click toggles dropdown
------------------------------------------- */
const CreatableDropdown = ({
  placeholder,
  options,
  value,
  onChange,
  onCreate,
  onSelectExisting,
}: {
  placeholder: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  onCreate: (v: string) => void;
  onSelectExisting?: (v: string) => void;
}) => {
  const [open, setOpen] = useState(false);

  const trimmed = value.trim();
  const lowerOptions = options.map((o) => o.toLowerCase());
  const filtered = trimmed
    ? options.filter((o) =>
        o.toLowerCase().includes(trimmed.toLowerCase())
      )
    : options;

  const handleSubmit = () => {
    if (!trimmed) return;
    if (!lowerOptions.includes(trimmed.toLowerCase())) {
      onCreate(trimmed);
    } else if (onSelectExisting) {
      onSelectExisting(trimmed);
    } else {
      onChange(trimmed);
    }
    setOpen(false);
  };

  return (
    <View style={s.ddWrapper}>
      <View style={s.dropdownBox}>
        <TextInput
          placeholder={placeholder}
          style={s.dropdownInput}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={handleSubmit}
          autoCapitalize="none"
        />
        <Pressable
          style={s.dropdownIconBtn}
          onPress={() => setOpen((o) => !o)}
        >
          <Ionicons
            name={open ? "chevron-up" : "chevron-down"}
            size={20}
            color="#1A3C6E"
          />
        </Pressable>
      </View>

      {open && (
        <>
          {/* backdrop so tap outside closes menu */}
          <Pressable
            style={s.ddBackdrop}
            onPress={() => setOpen(false)}
          />
          <View style={s.ddMenu}>
            {filtered.length === 0 && (
              <View style={s.ddItem}>
                <Text style={s.ddItemText}>
                  No option. Press Enter to add "{trimmed}"
                </Text>
              </View>
            )}
            {filtered.map((opt) => (
              <Pressable
                key={opt}
                style={({ pressed }) => [
                  s.ddItem,
                  pressed && { backgroundColor: "#EEF4FB" },
                ]}
                onPress={() => {
                  if (onSelectExisting) onSelectExisting(opt);
                  else onChange(opt);
                  setOpen(false);
                }}
              >
                <Text style={s.ddItemText}>{opt}</Text>
              </Pressable>
            ))}

            {trimmed &&
              !lowerOptions.includes(trimmed.toLowerCase()) && (
                <Pressable
                  style={[s.ddItem, { borderTopWidth: StyleSheet.hairlineWidth }]}
                  onPress={() => {
                    onCreate(trimmed);
                    setOpen(false);
                  }}
                >
                  <Text style={[s.ddItemText, { fontWeight: "600" }]}>
                    + Create "{trimmed}"
                  </Text>
                </Pressable>
              )}
          </View>
        </>
      )}
    </View>
  );
};

export default function EncounterDashboard() {
  const router = useRouter();
  const { dashboard } = useLocalSearchParams(); // template ID (unused)

  /* ---------------- State Management ---------------- */

  const [problems, setProblems] = useState<string[]>([]);
  const [problemInput, setProblemInput] = useState("");
  const [problemOptions, setProblemOptions] = useState<string[]>([]);

  const [observations, setObservations] = useState<string[]>([]);
  const [obsInput, setObsInput] = useState("");
  const [obsOptions, setObsOptions] = useState<string[]>([]);

  const [notes, setNotes] = useState<string[]>([]);
  const [noteInput, setNoteInput] = useState("");
  const [notesError, setNotesError] = useState(""); // <-- NEW: notes required warning

  const [prescriptions, setPrescriptions] = useState<
    { name: string; freq: string; duration: string; inst: string }[]
  >([]);

  // Prescription Modal
  const [showModal, setShowModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null); // <-- NEW: edit mode
  const [pName, setPName] = useState("");
  const [pFreq, setPFreq] = useState("");
  const [pDur, setPDur] = useState("");
  const [pInst, setPInst] = useState("");
  const [prescriptionOptions, setPrescriptionOptions] = useState<string[]>([]);

  /* ---------------- Add / Edit Prescription Handler ---------------- */

  const savePrescription = () => {
    if (!pName || !pFreq || !pDur) return;

    const newPres = {
      name: pName,
      freq: pFreq,
      duration: pDur,
      inst: pInst,
    };

    setPrescriptions((prev) => {
      if (editingIndex !== null) {
        // update existing
        return prev.map((item, idx) => (idx === editingIndex ? newPres : item));
      }
      // add new
      return [...prev, newPres];
    });

    setShowModal(false);
    setEditingIndex(null);
    setPName("");
    setPFreq("");
    setPDur("");
    setPInst("");
  };

  const deletePrescription = (index: number) => {
    setPrescriptions((prev) => prev.filter((_, i) => i !== index));
  };

  const openAddPrescriptionModal = () => {
    setEditingIndex(null);
    setPName("");
    setPFreq("");
    setPDur("");
    setPInst("");
    setShowModal(true);
  };

  const openEditPrescriptionModal = (index: number) => {
    const pres = prescriptions[index];
    setEditingIndex(index);
    setPName(pres.name);
    setPFreq(pres.freq);
    setPDur(pres.duration);
    setPInst(pres.inst);
    setShowModal(true);
  };

  const closePrescriptionModal = () => {
    setShowModal(false);
    setEditingIndex(null);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 50 }}>
      {/* ---------------- Header ---------------- */}
      <View style={s.header}>
        <Text style={s.title}>Clinical Detail</Text>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#fff" />
          <Text style={s.backTxt}>Back</Text>
        </Pressable>
      </View>

      {/* ---------------- Problems + Observations + Notes ---------------- */}
      <View style={s.row}>
        {/* PROBLEMS */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Problems</Text>

          {problems.length === 0 ? (
            <Text style={s.empty}>No records found</Text>
          ) : (
            problems.map((p, i) => (
              <View key={i} style={s.itemRow}>
                <Text>
                  {i + 1}. {p}
                </Text>
                <Pressable
                  onPress={() =>
                    setProblems((prev) => prev.filter((x) => x !== p))
                  }
                >
                  <Ionicons name="close" size={18} color="red" />
                </Pressable>
              </View>
            ))
          )}

          <CreatableDropdown
            placeholder="Select Problem"
            options={problemOptions}
            value={problemInput}
            onChange={setProblemInput}
            onCreate={(v) => {
              setProblemOptions((o) =>
                o.includes(v) ? o : [...o, v]
              );
              setProblems((p) =>
                p.includes(v) ? p : [...p, v]
              );
              setProblemInput("");
            }}
            onSelectExisting={(v) => {
              setProblems((p) =>
                p.includes(v) ? p : [...p, v]
              );
              setProblemInput("");
            }}
          />
          <Text style={s.note}>
            Note: Type and press enter to create new problem
          </Text>
        </View>

        {/* OBSERVATIONS */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Observations</Text>

          {observations.length === 0 ? (
            <Text style={s.empty}>No records found</Text>
          ) : (
            observations.map((p, i) => (
              <View key={i} style={s.itemRow}>
                <Text>
                  {i + 1}. {p}
                </Text>
                <Pressable
                  onPress={() =>
                    setObservations((prev) =>
                      prev.filter((x) => x !== p)
                    )
                  }
                >
                  <Ionicons name="close" size={18} color="red" />
                </Pressable>
              </View>
            ))
          )}

          <CreatableDropdown
            placeholder="Select Observation"
            options={obsOptions}
            value={obsInput}
            onChange={setObsInput}
            onCreate={(v) => {
              setObsOptions((o) =>
                o.includes(v) ? o : [...o, v]
              );
              setObservations((p) =>
                p.includes(v) ? p : [...p, v]
              );
              setObsInput("");
            }}
            onSelectExisting={(v) => {
              setObservations((p) =>
                p.includes(v) ? p : [...p, v]
              );
              setObsInput("");
            }}
          />
          <Text style={s.note}>
            Note: Type and press enter to create new observation
          </Text>
        </View>

        {/* NOTES */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Notes</Text>

          {notes.map((n, i) => (
            <View key={i} style={s.itemRow}>
              <Text>
                {i + 1}. {n}
              </Text>
              <Pressable
                onPress={() =>
                  setNotes((prev) => prev.filter((x) => x !== n))
                }
              >
                <Ionicons name="close" size={18} color="red" />
              </Pressable>
            </View>
          ))}

          <TextInput
            placeholder="Enter Notes"
            style={s.notesInput}
            multiline
            value={noteInput}
            onChangeText={(text) => {
              setNoteInput(text);
              if (notesError && text.trim().length > 0) {
                setNotesError("");
              }
            }}
          />

          {/* NEW: Notes required warning */}
          {notesError ? (
            <Text style={s.errorText}>{notesError}</Text>
          ) : null}

          <Pressable
            style={s.addBtn}
            onPress={() => {
              if (!noteInput.trim()) {
                setNotesError("Notes is required");
                return;
              }
              setNotes((prev) => [...prev, noteInput]);
              setNoteInput("");
              setNotesError("");
            }}
          >
            <Text style={s.addTxt}>+ Add</Text>
          </Pressable>
        </View>
      </View>

      {/* ---------------- PRESCRIPTIONS ---------------- */}
      <View style={s.prescriptionCard}>
        {/* Header row with small button (like screenshot) */}
        <View style={s.presHeaderRow}>
          <Text style={s.presTitle}>Prescription</Text>
          <Pressable
            style={s.presAddSmallBtn}
            onPress={openAddPrescriptionModal}
          >
            <Ionicons
              name="add"
              size={18}
              color="#fff"
              style={{ marginRight: 6 }}
            />
            <Text style={s.presAddSmallTxt}>Add Prescription</Text>
          </Pressable>
        </View>

        {/* Table header */}
        <View style={s.presTableHeader}>
          <Text style={[s.presHeaderCell, { flex: 2 }]}>NAME</Text>
          <Text style={s.presHeaderCell}>FREQUENCY</Text>
          <Text style={s.presHeaderCell}>DURATION</Text>
          <Text style={[s.presHeaderCell, { textAlign: "center" }]}>
            ACTION
          </Text>
        </View>

        {/* Table body */}
        {prescriptions.length === 0 ? (
          <View style={s.presTableRow}>
            <Text
              style={[
                s.presCell,
                { flex: 4, textAlign: "center", color: "red" },
              ]}
            >
              No prescription found
            </Text>
          </View>
        ) : (
          prescriptions.map((p, i) => (
            <View key={i} style={s.presTableRow}>
              <Text style={[s.presCell, { flex: 2 }]}>{p.name}</Text>
              <Text style={s.presCell}>{p.freq}</Text>
              <Text style={s.presCell}>{p.duration}</Text>
              <View
                style={[
                  s.presCell,
                  {
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 10,
                  },
                ]}
              >
                {/* NEW: Edit button */}
                <Pressable onPress={() => openEditPrescriptionModal(i)}>
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color="#1A3C6E"
                  />
                </Pressable>

                {/* Delete button */}
                <Pressable onPress={() => deletePrescription(i)}>
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      {/* ---------------- Prescription Modal ---------------- */}
      <Modal visible={showModal} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            {/* Close icon */}
            <Pressable
              style={s.modalClose}
              onPress={closePrescriptionModal}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </Pressable>

            <Text style={s.modalTitle}>
              {editingIndex !== null ? "Edit prescription" : "Add prescription"}
            </Text>

            {/* Two rows of fields (responsive rows with wrap) */}
            <View style={s.modalRow}>
              {/* NAME (dropdown) */}
              <View style={s.modalField}>
                <Text style={s.modalLabel}>Name *</Text>
                <CreatableDropdown
                  placeholder="Select Option"
                  value={pName}
                  options={prescriptionOptions}
                  onChange={setPName}
                  onCreate={(v) => {
                    setPrescriptionOptions((o) =>
                      o.includes(v) ? o : [...o, v]
                    );
                    setPName(v);
                  }}
                  onSelectExisting={(v) => setPName(v)}
                />
                <Text style={s.modalNote}>
                  Note: Type and press enter to create new prescription
                </Text>
              </View>

              {/* FREQUENCY */}
              <View style={s.modalField}>
                <Text style={s.modalLabel}>Frequency *</Text>
                <TextInput
                  placeholder=""
                  style={s.modalPillInput}
                  value={pFreq}
                  onChangeText={setPFreq}
                />
              </View>
            </View>

            <View style={s.modalRow}>
              {/* DURATION */}
              <View style={s.modalField}>
                <Text style={s.modalLabel}>Duration (In Days) *</Text>
                <TextInput
                  placeholder=""
                  style={s.modalPillInput}
                  value={pDur}
                  onChangeText={setPDur}
                  keyboardType="numeric"
                />
              </View>

              {/* INSTRUCTION */}
              <View style={s.modalField}>
                <Text style={s.modalLabel}>Instruction</Text>
                <TextInput
                  placeholder=""
                  style={[s.modalPillInput, s.modalInstructionInput]}
                  value={pInst}
                  onChangeText={setPInst}
                  multiline
                />
              </View>
            </View>

            {/* ACTION BUTTONS */}
            <View style={s.modalActions}>
              <Pressable
                style={s.cancelBtn}
                onPress={closePrescriptionModal}
              >
                <Text style={s.cancelTxt}>Cancel</Text>
              </Pressable>

              <Pressable style={s.saveBtn} onPress={savePrescription}>
                <Ionicons
                  name={editingIndex !== null ? "save-outline" : "add"}
                  size={18}
                  color="#fff"
                  style={{ marginRight: 6 }}
                />
                <Text style={s.saveTxt}>
                  {editingIndex !== null ? "Update" : "Save"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/* ----------------- Styles ------------------- */

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F3F7FB", padding: 20 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: "700", color: "#1A3C6E" },
  backBtn: {
    backgroundColor: "#1A3C6E",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backTxt: { color: "#fff", fontWeight: "600" },

  row: {
    flexDirection: Platform.OS === "web" ? "row" : "column",
    gap: 16,
  },

  card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    minHeight: 240,
    overflow: "visible",
    ...Platform.select({
      web: { zIndex: 1 } as any,
      default: {},
    }),
  },

  cardTitle: { fontWeight: "700", fontSize: 16, marginBottom: 10 },
  empty: { textAlign: "center", color: "red", marginVertical: 10 },

  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },

  /* Creatable dropdown */
  ddWrapper: {
    position: "relative",
    marginTop: 10,
    ...Platform.select({
      web: { zIndex: 1000 } as any,
      default: {},
    }),
  },
  dropdownBox: {
    borderWidth: 1,
    borderColor: "#1A3C6E",
    borderRadius: 30,
    height: 44,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  dropdownInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    borderWidth: 0,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as any,
      default: {},
    }),
  },
  dropdownIconBtn: {
    marginLeft: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  ddBackdrop: {
    position: "absolute",
    top: -16,
    left: -20,
    right: -20,
    bottom: -16,
  },

  ddMenu: {
    position: "absolute",
    top: 48,
    left: 0,
    right: 0,
    maxHeight: 200,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D7E1F0",
    overflow: "hidden",
    ...Platform.select({
      web: {
        zIndex: 2000,
        boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
      } as any,
      default: {
        zIndex: 2000,
        elevation: 6,
      },
    }),
  },

  ddItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#EEF2F7",
    backgroundColor: "#ffffff",
  },
  ddItemText: {
    fontSize: 14,
    color: "#0F172A",
  },

  note: { fontSize: 12, marginTop: 6, color: "#888" },

  notesInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#BFD0E3",
    borderRadius: 8,
    height: 80,
    padding: 8,
    paddingTop: 10,
    marginVertical: 10,
    textAlignVertical: "top",
  },

  errorText: {
    color: "#EF4444",
    fontSize: 12,
    marginBottom: 6,
  },

  addBtn: {
    backgroundColor: "#1A3C6E",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  addTxt: { color: "#fff", fontWeight: "600" },

  /* PRESCRIPTION CARD */
  prescriptionCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    marginTop: 30,
  },
  presHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  presTitle: { fontWeight: "700", fontSize: 16 },
  presAddSmallBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A3C6E",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 24,
  },
  presAddSmallTxt: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },

  presTableHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  presHeaderCell: {
    flex: 1,
    fontSize: 11,
    fontWeight: "700",
    color: "#1A3C6E",
  },
  presTableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  presCell: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 900,
  },
  modalClose: {
    position: "absolute",
    top: 16,
    right: 16,
    zIndex: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
    color: "#1A3C6E",
  },

  modalRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    marginTop: 12,
  },
  modalField: {
    flexBasis: "48%",
    minWidth: "48%",
    flexGrow: 1,
  },
  modalLabel: {
    fontSize: 13,
    marginBottom: 6,
    color: "#1A3C6E",
    fontWeight: "600",
  },
  modalNote: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },
  modalPillInput: {
    borderWidth: 1,
    borderColor: "#1A3C6E",
    borderRadius: 30,
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    fontSize: 14,
    color: "#0F172A",
  },
  modalInstructionInput: {
    height: 70,
    paddingTop: 10,
    textAlignVertical: "top",
  },

  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 24,
  },
  cancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1A3C6E",
    backgroundColor: "#fff",
  },
  cancelTxt: { color: "#1A3C6E", fontWeight: "600" },

  saveBtn: {
    backgroundColor: "#1A3C6E",
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
  },
  saveTxt: { color: "#fff", fontWeight: "700" },
});
