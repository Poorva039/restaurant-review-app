// app/(tabs)/doctor-sessions.tsx
import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ui/ThemedButton";

import doctorsSeed from "@/assets/data/doctors.json";

// ---------- Types ----------
type Doctor = {
  id: number | string;
  name: string;
  clinic?: string;
};

type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

type DoctorSession = {
  id: number;
  doctorId: string | number;
  doctorName: string;
  clinicName: string;
  timeSlot: string;
  morningStart?: string | null;
  morningEnd?: string | null;
  eveningStart?: string | null;
  eveningEnd?: string | null;
  days: Weekday[];
};

type DropdownId =
  | "doctor"
  | "timeSlot"
  | "morningStart"
  | "morningEnd"
  | "eveningStart"
  | "eveningEnd"
  | "dayFilter";

// ---------- Helpers ----------
const PRIMARY = "#274760";
const BORDER = "#C7D8F5";
const PLACEHOLDER = "#94A3B8";
const FIELD_HEIGHT = 40; // reduced height for all inputs

const ALL_DAYS: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const generateTimes = (): string[] => {
  const out: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const hh = h.toString().padStart(2, "0");
      const mm = m.toString().padStart(2, "0");
      out.push(`${hh}:${mm}`);
    }
  }
  return out;
};

const { width: screenWidth } = Dimensions.get("window");
const isMobile = screenWidth < 768;

