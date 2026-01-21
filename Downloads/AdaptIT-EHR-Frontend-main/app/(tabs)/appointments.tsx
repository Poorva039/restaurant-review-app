// app/(tabs)/appointments.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ui/ThemedButton";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

import appointmentsSeedRaw from "@/assets/data/appointments.json";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface Appointment {
  id: number | string;
  date: string; // e.g. "2024-04-13"
  slot?: string; // "15:00 - 16:00"
  patientName: string;
  doctorName: string;
  service: string;
  charge: string;
  paymentMode: string;
  status: string;
  description?: string;
  tax?: string;
  serviceDetail?: string;
}

type SegmentKey = "all" | "upcoming" | "past";
type FormMode = "add" | "edit" | "view";

const appointmentsSeed = appointmentsSeedRaw as Appointment[];

const { width } = Dimensions.get("window");
const isMobile = width < 768;
const STORE_PATH = `${FileSystem.documentDirectory}appointments.json`;

const STATUS_OPTIONS = ["Booked", "Completed", "Cancelled"];

const SAFE = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

const uniq = (arr: string[]): string[] =>
  Array.from(new Set(arr.filter((x) => x && x.trim().length))).sort();

/* ------------------------------------------------------------------ */
/* Filter dropdown component                                          */
/* ------------------------------------------------------------------ */

interface FilterDropdownProps {
  placeholder: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({
  placeholder,
  value,
  options,
  onChange,
}) => {
  const [open, setOpen] = useState(false);

  const label = value || placeholder;

  const handleSelect = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const handleClear = () => {
    onChange("");
    setOpen(false);
  };

  return (
    <View style={styles.filterDdWrapper}>
      <Pressable
        style={styles.filterDdBox}
        onPress={() => setOpen((o) => !o)}
      >
        <ThemedText
          style={[
            styles.filterDdText,
            !value && { color: "#9CA3AF" },
          ]}
        >
          {label}
        </ThemedText>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color="#1F2937"
        />
      </Pressable>

      {open && (
        <>
          {/* local backdrop so tap outside closes */}
          <Pressable
            style={styles.filterDdBackdrop}
            onPress={() => setOpen(false)}
          />
          <View style={styles.filterDdMenu}>
            <Pressable style={styles.filterDdItem} onPress={handleClear}>
              <ThemedText style={styles.filterDdClearText}>
                Clear
              </ThemedText>
            </Pressable>
            {options.map((opt) => (
              <Pressable
                key={opt}
                style={styles.filterDdItem}
                onPress={() => handleSelect(opt)}
              >
                <ThemedText style={styles.filterDdItemText}>
                  {opt}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [segment, setSegment] = useState<SegmentKey>("upcoming");

  // filter fields
  const [fDate, setFDate] = useState<string>("");
  const [fPatient, setFPatient] = useState<string>("");
  const [fDoctor, setFDoctor] = useState<string>("");
  const [fStatus, setFStatus] = useState<string>("");

  const [visible, setVisible] = useState<number>(20);

  // Add/Edit/View modal state
  const [showForm, setShowForm] = useState<boolean>(false);
  const [formMode, setFormMode] = useState<FormMode>("add");
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [aDoctor, setADoctor] = useState<string>("");
  const [aService, setAService] = useState<string>("");
  const [aDate, setADate] = useState<string>("");
  const [aPatient, setAPatient] = useState<string>("");
  const [aStatus, setAStatus] = useState<string>("Booked");
  const [aTax, setATax] = useState<string>("");
  const [aServiceDetail, setAServiceDetail] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const isViewMode = formMode === "view";

  const timeSlots: string[] = [
    "09:00 - 10:00",
    "10:00 - 11:00",
    "11:00 - 12:00",
    "13:00 - 14:00",
    "14:00 - 15:00",
    "15:00 - 16:00",
  ];

  /* ---------- load initial data ---------- */
  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt) as Appointment[];
          if (Array.isArray(parsed)) {
            setAppointments(parsed);
            return;
          }
        }
        if (Array.isArray(appointmentsSeed)) {
          setAppointments(appointmentsSeed);
        }
      } catch {
        if (Array.isArray(appointmentsSeed)) {
          setAppointments(appointmentsSeed);
        }
      }
    })();
  }, []);