// ---------- Component ----------
export default function DoctorSessionsScreen() {
  const doctors = useMemo<Doctor[]>(
    () => (Array.isArray(doctorsSeed) ? (doctorsSeed as Doctor[]) : []),
    []
  );

  // list data
  const [sessions, setSessions] = useState<DoctorSession[]>([]);

  // form visibility
  const [formOpen, setFormOpen] = useState(false);

  // form fields
  const [selectedDoctorId, setSelectedDoctorId] = useState<
    string | number | null
  >(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [morningStart, setMorningStart] = useState<string | null>(null);
  const [morningEnd, setMorningEnd] = useState<string | null>(null);
  const [eveningStart, setEveningStart] = useState<string | null>(null);
  const [eveningEnd, setEveningEnd] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState<Weekday[]>([]);

  // validation
  const [doctorError, setDoctorError] = useState(false);
  const [slotError, setSlotError] = useState(false);
  const [daysError, setDaysError] = useState(false);

  // dropdown state (single source of truth)
  const [openDropdown, setOpenDropdown] = useState<DropdownId | null>(null);

  // click guard for web (so clicking inside dropdown doesn't close it)
  const clickGuardRef = useRef(false);
  const markInsideClick = () => {
    if (Platform.OS === "web") {
      clickGuardRef.current = true;
    }
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const handleClick = () => {
      if (clickGuardRef.current) {
        // this click happened inside a dropdown / trigger
        clickGuardRef.current = false;
        return;
      }
      // click outside → close dropdown
      setOpenDropdown(null);
    };

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  // filters
  const [searchDoctor, setSearchDoctor] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [dayFilter, setDayFilter] = useState<"All" | Weekday>("All");

  const TIME_OPTIONS = useMemo(() => generateTimes(), []);

  const resetForm = () => {
    setSelectedDoctorId(null);
    setSelectedTimeSlot(null);
    setMorningStart(null);
    setMorningEnd(null);
    setEveningStart(null);
    setEveningEnd(null);
    setSelectedDays([]);
    setDoctorError(false);
    setSlotError(false);
    setDaysError(false);
    setOpenDropdown(null);
  };

  const toggleDay = (day: Weekday) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleAllDays = () => {
    setSelectedDays((prev) =>
      prev.length === ALL_DAYS.length ? [] : [...ALL_DAYS]
    );
  };

  const handleSaveSession = () => {
    const hasDoctor = !!selectedDoctorId;
    const hasSlot = !!selectedTimeSlot;
    const hasDays = selectedDays.length > 0;

    setDoctorError(!hasDoctor);
    setSlotError(!hasSlot);
    setDaysError(!hasDays);

    if (!hasDoctor || !hasSlot || !hasDays) return;

    const doctor = doctors.find(
      (d) => String(d.id) === String(selectedDoctorId)
    );
    const doctorName = doctor?.name ?? "Unknown doctor";
    const clinicName = doctor?.clinic ?? "AdaptIT Sample Clinic";

    const newSession: DoctorSession = {
      id: Date.now(),
      doctorId: selectedDoctorId!,
      doctorName,
      clinicName,
      timeSlot: selectedTimeSlot!,
      morningStart,
      morningEnd,
      eveningStart,
      eveningEnd,
      days: [...selectedDays],
    };

    setSessions((prev) => [...prev, newSession]);
    resetForm();
  };

  // derived list for table / cards
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const q = searchDoctor.trim().toLowerCase();
      const dq = doctorFilter.trim().toLowerCase();

      if (
        q &&
        !(
          s.doctorName.toLowerCase().includes(q) ||
          s.clinicName.toLowerCase().includes(q) ||
          s.days.join(", ").toLowerCase().includes(q)
        )
      ) {
        return false;
      }

      if (dq && !s.doctorName.toLowerCase().includes(dq)) return false;
      if (dayFilter !== "All" && !s.days.includes(dayFilter)) return false;
      return true;
    });
  }, [sessions, searchDoctor, doctorFilter, dayFilter]);

  // ---------- List renderers ----------
  const renderSessionRow = ({
    item,
    index,
  }: {
    item: DoctorSession;
    index: number;
  }) => (
    <View style={styles.row}>
      <View style={[styles.cell, { flex: 0.5 }]}>
        <ThemedText style={styles.cellText}>{index + 1}</ThemedText>
      </View>
      <View style={[styles.cell, { flex: 2 }]}>
        <ThemedText style={styles.cellText}>{item.doctorName}</ThemedText>
      </View>
      <View style={[styles.cell, { flex: 2 }]}>
        <ThemedText style={styles.cellText}>{item.clinicName}</ThemedText>
      </View>
      <View style={[styles.cell, { flex: 1.5 }]}>
        <ThemedText style={styles.cellText}>{item.days.join(", ")}</ThemedText>
      </View>
      <View style={[styles.cell, { flex: 2 }]}>
        <ThemedText style={styles.cellText}>
          {item.morningStart && item.morningEnd
            ? `${item.morningStart} - ${item.morningEnd}`
            : "-"}
        </ThemedText>
      </View>
      <View style={[styles.cell, { flex: 2 }]}>
        <ThemedText style={styles.cellText}>
          {item.eveningStart && item.eveningEnd
            ? `${item.eveningStart} - ${item.eveningEnd}`
            : "-"}
        </ThemedText>
      </View>
      <View style={[styles.cell, { flex: 1, alignItems: "center" }]}>
        <Pressable
          onPress={() =>
            setSessions((prev) => prev.filter((s) => s.id !== item.id))
          }
          style={styles.iconButton}
        >
          <Ionicons name="trash-outline" size={18} color="#E11D48" />
        </Pressable>
      </View>
    </View>
  );

  // Mobile card view for sessions
  const renderSessionCard = ({ item }: { item: DoctorSession }) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionCardHeader}>
        <ThemedText style={styles.sessionCardTitle}>
          {item.doctorName}
        </ThemedText>
        <Pressable
          onPress={() =>
            setSessions((prev) => prev.filter((s) => s.id !== item.id))
          }
          style={styles.iconButtonSmall}
        >
          <Ionicons name="trash-outline" size={16} color="#E11D48" />
        </Pressable>
      </View>

      <ThemedText style={styles.sessionCardClinic}>
        {item.clinicName}
      </ThemedText>

      <View style={styles.sessionCardRow}>
        <ThemedText style={styles.sessionCardLabel}>Days: </ThemedText>
        <ThemedText style={styles.sessionCardValue}>
          {item.days.join(", ")}
        </ThemedText>
      </View>

      <View style={styles.sessionCardRow}>
        <ThemedText style={styles.sessionCardLabel}>Morning: </ThemedText>
        <ThemedText style={styles.sessionCardValue}>
          {item.morningStart && item.morningEnd
            ? `${item.morningStart} - ${item.morningEnd}`
            : "-"}
        </ThemedText>
      </View>

      <View style={styles.sessionCardRow}>
        <ThemedText style={styles.sessionCardLabel}>Evening: </ThemedText>
        <ThemedText style={styles.sessionCardValue}>
          {item.eveningStart && item.eveningEnd
            ? `${item.eveningStart} - ${item.eveningEnd}`
            : "-"}
        </ThemedText>
      </View>
    </View>
  );

  // ---------- Dropdown helpers ----------
  const openDrop = (id: DropdownId) => {
    markInsideClick(); // the click is on trigger
    setOpenDropdown((current) => (current === id ? null : id));
  };

  const doctorLabel = useMemo(() => {
    if (!selectedDoctorId) return "Select doctor";
    const d = doctors.find((x) => String(x.id) === String(selectedDoctorId));
    return d ? d.name : "Select doctor";
  }, [selectedDoctorId, doctors]);

  const timeSlotLabel = selectedTimeSlot ?? "Select time slot";

  const renderTimeOption = (value: string, onSelect: (v: string) => void) => (
    <Pressable
      key={value}
      style={({ pressed }) => [
        styles.dropdownItem,
        pressed && styles.dropdownItemPressed,
      ]}
      onPress={() => {
        markInsideClick();
        onSelect(value);
        setOpenDropdown(null);
      }}
    >
      <ThemedText style={styles.dropdownText}>{value}</ThemedText>
    </Pressable>
  );

  const renderDoctorOption = (doc: Doctor) => (
    <Pressable
      key={doc.id}
      style={({ pressed }) => [
        styles.dropdownItem,
        pressed && styles.dropdownItemPressed,
      ]}
      onPress={() => {
        markInsideClick();
        setSelectedDoctorId(doc.id);
        setDoctorError(false);
        setOpenDropdown(null);
      }}
    >
      <ThemedText style={{ fontWeight: "500" }}>{doc.name}</ThemedText>
      {doc.clinic ? (
        <ThemedText style={{ fontSize: 12, color: PLACEHOLDER }}>
          {doc.clinic}
        </ThemedText>
      ) : null}
    </Pressable>
  );

  const renderDayFilterOption = (label: "All" | Weekday) => (
    <Pressable
      key={label}
      style={({ pressed }) => [
        styles.dropdownItem,
        pressed && styles.dropdownItemPressed,
      ]}
      onPress={() => {
        markInsideClick();
        setDayFilter(label);
        setOpenDropdown(null);
      }}
    >
      <ThemedText style={styles.dropdownText}>
        {label === "All" ? "All" : label}
      </ThemedText>
    </Pressable>
  );

  const morningLabel = (which: "start" | "end") => {
    const v = which === "start" ? morningStart : morningEnd;
    return v || (which === "start" ? "Start time" : "End time");
  };
  const eveningLabel = (which: "start" | "end") => {
    const v = which === "start" ? eveningStart : eveningEnd;
    return v || (which === "start" ? "Start time" : "End time");
  };

  // ---------- JSX ----------
  return (
    <View style={styles.screen}>
      {/* top header */}
      <View style={styles.headerRow}>
        <ThemedText style={styles.headerTitle}>Doctor Sessions</ThemedText>
        <Pressable
          style={styles.primaryChip}
          onPress={() => {
            setFormOpen((prev) => !prev);
            setOpenDropdown(null);
          }}
        >
          <Ionicons
            name={formOpen ? "remove" : "add"}
            size={18}
            color="#fff"
          />
          <ThemedText style={styles.primaryChipText}>
            {formOpen ? "Close form" : "Doctor Session"}
          </ThemedText>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {/* form card */}
        {formOpen && (
          <View style={styles.formCard}>
            <ThemedText style={styles.cardTitle}>Doctor Sessions</ThemedText>

            {/* row 1: doctor + time slot */}
            <View style={styles.rowHorizontalTop}>
              {/* Doctor */}
              <View style={[styles.fieldBlock, styles.doctorFieldBlock]}>
                <ThemedText style={styles.label}>
                  Doctors <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <View
                  style={[
                    styles.dropdownContainer,
                    openDropdown === "doctor" &&
                      styles.dropdownContainerOpen,
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownShell,
                      doctorError && styles.errorBorder,
                    ]}
                  >
                    <Pressable
                      style={styles.selectTouch}
                      onPress={() => openDrop("doctor")}
                    >
                      <ThemedText
                        style={[
                          styles.dropdownInputText,
                          doctorLabel === "Select doctor" && {
                            color: PLACEHOLDER,
                          },
                        ]}
                      >
                        {doctorLabel}
                      </ThemedText>
                      <Ionicons
                        name={
                          openDropdown === "doctor"
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={18}
                        color={PRIMARY}
                      />
                    </Pressable>
                  </View>

                  {openDropdown === "doctor" && (
                    <View style={styles.dropdownMenu}>
                      <ScrollView
                        style={{ maxHeight: 260 }}
                        keyboardShouldPersistTaps="handled"
                        nestedScrollEnabled
                        showsVerticalScrollIndicator
                      >
                        {doctors.map(renderDoctorOption)}
                      </ScrollView>
                    </View>
                  )}
                </View>
                {doctorError && (
                  <ThemedText style={styles.errorText}>
                    Please select a doctor
                  </ThemedText>
                )}
              </View>

              {/* Time slot */}
              <View style={[styles.fieldBlock, styles.timeSlotFieldBlock]}>
                <ThemedText style={styles.label}>
                  Time slot (in minute){" "}
                  <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <View
                  style={[
                    styles.dropdownContainer,
                    openDropdown === "timeSlot" &&
                      styles.dropdownContainerOpen,
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownShell,
                      slotError && styles.errorBorder,
                    ]}
                  >
                    <Pressable
                      style={styles.selectTouch}
                      onPress={() => openDrop("timeSlot")}
                    >
                      <ThemedText
                        style={[
                          styles.dropdownInputText,
                          timeSlotLabel === "Select time slot" && {
                            color: PLACEHOLDER,
                          },
                        ]}
                      >
                        {timeSlotLabel}
                      </ThemedText>
                      <Ionicons
                        name={
                          openDropdown === "timeSlot"
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={18}
                        color={PRIMARY}
                      />
                    </Pressable>
                  </View>

                  {openDropdown === "timeSlot" && (
                    <View style={styles.dropdownMenu}>
                      <ScrollView
                        style={{ maxHeight: 260 }}
                        keyboardShouldPersistTaps="handled"
                        nestedScrollEnabled
                        showsVerticalScrollIndicator
                      >
                        {[5, 10, 15, 20, 25, 30, 45, 60].map((min) => (
                          <Pressable
                            key={min}
                            style={({ pressed }) => [
                              styles.dropdownItem,
                              pressed && styles.dropdownItemPressed,
                            ]}
                            onPress={() => {
                              markInsideClick();
                              setSelectedTimeSlot(String(min));
                              setSlotError(false);
                              setOpenDropdown(null);
                            }}
                          >
                            <ThemedText style={styles.dropdownText}>
                              {min}
                            </ThemedText>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>
                {slotError && (
                  <ThemedText style={styles.errorText}>
                    Please select a time slot
                  </ThemedText>
                )}
              </View>
            </View>

            {/* row 2: morning / evening */}
            <View style={styles.rowHorizontalMiddle}>
              {/* Morning session */}
              <View style={[styles.fieldBlock, { flex: 1 }]}>
                <ThemedText style={styles.label}>Morning session</ThemedText>
                <View style={styles.sessionRow}>
                  {/* Morning start */}
                  <View
                    style={[
                      styles.dropdownContainer,
                      { flex: 1 },
                      openDropdown === "morningStart" &&
                        styles.dropdownContainerOpen,
                    ]}
                  >
                    <View style={styles.dropdownShell}>
                      <Pressable
                        style={styles.selectTouch}
                        onPress={() => openDrop("morningStart")}
                      >
                        <ThemedText
                          style={[
                            styles.dropdownInputText,
                            morningLabel("start") === "Start time" && {
                              color: PLACEHOLDER,
                            },
                          ]}
                        >
                          {morningLabel("start")}
                        </ThemedText>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color={PRIMARY}
                        />
                      </Pressable>
                    </View>

                    {openDropdown === "morningStart" && (
                      <View style={styles.dropdownMenu}>
                        <ScrollView
                          style={{ maxHeight: 260 }}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          showsVerticalScrollIndicator
                        >
                          {TIME_OPTIONS.map((t) =>
                            renderTimeOption(t, (value) =>
                              setMorningStart(value)
                            )
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  {/* Morning end */}
                  <View
                    style={[
                      styles.dropdownContainer,
                      { flex: 1 },
                      openDropdown === "morningEnd" &&
                        styles.dropdownContainerOpen,
                    ]}
                  >
                    <View style={styles.dropdownShell}>
                      <Pressable
                        style={styles.selectTouch}
                        onPress={() => openDrop("morningEnd")}
                      >
                        <ThemedText
                          style={[
                            styles.dropdownInputText,
                            morningLabel("end") === "End time" && {
                              color: PLACEHOLDER,
                            },
                          ]}
                        >
                          {morningLabel("end")}
                        </ThemedText>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color={PRIMARY}
                        />
                      </Pressable>
                    </View>

                    {openDropdown === "morningEnd" && (
                      <View style={styles.dropdownMenu}>
                        <ScrollView
                          style={{ maxHeight: 260 }}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          showsVerticalScrollIndicator
                        >
                          {TIME_OPTIONS.map((t) =>
                            renderTimeOption(t, (value) =>
                              setMorningEnd(value)
                            )
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {/* Evening session */}
              <View style={[styles.fieldBlock, { flex: 1 }]}>
                <ThemedText style={styles.label}>Evening session</ThemedText>
                <View style={styles.sessionRow}>
                  {/* Evening start */}
                  <View
                    style={[
                      styles.dropdownContainer,
                      { flex: 1 },
                      openDropdown === "eveningStart" &&
                        styles.dropdownContainerOpen,
                    ]}
                  >
                    <View style={styles.dropdownShell}>
                      <Pressable
                        style={styles.selectTouch}
                        onPress={() => openDrop("eveningStart")}
                      >
                        <ThemedText
                          style={[
                            styles.dropdownInputText,
                            eveningLabel("start") === "Start time" && {
                              color: PLACEHOLDER,
                            },
                          ]}
                        >
                          {eveningLabel("start")}
                        </ThemedText>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color={PRIMARY}
                        />
                      </Pressable>
                    </View>

                    {openDropdown === "eveningStart" && (
                      <View style={styles.dropdownMenu}>
                        <ScrollView
                          style={{ maxHeight: 260 }}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          showsVerticalScrollIndicator
                        >
                          {TIME_OPTIONS.map((t) =>
                            renderTimeOption(t, (value) =>
                              setEveningStart(value)
                            )
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  {/* Evening end */}
                  <View
                    style={[
                      styles.dropdownContainer,
                      { flex: 1 },
                      openDropdown === "eveningEnd" &&
                        styles.dropdownContainerOpen,
                    ]}
                  >
                    <View style={styles.dropdownShell}>
                      <Pressable
                        style={styles.selectTouch}
                        onPress={() => openDrop("eveningEnd")}
                      >
                        <ThemedText
                          style={[
                            styles.dropdownInputText,
                            eveningLabel("end") === "End time" && {
                              color: PLACEHOLDER,
                            },
                          ]}
                        >
                          {eveningLabel("end")}
                        </ThemedText>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color={PRIMARY}
                        />
                      </Pressable>
                    </View>

                    {openDropdown === "eveningEnd" && (
                      <View style={styles.dropdownMenu}>
                        <ScrollView
                          style={{ maxHeight: 260 }}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          showsVerticalScrollIndicator
                        >
                          {TIME_OPTIONS.map((t) =>
                            renderTimeOption(t, (value) =>
                              setEveningEnd(value)
                            )
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>

            {/* row 3: weekdays */}
            <View style={styles.fieldBlock}>
              <ThemedText style={styles.label}>
                Week days <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <View
                style={[
                  styles.daysRow,
                  daysError && { borderColor: "#F97373", borderWidth: 1 },
                ]}
              >
                <Pressable
                  style={[
                    styles.dayChip,
                    selectedDays.length === ALL_DAYS.length &&
                      styles.dayChipSelected,
                  ]}
                  onPress={toggleAllDays}
                >
                  <ThemedText
                    style={
                      selectedDays.length === ALL_DAYS.length
                        ? styles.dayChipTextSelected
                        : styles.dayChipText
                    }
                  >
                    All
                  </ThemedText>
                </Pressable>
                {ALL_DAYS.map((d) => {
                  const active = selectedDays.includes(d);
                  return (
                    <Pressable
                      key={d}
                      style={[
                        styles.dayChip,
                        active && styles.dayChipSelected,
                      ]}
                      onPress={() => toggleDay(d)}
                    >
                      <ThemedText
                        style={
                          active
                            ? styles.dayChipTextSelected
                            : styles.dayChipText
                        }
                      >
                        {d}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
              {daysError && (
                <ThemedText style={styles.errorText}>
                  Please select at least one day
                </ThemedText>
              )}
            </View>

            {/* actions */}
            <View style={styles.formActions}>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => {
                  resetForm();
                  setFormOpen(false);
                }}
              >
                <ThemedText style={styles.secondaryText}>Cancel</ThemedText>
              </Pressable>

              <Pressable
                style={styles.primaryButton}
                onPress={handleSaveSession}
              >
                <Ionicons name="save-outline" size={18} color="#fff" />
                <ThemedText style={styles.primaryButtonText}>
                  Save Session
                </ThemedText>
              </Pressable>
            </View>
          </View>
        )}

        {/* list card / cards */}
        <View style={styles.tableCard}>
          {/* global search bar */}
          <View style={styles.searchRow}>
            <Ionicons name="search-outline" size={18} color={PRIMARY} />
            <TextInput
              placeholder="Search table (doctor / clinic / days)"
              placeholderTextColor={PLACEHOLDER}
              style={styles.searchInput}
              value={searchDoctor}
              onChangeText={setSearchDoctor}
            />
          </View>

          {/* Filters (Find doctor + Filter days) */}
          <View style={styles.filtersContainer}>
            <View style={styles.findDoctorWrapper}>
              <ThemedText style={styles.filterLabel}>Find doctor</ThemedText>
              <TextInput
                placeholder="Filter doctor"
                placeholderTextColor={PLACEHOLDER}
                style={styles.doctorFilterInput}
                value={doctorFilter}
                onChangeText={setDoctorFilter}
              />
            </View>

            <View style={styles.filterDaysWrapper}>
              <ThemedText style={styles.filterLabel}>Filter days</ThemedText>
              <View
                style={[
                  styles.dropdownContainer,
                  styles.headFilterWrapper,
                  openDropdown === "dayFilter" &&
                    styles.dropdownContainerOpen,
                ]}
              >
                <View style={styles.dropdownShellSmall}>
                  <Pressable
                    style={styles.selectTouch}
                    onPress={() => openDrop("dayFilter")}
                  >
                    <ThemedText style={styles.headFilterText}>
                      {dayFilter === "All" ? "All" : dayFilter}
                    </ThemedText>
                    <Ionicons
                      name={
                        openDropdown === "dayFilter"
                          ? "chevron-up"
                          : "chevron-down"
                      }
                      size={16}
                      color={PRIMARY}
                    />
                  </Pressable>
                </View>

                {openDropdown === "dayFilter" && (
                  <View style={styles.dropdownMenu}>
                    <ScrollView
                      style={{ maxHeight: 260 }}
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled
                      showsVerticalScrollIndicator
                    >
                      {["All", ...ALL_DAYS].map((d) =>
                        renderDayFilterOption(d as "All" | Weekday)
                      )}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Desktop/table vs mobile/card */}
          {filteredSessions.length === 0 ? (
            <View style={styles.noDataBox}>
              <ThemedText style={styles.noDataText}>
                No data for table
              </ThemedText>
            </View>
          ) : isMobile ? (
            // MOBILE: show sessions as cards
            <FlatList
              data={filteredSessions}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderSessionCard}
              scrollEnabled={false}
              contentContainerStyle={{ paddingTop: 4 }}
            />
          ) : (
            // DESKTOP / WEB: table layout
            <>
              {/* table header */}
              <View style={styles.headRow}>
                <ThemedText style={[styles.headCell, { flex: 0.5 }]}>
                  Sr.
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 2 }]}>
                  Doctor
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 2 }]}>
                  Clinic Name
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 1.5 }]}>
                  Days
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 2 }]}>
                  Morning Session
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 2 }]}>
                  Evening Session
                </ThemedText>
                <ThemedText style={[styles.headCell, { flex: 1 }]}>
                  Action
                </ThemedText>
              </View>

              <FlatList
                data={filteredSessions}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderSessionRow}
                scrollEnabled={false}
              />
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#EEF4FB",
    padding: 16,
    position: "relative",
    ...Platform.select({
      web: {
        overflow: "visible",
      } as any,
      default: {},
    }),
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0F172A",
  },
  primaryChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: PRIMARY,
    borderRadius: 999,
    gap: 8,
  },
  primaryChipText: { color: "#fff", fontWeight: "600" },

  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 2000,
        overflow: "visible",
      } as any,
      default: { overflow: "visible" },
    }),
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    color: "#0F172A",
  },

  rowHorizontalTop: {
    flexDirection: Platform.select({
      web: "row",
      default: "column",
    }) as "row" | "column",
    gap: 16,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 30,
        overflow: "visible",
      } as any,
      default: {},
    }),
  },
  rowHorizontalMiddle: {
    flexDirection: Platform.select({
      web: "row",
      default: "column",
    }) as "row" | "column",
    gap: 16,
    marginTop: 12,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 25,
        overflow: "visible",
      } as any,
      default: {},
    }),
  },

  fieldBlock: {
    marginBottom: 16,
    ...Platform.select({
      web: {
        position: "relative",
        overflow: "visible",
        zIndex: 1,
      } as any,
      default: {},
    }),
  },

  doctorFieldBlock: {
    ...Platform.select({
      web: { width: "40%" },
      default: { width: "100%" },
    }),
  },
  timeSlotFieldBlock: {
    ...Platform.select({
      web: { width: "25%" },
      default: { width: "100%" },
    }),
  },

  label: {
    fontSize: 13,
    color: "#111827",
    marginBottom: 6,
  },
  required: {
    color: "#DC2626",
  },

  // Shared dropdown container
  dropdownContainer: {
    position: "relative",
    ...Platform.select({
      web: {
        overflow: "visible",
        zIndex: 2100,
      } as any,
      default: {},
    }),
  },
  dropdownContainerOpen: {
    ...Platform.select({
      web: {
        zIndex: 2200,
      } as any,
      default: {},
    }),
  },

  dropdownShell: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: FIELD_HEIGHT,
    backgroundColor: "#fff",
  },
  dropdownShellSmall: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 10,
    height: 34,
    backgroundColor: "#fff",
  },
  selectTouch: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownInputText: {
    fontSize: 14,
    color: "#111827",
  },

  sessionRow: {
    flexDirection: Platform.select({
      web: "row",
      default: "column",
    }) as "row" | "column",
    gap: 12,
  },

  daysRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
    paddingVertical: 4,
  },
  dayChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  dayChipSelected: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  dayChipText: {
    fontSize: 13,
    color: "#111827",
  },
  dayChipTextSelected: {
    fontSize: 13,
    color: "#fff",
  },

  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: "#DC2626",
  },
  errorBorder: {
    borderColor: "#DC2626",
  },

  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: PRIMARY,
    gap: 8,
  },
  primaryButtonText: { color: "#fff", fontWeight: "600" },
  secondaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#64748B",
  },
  secondaryText: {
    color: "#fff",
    fontWeight: "600",
  },

  tableCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 2000,
        overflow: "visible",
      } as any,
      default: {},
    }),
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
    backgroundColor: "#fff",
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#111827",
  },

  // Filters section (Find doctor + Filter days)
  filtersContainer: {
    flexDirection: isMobile ? "column" : "row",
    gap: 10,
    alignItems: isMobile ? "stretch" : "center",
    justifyContent: "flex-start",
    marginBottom: 8,
  },
  findDoctorWrapper: {
    ...Platform.select({
      web: {
        width: 260, // shorter, left side
      } as any,
      default: {
        width: "100%",
      },
    }),
  },
  filterDaysWrapper: {
    ...Platform.select({
      web: {
        width: 140, // shorter days filter
      } as any,
      default: {
        width: "100%",
      },
    }),
  },
  filterLabel: {
    fontSize: 12,
    color: "#4B5563",
    marginBottom: 4,
    fontWeight: "500",
  },

  headFilterWrapper: {
    minWidth: 120,
  },
  headFilterText: {
    fontSize: 12,
    color: "#111827",
    marginRight: 4,
  },

  doctorFilterInput: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    height: 34,
    paddingHorizontal: 10,
    fontSize: 12,
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },

  headRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headCell: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  cell: {
    paddingHorizontal: 4,
  },
  cellText: {
    fontSize: 13,
    color: "#111827",
  },
  iconButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2",
  },
  iconButtonSmall: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2",
  },

  // Mobile session card
  sessionCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sessionCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  sessionCardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  sessionCardClinic: {
    fontSize: 13,
    color: "#4B5563",
    marginBottom: 6,
  },
  sessionCardRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  sessionCardLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
  },
  sessionCardValue: {
    fontSize: 13,
    color: "#111827",
  },

  noDataBox: {
    paddingVertical: 18,
    alignItems: "center",
  },
  noDataText: {
    color: "#9CA3AF",
    fontSize: 13,
  },

  // dropdown menus
  dropdownMenu: {
    position: "absolute",
    top: FIELD_HEIGHT + 4,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    zIndex: 2300,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 25px rgba(15,23,42,0.18)",
      } as any,
      default: { elevation: 12 },
    }),
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
  },
  dropdownItemPressed: {
    backgroundColor: "#EFF6FF",
  },
  dropdownText: {
    fontSize: 14,
    color: "#111827",
  },
});