  const saveAppointments = async (list: Appointment[]) => {
    setAppointments(list);
    try {
      await FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(list, null, 2)
      );
    } catch (e) {
      console.warn("Failed to save appointments.json:", e);
    }
  };

  /* ---------- helpers ---------- */

  const toDate = (value: string | Date | null | undefined): Date | null => {
    if (!value) return null;
    if (value instanceof Date && !isNaN(value.getTime())) return value;
    const s = String(value).trim();
    const iso = new Date(s);
    if (!isNaN(iso.getTime())) return iso;

    const parts = s.split(/[-/]/);
    if (parts.length === 3) {
      const [dStr, mStr, yStr] = parts;
      const dt = new Date(
        Number(yStr),
        Number(mStr) - 1,
        Number(dStr)
      );
      if (!isNaN(dt.getTime())) return dt;
    }
    return null;
  };

  const formatDateDisplay = (
    value: string | Date | null | undefined
  ): string => {
    const d = toDate(value);
    if (!d) return (value as string) || "";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const nextId = (list: Appointment[]): number => {
    if (!list.length) return 1;
    return (
      list.reduce(
        (m: number, x: Appointment) => Math.max(m, Number(x.id) || 0),
        0
      ) + 1
    );
  };

  const eqCI = (a: string, b: string) =>
    a.toLowerCase() === b.toLowerCase();

  /* ---------- CRUD ---------- */

  const addAppointment = async (payload: Omit<Appointment, "id">) => {
    const updated: Appointment[] = [
      ...appointments,
      { id: nextId(appointments), ...payload },
    ];
    await saveAppointments(updated);
  };

  const updateAppointment = async (
    id: number | string,
    payload: Partial<Appointment>
  ) => {
    const updated = appointments.map((a: Appointment) =>
      String(a.id) === String(id) ? { ...a, ...payload } : a
    );
    await saveAppointments(updated);
  };

  const deleteAppointment = async (id: number | string) => {
    const updated = appointments.filter(
      (a: Appointment) => String(a.id) !== String(id)
    );
    await saveAppointments(updated);
  };

  // unified delete handler for web + mobile
  const handleDeletePress = (id: number | string) => {
    if (Platform.OS === "web") {
      const ok =
        typeof window !== "undefined"
          ? window.confirm("Delete this appointment?")
          : true;
      if (ok) {
        deleteAppointment(id);
      }
    } else {
      Alert.alert("Delete appointment", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteAppointment(id),
        },
      ]);
    }
  };

  /* ---------- import ---------- */

  const importAppointmentsFromFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        type:
          Platform.OS === "web"
            ? (["text/csv", "application/json", "text/plain"] as any)
            : "*/*",
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];
      const uri = file.uri;
      const content = await FileSystem.readAsStringAsync(uri);
      const nameLower = (file.name || "").toLowerCase();

      let imported: Partial<Appointment>[] = [];
      if (nameLower.endsWith(".json")) {
        const parsed = JSON.parse(content) as Partial<Appointment>[];
        if (!Array.isArray(parsed))
          throw new Error("JSON must be an array of appointments");
        imported = parsed;
      } else if (nameLower.endsWith(".csv") || file.mimeType === "text/csv") {
        imported = parseCsvToAppointments(content);
      } else {
        const parsed = JSON.parse(content) as Partial<Appointment>[];
        if (!Array.isArray(parsed))
          throw new Error("Unsupported file. Use .json or .csv");
        imported = parsed;
      }

      const normalized: Appointment[] = SAFE(imported)
        .map((a: Partial<Appointment>) => ({
          id: a.id ?? "",
          date: (a.date as string) || (a as any).appointmentDate || "",
          slot: (a.slot as string) || (a as any).timeSlot || "",
          patientName:
            (a.patientName as string) ||
            ((a as any).patient as string) ||
            "",
          doctorName:
            (a.doctorName as string) ||
            ((a as any).doctor as string) ||
            "",
          service:
            (a.service as string) ||
            ((a as any).services as string) ||
            "",
          charge:
            (a.charge as string) ||
            ((a as any).charges as string) ||
            "",
          paymentMode:
            (a.paymentMode as string) ||
            ((a as any).payment as string) ||
            "",
          status: (a.status as string) || "Booked",
          description: (a.description as string) || "",
          tax: (a.tax as string) || "",
          serviceDetail: (a.serviceDetail as string) || "",
        }))
        .filter(
          (x: Appointment) =>
            x.patientName.trim().length > 0 &&
            x.doctorName.trim().length > 0
        );

      let maxId = appointments.reduce(
        (m: number, x: Appointment) => Math.max(m, Number(x.id) || 0),
        0
      );
      const existingKey = new Set(
        appointments.map(
          (x: Appointment) =>
            `${(x.patientName || "").toLowerCase()}|${
              (x.date || "").toLowerCase()
            }`
        )
      );

      const toAdd: Appointment[] = normalized
        .filter(
          (x: Appointment) =>
            !existingKey.has(
              `${x.patientName.toLowerCase()}|${
                (x.date || "").toLowerCase()
              }`
            )
        )
        .map((x: Appointment) => ({
          ...x,
          id: x.id && Number(x.id) > 0 ? x.id : ++maxId,
        }));

      const updated = [...appointments, ...toAdd];
      await saveAppointments(updated);
      Alert.alert("Imported", `Added ${toAdd.length} appointment(s).`);
    } catch (e: any) {
      Alert.alert("Import error", e?.message ?? "Failed to import file.");
    }
  };

  /* ---------- modal helpers ---------- */

  const resetForm = () => {
    setEditingId(null);
    setADoctor("");
    setAService("");
    setADate("");
    setAPatient("");
    setAStatus("Booked");
    setATax("");
    setAServiceDetail("");
    setSelectedSlot(null);
  };

  const openAddModal = () => {
    setFormMode("add");
    resetForm();
    setShowForm(true);
  };

  const openEditModal = (appt: Appointment, mode: FormMode = "edit") => {
    setFormMode(mode);
    setEditingId(appt.id);
    setADoctor(appt.doctorName || "");
    setAService(appt.service || "");
    setADate(formatDateDisplay(appt.date) || "");
    setAPatient(appt.patientName || "");
    setAStatus(appt.status || "Booked");
    setATax(appt.tax || "");
    setAServiceDetail(appt.serviceDetail || appt.description || "");
    setSelectedSlot(appt.slot || null);
    setShowForm(true);
  };

  const handleSaveForm = async () => {
    if (isViewMode) {
      setShowForm(false);
      return;
    }

    if (!aDoctor.trim() || !aService.trim() || !aDate.trim() || !aPatient.trim()) {
      Alert.alert(
        "Missing fields",
        "Doctor, Service, Appointment Date and Patient are required."
      );
      return;
    }
    if (!selectedSlot) {
      Alert.alert("Select slot", "Please select an available slot.");
      return;
    }

    const payload: Omit<Appointment, "id"> = {
      date: aDate.trim(),
      slot: selectedSlot,
      patientName: aPatient.trim(),
      doctorName: aDoctor.trim(),
      service: aService.trim(),
      charge: "$0CAD",
      paymentMode: "Manual",
      status: aStatus.trim() || "Booked",
      description: aServiceDetail.trim() || "No Records Found",
      tax: aTax.trim(),
      serviceDetail: aServiceDetail.trim(),
    };

    if (editingId != null && formMode === "edit") {
      await updateAppointment(editingId, payload);
    } else if (formMode === "add") {
      await addAppointment(payload);
    }

    setShowForm(false);
    resetForm();
  };

  /* ---------- dropdown filter options ---------- */

  const dateOptions = useMemo(
    () => uniq(SAFE(appointments).map((a) => formatDateDisplay(a.date))),
    [appointments]
  );
  const patientOptions = useMemo(
    () => uniq(SAFE(appointments).map((a) => a.patientName || "")),
    [appointments]
  );
  const doctorOptions = useMemo(
    () => uniq(SAFE(appointments).map((a) => a.doctorName || "")),
    [appointments]
  );
  const statusOptions = useMemo(
    () => uniq(SAFE(appointments).map((a) => a.status || "")),
    [appointments]
  );

  /* ---------- filtered list ---------- */

  const filtered: Appointment[] = useMemo(() => {
    let list: Appointment[] = SAFE<Appointment>(appointments);

    const now = new Date();
    list = list.filter((a: Appointment) => {
      const d = toDate(a.date);
      if (!d) return true;
      const dOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const todayOnly = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );
      if (segment === "upcoming") return dOnly >= todayOnly;
      if (segment === "past") return dOnly < todayOnly;
      return true;
    });

    if (fDate) {
      list = list.filter(
        (a: Appointment) => formatDateDisplay(a.date) === fDate
      );
    }
    if (fPatient) {
      list = list.filter((a: Appointment) =>
        eqCI(a.patientName || "", fPatient)
      );
    }
    if (fDoctor) {
      list = list.filter((a: Appointment) =>
        eqCI(a.doctorName || "", fDoctor)
      );
    }
    if (fStatus) {
      list = list.filter((a: Appointment) =>
        eqCI(a.status || "", fStatus)
      );
    }

    return list;
  }, [appointments, segment, fDate, fPatient, fDoctor, fStatus]);

  const data: Appointment[] = SAFE<Appointment>(filtered).slice(0, visible);
  const loadMore = () => setVisible((n) => n + 20);
  const hasData = data.length > 0;

  const modalTitle =
    formMode === "add"
      ? "Add appointment"
      : formMode === "edit"
      ? "Edit appointment"
      : "Appointment details";

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <View style={styles.screen}>
      {/* Filters card */}
      <View style={styles.filtersCard}>
        <View style={styles.filtersHeaderRow}>
          <ThemedText style={styles.filtersTitle}>Filters</ThemedText>

          <Pressable
            style={styles.applyFilterBtn}
            onPress={() => setShowFilters((v) => !v)}
          >
            <Ionicons
              name={showFilters ? "remove-outline" : "add-outline"}
              size={18}
              color="#fff"
            />
            <ThemedText style={styles.applyFilterText}>
              {showFilters ? "Close filter" : "Apply filters"}
            </ThemedText>
          </Pressable>
        </View>

        {showFilters && (
          <View style={styles.filtersBody}>
            <View style={styles.filtersRow}>
              <View style={styles.filterField}>
                <ThemedText style={styles.filterLabel}>Select Date</ThemedText>
                <FilterDropdown
                  placeholder="Date"
                  value={fDate}
                  options={dateOptions}
                  onChange={setFDate}
                />
              </View>

              <View style={styles.filterField}>
                <ThemedText style={styles.filterLabel}>Select Patient</ThemedText>
                <FilterDropdown
                  placeholder="Patient"
                  value={fPatient}
                  options={patientOptions}
                  onChange={setFPatient}
                />
              </View>

              <View style={styles.filterField}>
                <ThemedText style={styles.filterLabel}>Select status</ThemedText>
                <FilterDropdown
                  placeholder="Status"
                  value={fStatus}
                  options={statusOptions}
                  onChange={setFStatus}
                />
              </View>

              <View style={styles.filterField}>
                <ThemedText style={styles.filterLabel}>Select doctor</ThemedText>
                <FilterDropdown
                  placeholder="Select doctor"
                  value={fDoctor}
                  options={doctorOptions}
                  onChange={setFDoctor}
                />
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Appointment header */}
      <View style={styles.appointmentHeaderCard}>
        <View
          style={[
            styles.appointmentHeaderTopRow,
            isMobile && {
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 10,
            },
          ]}
        >
          <View style={styles.segmentRow}>
            {(["all", "upcoming", "past"] as SegmentKey[]).map((key) => (
              <Pressable
                key={key}
                style={[
                  styles.segmentChip,
                  segment === key && styles.segmentChipActive,
                ]}
                onPress={() => setSegment(key)}
              >
                <ThemedText
                  style={[
                    styles.segmentText,
                    segment === key && styles.segmentTextActive,
                  ]}
                >
                  {key === "all"
                    ? "all"
                    : key.charAt(0).toUpperCase() + key.slice(1)}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <View
            style={[
              styles.appointmentButtonsRow,
              isMobile && {
                alignSelf: "stretch",
                justifyContent: "flex-start",
              },
            ]}
          >
            <Pressable style={styles.primaryBtn} onPress={openAddModal}>
              <Ionicons name="add" size={18} color="#fff" />
              <ThemedText style={styles.primaryBtnText}>
                Add appointment
              </ThemedText>
            </Pressable>

            <Pressable
              style={styles.primaryBtn}
              onPress={importAppointmentsFromFile}
            >
              <MaterialCommunityIcons
                name="database-import"
                size={18}
                color="#fff"
              />
              <ThemedText style={styles.primaryBtnText}>Import data</ThemedText>
            </Pressable>
          </View>
        </View>

        {/* WEB table header */}
        {!isMobile && (
          <View style={styles.tableHeaderRow}>
            <View style={styles.colPatient}>
              <ThemedText style={styles.tableHeaderText}>
                Patient Name
              </ThemedText>
            </View>
            <View style={styles.colGeneric}>
              <ThemedText style={styles.tableHeaderText}>Services</ThemedText>
            </View>
            <View style={styles.colGeneric}>
              <ThemedText style={styles.tableHeaderText}>Charges</ThemedText>
            </View>
            <View style={styles.colGeneric}>
              <ThemedText style={styles.tableHeaderText}>
                Payment Mode
              </ThemedText>
            </View>
            <View style={styles.colStatus}>
              <ThemedText style={styles.tableHeaderText}>Status</ThemedText>
            </View>
            <View style={styles.colAction}>
              <ThemedText style={styles.tableHeaderText}>Action</ThemedText>
            </View>
          </View>
        )}
      </View>

      {/* Appointment list */}
      <View style={styles.listCard}>
        {hasData ? (
          <FlatList
            data={data}
            keyExtractor={(item: Appointment) => String(item.id)}
            renderItem={({ item }) =>
              isMobile ? (
                <AppointmentCard
                  appt={item}
                  onView={() => openEditModal(item, "view")}
                  onEdit={() => openEditModal(item, "edit")}
                  onDelete={() => handleDeletePress(item.id)}
                />
              ) : (
                <AppointmentRow
                  appt={item}
                  onView={() => openEditModal(item, "view")}
                  onEdit={() => openEditModal(item, "edit")}
                  onDelete={() => handleDeletePress(item.id)}
                  formatDateDisplay={formatDateDisplay}
                />
              )
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.2}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 24 }}
            style={{ flex: 1 }}
          />
        ) : (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyStateText}>
              No Appointments Found
            </ThemedText>
          </View>
        )}
      </View>

      {/* Add/Edit/View appointment modal */}
      <Modal
        visible={showForm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForm(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            isMobile && styles.modalOverlayMobile,
          ]}
        >
          <View
            style={[
              styles.modalContainer,
              isMobile && styles.modalContainerMobile,
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <ThemedText style={styles.modalTitle}>{modalTitle}</ThemedText>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => setShowForm(false)}
              >
                <Ionicons name="remove-outline" size={18} color="#fff" />
                <ThemedText style={styles.primaryBtnText}>Close form</ThemedText>
              </Pressable>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalInnerRow}>
                <View style={styles.modalLeftCol}>
                  <ThemedText style={styles.modalLabel}>Doctor *</ThemedText>
                  <TextInput
                    placeholder="Select doctor"
                    value={aDoctor}
                    onChangeText={setADoctor}
                    style={styles.modalInput}
                    editable={!isViewMode}
                  />

                  <ThemedText style={styles.modalLabel}>Service *</ThemedText>
                  <TextInput
                    placeholder="Search"
                    value={aService}
                    onChangeText={setAService}
                    style={styles.modalInput}
                    editable={!isViewMode}
                  />

                  <ThemedText style={styles.modalLabel}>
                    Appointment Date *
                  </ThemedText>
                  <TextInput
                    placeholder="DD-MM-YYYY"
                    value={aDate}
                    onChangeText={setADate}
                    style={styles.modalInput}
                    editable={!isViewMode}
                  />

                  <ThemedText style={styles.modalLabel}>Patient *</ThemedText>
                  <TextInput
                    placeholder="Select patient"
                    value={aPatient}
                    onChangeText={setAPatient}
                    style={styles.modalInput}
                    editable={!isViewMode}
                  />

                  <ThemedText style={styles.modalLabel}>Status *</ThemedText>
                  <View style={styles.statusRow}>
                    {STATUS_OPTIONS.map((s) => {
                      const active = aStatus === s;
                      return (
                        <Pressable
                          key={s}
                          style={[
                            styles.statusChip,
                            active && styles.statusChipActive,
                            isViewMode && { opacity: 0.6 },
                          ]}
                          disabled={isViewMode}
                          onPress={() => setAStatus(s)}
                        >
                          <ThemedText
                            style={[
                              styles.statusChipText,
                              active && styles.statusChipTextActive,
                            ]}
                          >
                            {s}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.modalRightCol}>
                  <ThemedText style={styles.modalLabel}>
                    Available Slot *
                  </ThemedText>
                  <View style={styles.slotBox}>
                    {timeSlots.length === 0 ? (
                      <ThemedText style={styles.slotEmptyText}>
                        No time slots found
                      </ThemedText>
                    ) : (
                      <View style={styles.slotGrid}>
                        {timeSlots.map((slot: string) => {
                          const active = selectedSlot === slot;
                          return (
                            <Pressable
                              key={slot}
                              style={[
                                styles.slotChip,
                                active && styles.slotChipActive,
                                isViewMode && { opacity: 0.6 },
                              ]}
                              disabled={isViewMode}
                              onPress={() => setSelectedSlot(slot)}
                            >
                              <ThemedText
                                style={[
                                  styles.slotChipText,
                                  active && styles.slotChipTextActive,
                                ]}
                              >
                                {slot}
                              </ThemedText>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View style={styles.modalBottomRow}>
                <View style={styles.modalBottomCol}>
                  <ThemedText style={styles.modalLabel}>
                    Service Detail
                  </ThemedText>
                  <TextInput
                    placeholder="No service detail found.."
                    value={aServiceDetail}
                    onChangeText={setAServiceDetail}
                    style={[styles.modalInput, { height: 60 }]}
                    multiline
                    editable={!isViewMode}
                  />
                </View>

                <View style={styles.modalBottomCol}>
                  <ThemedText style={styles.modalLabel}>Tax</ThemedText>
                  <TextInput
                    placeholder="No tax found."
                    value={aTax}
                    onChangeText={setATax}
                    style={styles.modalInput}
                    editable={!isViewMode}
                  />
                </View>
              </View>

              <View style={styles.modalFooterRow}>
                {isViewMode ? (
                  <ThemedButton
                    title="Close"
                    onPress={() => setShowForm(false)}
                  />
                ) : (
                  <>
                    <ThemedButton
                      title={formMode === "edit" ? "Update" : "Save"}
                      type="positive"
                      onPress={handleSaveForm}
                    />
                    <ThemedButton
                      title="Cancel"
                      onPress={() => setShowForm(false)}
                    />
                  </>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* CSV parser                                                          */
/* ------------------------------------------------------------------ */

function parseCsvToAppointments(csv: string): Partial<Appointment>[] {
  const lines = csv
    .replace(/\r/g, "")
    .split("\n")
    .filter((l: string) => l.trim().length > 0);
  if (!lines.length) return [];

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

  const res: Partial<Appointment>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = split(lines[i]);
    if (cols.length === 1 && !cols[0]) continue;

    const row: any = {};

    const keys = [
      "id",
      "date",
      "slot",
      "patientname",
      "doctorname",
      "service",
      "services",
      "charge",
      "charges",
      "paymentmode",
      "payment",
      "status",
      "description",
    ];

    keys.forEach((k: string) => {
      const j = idx(k);
      if (j >= 0) row[k] = cols[j];
    });

    res.push({
      id: row.id,
      date: row.date,
      slot: row.slot,
      patientName: row.patientname,
      doctorName: row.doctorname,
      service: row.service || row.services,
      charge: row.charge || row.charges,
      paymentMode: row.paymentmode || row.payment,
      status: row.status,
      description: row.description,
    });
  }

  return res;
}

/* ------------------------------------------------------------------ */
/* List subcomponents                                                  */
/* ------------------------------------------------------------------ */

interface AppointmentRowProps {
  appt: Appointment;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  formatDateDisplay: (value: string | Date | null | undefined) => string;
}

function AppointmentRow({
  appt,
  onView,
  onEdit,
  onDelete,
  formatDateDisplay,
}: AppointmentRowProps) {
  return (
    <View style={styles.tableRow}>
      <View style={styles.colPatient}>
        <ThemedText style={styles.patientNameText}>
          {appt.patientName}
        </ThemedText>
        <ThemedText style={styles.subInfoText}>
          {formatDateDisplay(appt.date)} ({appt.slot || "No slot"})
        </ThemedText>
        <ThemedText style={styles.subInfoText}>
          Doctor : {appt.doctorName || "-"}
        </ThemedText>
        <ThemedText style={styles.subInfoText}>
          Description : {appt.description || "No Records Found"}
        </ThemedText>
      </View>

      <View style={styles.colGeneric}>
        <ThemedText style={styles.mainInfoText}>
          {appt.service || "-"}
        </ThemedText>
      </View>

      <View style={styles.colGeneric}>
        <ThemedText style={styles.mainInfoText}>
          {appt.charge || "$0CAD"}
        </ThemedText>
      </View>

      <View style={styles.colGeneric}>
        <ThemedText style={styles.mainInfoText}>
          {appt.paymentMode || "Manual"}
        </ThemedText>
      </View>

      <View style={styles.colStatus}>
        <View style={styles.statusBadge}>
          <ThemedText style={styles.statusBadgeText}>
            {appt.status || "Booked"}
          </ThemedText>
        </View>
      </View>

      <View style={styles.colAction}>
        <Pressable style={styles.iconBtn} onPress={onView}>
          <Ionicons name="eye-outline" size={18} color="#1D4ED8" />
        </Pressable>
        <Pressable style={styles.iconBtn} onPress={onEdit}>
          <Ionicons name="create-outline" size={18} color="#1D4ED8" />
        </Pressable>
        <Pressable
          style={[styles.iconBtn, { borderColor: "#DC2626" }]}
          onPress={onDelete}
        >
          <Ionicons name="trash-outline" size={18} color="#DC2626" />
        </Pressable>
      </View>
    </View>
  );
}

interface AppointmentCardProps {
  appt: Appointment;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function AppointmentCard({
  appt,
  onView,
  onEdit,
  onDelete,
}: AppointmentCardProps) {
  const initials =
    (appt.patientName || "")
      .trim()
      .split(" ")
      .map((w: string) => w[0])
      .join("")
      .slice(0, 2) || "A";

  return (
    <View style={styles.cardRow}>
      <View style={styles.cardAvatarCircle}>
        <ThemedText style={styles.cardAvatarText}>{initials}</ThemedText>
      </View>

      <View style={{ flex: 1 }}>
        <ThemedText style={styles.cardDateText}>{appt.date}</ThemedText>
        <ThemedText style={styles.cardPatientText}>
          {appt.patientName} {appt.slot ? `(${appt.slot})` : ""}
        </ThemedText>
        <ThemedText style={styles.cardSubText}>
          Doctor : {appt.doctorName || "-"}
        </ThemedText>
        <ThemedText style={styles.cardSubText}>
          Service : {appt.service || "-"}
        </ThemedText>
        <ThemedText style={styles.cardSubText}>
          Charge : {appt.charge || "$0CAD"} • {appt.paymentMode || "Manual"}
        </ThemedText>
        <ThemedText style={styles.cardSubText}>
          Description : {appt.description || "No Records Found"}
        </ThemedText>
      </View>

      <View style={styles.cardRightCol}>
        <View style={styles.statusBadge}>
          <ThemedText style={styles.statusBadgeText}>
            {appt.status || "Booked"}
          </ThemedText>
        </View>
        <View style={styles.cardActionRow}>
          <Pressable style={styles.iconBtn} onPress={onView}>
            <Ionicons name="eye-outline" size={18} color="#1D4ED8" />
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={onEdit}>
            <Ionicons name="create-outline" size={18} color="#1D4ED8" />
          </Pressable>
          <Pressable
            style={[styles.iconBtn, { borderColor: "#DC2626" }]}
            onPress={onDelete}
          >
            <Ionicons name="trash-outline" size={18} color="#DC2626" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#EEF4FB",
    padding: 16,
    gap: 16,
  },

  /* Filters */
  filtersCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    position: "relative",
    zIndex: 10,
    ...Platform.select({
      web: { boxShadow: "0 10px 30px rgba(15,23,42,0.06)" } as any,
      default: { elevation: 3 },
    }),
  },
  filtersHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0F172A",
  },
  applyFilterBtn: {
    backgroundColor: "#132847",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  applyFilterText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  filtersBody: {
    marginTop: 16,
    gap: 12,
  },
  filtersRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  filterField: {
    flexBasis: isMobile ? "48%" : "23%",
    minWidth: isMobile ? "48%" : "23%",
  },
  filterLabel: {
    fontSize: 13,
    marginBottom: 4,
    color: "#0F172A",
  },

  /* Filter dropdown */
  filterDdWrapper: {
    position: "relative",
    marginTop: 2,
    ...Platform.select({
      web: { zIndex: 20 } as any,
      default: {},
    }),
  },
  filterDdBox: {
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    paddingHorizontal: 14,
    backgroundColor: "#F8FAFC",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filterDdText: {
    fontSize: 13,
    color: "#0F172A",
  },
  filterDdBackdrop: {
    position: "absolute",
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
  },
  filterDdMenu: {
    position: "absolute",
    top: 44,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D7E1F0",
    maxHeight: 220,
    overflow: "hidden",
    ...Platform.select({
      web: {
        zIndex: 30,
        boxShadow: "0 12px 30px rgba(15,23,42,0.15)",
      } as any,
      default: {
        elevation: 5,
        zIndex: 30,
      },
    }),
  },
  filterDdItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#EEF2F7",
    backgroundColor: "#ffffff",
  },
  filterDdItemText: {
    fontSize: 13,
    color: "#0F172A",
  },
  filterDdClearText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#DC2626",
  },

  /* Header over table */
  appointmentHeaderCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: "relative",
    zIndex: 5,
    ...Platform.select({
      web: { boxShadow: "0 10px 30px rgba(15,23,42,0.05)" } as any,
      default: { elevation: 2 },
    }),
  },
  appointmentHeaderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
  },
  segmentChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    backgroundColor: "#fff",
  },
  segmentChipActive: {
    backgroundColor: "#1D4ED8",
    borderColor: "#1D4ED8",
  },
  segmentText: {
    fontSize: 13,
    color: "#0F172A",
  },
  segmentTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  appointmentButtonsRow: {
    flexDirection: "row",
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: "#132847",
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    ...Platform.select({
      web: { cursor: "pointer" } as any,
      default: {},
    }),
  },
  primaryBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },

  tableHeaderRow: {
    marginTop: 8,
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  tableHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    textAlign: "center",
  },

  /* List */
  listCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    position: "relative",
    zIndex: 1,
    ...Platform.select({
      web: { boxShadow: "0 10px 30px rgba(15,23,42,0.05)" } as any,
      default: { elevation: 2 },
    }),
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyStateText: {
    color: "#DC2626",
    fontSize: 14,
    fontWeight: "500",
  },

  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  colPatient: {
    flex: 2,
    paddingHorizontal: 4,
  },
  colGeneric: {
    flex: 1,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  colStatus: {
    width: 110,
    justifyContent: "center",
    alignItems: "center",
  },
  colAction: {
    width: 120,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingRight: 4,
  },
  patientNameText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
  },
  mainInfoText: {
    fontSize: 13,
    color: "#0F172A",
  },
  subInfoText: {
    fontSize: 12,
    color: "#64748B",
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: "#E0EDFF",
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1D4ED8",
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#1D4ED8",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    ...Platform.select({
      web: { cursor: "pointer" } as any,
      default: {},
    }),
  },

  /* Card (mobile) */
  cardRow: {
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingVertical: 12,
    marginVertical: 6,
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: "#1D4ED8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  cardAvatarText: {
    color: "#fff",
    fontWeight: "700",
  },
  cardDateText: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 2,
  },
  cardPatientText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
  },
  cardSubText: {
    fontSize: 12,
    color: "#6B7280",
  },
  cardRightCol: {
    marginLeft: 8,
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  cardActionRow: {
    flexDirection: "row",
    gap: 6,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.35)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    ...Platform.select({
      web: { zIndex: 9999 } as any,
      default: {},
    }),
  },
  // mobile: full-screen sheet
  modalOverlayMobile: {
    justifyContent: "flex-start",
    alignItems: "stretch",
    padding: 0,
  },
  modalContainer: {
    width: "100%",
    maxWidth: 1100,
    maxHeight: "95%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    ...Platform.select({
      web: { zIndex: 10000 } as any,
      default: {},
    }),
  },
  modalContainerMobile: {
    borderRadius: 0,
    width: "100%",
    maxWidth: "100%",
    maxHeight: "100%",
    flex: 1,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0F172A",
  },
  modalInnerRow: {
    flexDirection: isMobile ? "column" : "row",
    gap: 16,
  },
  modalLeftCol: {
    flex: 1,
    gap: 8,
  },
  modalRightCol: {
    flex: 1,
    gap: 8,
  },
  modalLabel: {
    fontSize: 13,
    marginBottom: 4,
    color: "#0F172A",
  },
  modalInput: {
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    paddingHorizontal: 14,
    backgroundColor: "#F8FAFC",
    fontSize: 13,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    backgroundColor: "#fff",
  },
  statusChipActive: {
    borderColor: "#1D4ED8",
    backgroundColor: "#E0EDFF",
  },
  statusChipText: {
    fontSize: 12,
    color: "#0F172A",
  },
  statusChipTextActive: {
    color: "#1D4ED8",
    fontWeight: "600",
  },

  slotBox: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    padding: 10,
    minHeight: 150,
    backgroundColor: "#F9FAFB",
  },
  slotEmptyText: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 13,
    color: "#9CA3AF",
  },
  slotGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  slotChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5F5",
    backgroundColor: "#fff",
  },
  slotChipActive: {
    borderColor: "#1D4ED8",
    backgroundColor: "#E0EDFF",
  },
  slotChipText: {
    fontSize: 12,
    color: "#0F172A",
  },
  slotChipTextActive: {
    color: "#1D4ED8",
    fontWeight: "600",
  },

  modalBottomRow: {
    flexDirection: isMobile ? "column" : "row",
    gap: 16,
    marginTop: 16,
  },
  modalBottomCol: {
    flex: 1,
  },
  modalFooterRow: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
});
