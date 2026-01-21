// app/(tabs)/services.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  ScrollView,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

import { ThemedText } from "@/components/ThemedText";
import { ThemedButton } from "@/components/ui/ThemedButton";

import servicesSeed from "@/assets/data/services.json";
import doctorsSeed from "@/assets/data/doctors.json";

// ---------- Types ----------

type Service = {
  id: number | string;
  serviceId: number | string;
  name: string;
  clinic: string;
  doctor: string;
  charge: number;
  durationMinutes: number;
  category: string;
  telemed: boolean;
  allowMulti: boolean;
  active: boolean;
};

type FieldKey =
  | "id"
  | "serviceId"
  | "name"
  | "clinic"
  | "doctor"
  | "category"
  | "charge"
  | "status";

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "id", label: "ID" },
  { key: "serviceId", label: "Service ID" },
  { key: "name", label: "Name" },
  { key: "clinic", label: "Clinic" },
  { key: "doctor", label: "Doctor" },
  { key: "category", label: "Category" },
  { key: "charge", label: "Charges" },
  { key: "status", label: "Status" },
];

const { width } = Dimensions.get("window");
const isMobile = width < 768;

const STORE_PATH = `${FileSystem.documentDirectory}services.json`;

const safe = <T,>(x: T[] | undefined | null): T[] =>
  Array.isArray(x) ? x : [];

// ONE central state to control which form dropdown is open
type FormDropdownKey =
  | "category"
  | "doctor"
  | "telemed"
  | "status"
  | "multi"
  | "duration";

const DURATION_OPTIONS: { key: string; label: string }[] = [
  { key: "00:05", label: "00:05" },
  { key: "00:10", label: "00:10" },
  { key: "00:15", label: "00:15" },
  { key: "00:20", label: "00:20" },
  { key: "00:30", label: "00:30" },
  { key: "00:45", label: "00:45" },
  { key: "01:00", label: "01:00" },
];

// errors
type ErrorKey = "category" | "name" | "charges" | "duration" | "doctor";

const emptyErrors: Record<ErrorKey, string> = {
  category: "",
  name: "",
  charges: "",
  duration: "",
  doctor: "",
};

// ---------- Screen ----------

export default function ServicesScreen() {
  const [services, setServices] = useState<Service[]>([]);

  // search / filter
  const [field, setField] = useState<FieldKey>("id");
  const [openSearchMenu, setOpenSearchMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(20);

  // Add/Edit inline form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);

  const [sServiceId, setSServiceId] = useState("");
  const [sName, setSName] = useState("");
  const [sClinic, setSClinic] = useState("AdaptIT Sample Clinic 2");
  const [sDoctor, setSDoctor] = useState("");
  const [sDoctorAll, setSDoctorAll] = useState(false);
  const [sCharge, setSCharge] = useState("");
  const [sDuration, setSDuration] = useState("");
  const [sCategory, setSCategory] = useState("");
  const [sTelemed, setSTelemed] = useState<"yes" | "no">("no");
  const [sAllowMulti, setSAllowMulti] = useState<"yes" | "no">("yes");
  const [sActive, setSActive] = useState<"active" | "inactive">("active");

  const [openDropdown, setOpenDropdown] =
    useState<FormDropdownKey | null>(null);

  const [errors, setErrors] =
    useState<Record<ErrorKey, string>>(emptyErrors);

  // ---------- Doctors options from doctors.json ----------
  const doctorOptions = useMemo(() => {
    if (!Array.isArray(doctorsSeed)) return [];
    const names = (doctorsSeed as any[])
      .map((d) => (d.name ?? d.doctorName ?? "").toString().trim())
      .filter(Boolean);
    return Array.from(new Set(names));
  }, []);

  // ---------- Categories from existing services ----------
  const categoryOptions = useMemo(() => {
    const list = services
      .map((s) => (s.category || "").trim())
      .filter(Boolean);
    return Array.from(new Set(list));
  }, [services]);

  // ---------- Load Data ----------
  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(STORE_PATH);
        if (info.exists) {
          const txt = await FileSystem.readAsStringAsync(STORE_PATH);
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) {
            setServices(parsed as Service[]);
            return;
          }
        }
        if (Array.isArray(servicesSeed)) {
          setServices(servicesSeed as Service[]);
        }
      } catch {
        if (Array.isArray(servicesSeed)) {
          setServices(servicesSeed as Service[]);
        }
      }
    })();
  }, []);

  const persist = async (list: Service[]) => {
    setServices(list);
    try {
      await FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(list, null, 2)
      );
    } catch (e) {
      console.warn("Failed to save services.json:", e);
    }
  };

  // ---------- CRUD ----------

  const addService = async (s: Omit<Service, "id">) => {
    setServices((prev) => {
      const nextId =
        prev.length > 0
          ? Math.max(...prev.map((d) => Number(d.id) || 0)) + 1
          : 1;
      const updated: Service[] = [...prev, { id: nextId, ...s }];
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const updateService = async (id: string | number, s: Partial<Service>) => {
    setServices((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id) ? { ...d, ...s } : d
      );
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const deleteService = async (id: string | number) => {
    setServices((prev) => {
      const updated = prev.filter((d) => String(d.id) !== String(id));
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  const toggleService = async (id: string | number) => {
    setServices((prev) => {
      const updated = prev.map((d) =>
        String(d.id) === String(id)
          ? { ...d, active: !d.active }
          : d
      );
      FileSystem.writeAsStringAsync(
        STORE_PATH,
        JSON.stringify(updated, null, 2)
      ).catch(() => {});
      return updated;
    });
  };

  // ---------- Import ----------

  const importServicesFromFile = async () => {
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
      const lowerName = (file.name || "").toLowerCase();

      if (lowerName.endsWith(".json")) {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          throw new Error("JSON must be an array of services.");
        }
        imported = parsed;
      } else if (lowerName.endsWith(".csv") || file.mimeType === "text/csv") {
        imported = parseCsvToServices(content);
      } else {
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          throw new Error("Unsupported file. Use .json or .csv");
        }
        imported = parsed;
      }

      const normalized: Service[] = imported
        .map((raw) => {
          const d: any = raw || {};
          const telemed =
            String(d.telemed ?? d.isTelemed ?? "false").toLowerCase() ===
            "true";
          const allowMulti =
            String(d.allowMulti ?? d.multiSelect ?? "false").toLowerCase() ===
            "true";
          const active =
            typeof d.active === "boolean"
              ? d.active
              : String(d.active ?? "").toLowerCase() === "true";

          return {
            id: d.id ?? "",
            serviceId: d.serviceId ?? d.serviceid ?? d.code ?? "",
            name: (d.name ?? "").toString().trim(),
            clinic: (d.clinic ?? d.clinicName ?? "").toString().trim(),
            doctor: (d.doctor ?? d.doctorName ?? "").toString().trim(),
            charge:
              Number(
                String(d.charge ?? d.charges ?? "0").replace(/[^0-9.]/g, "")
              ) || 0,
            durationMinutes:
              Number(
                String(d.durationMinutes ?? d.duration ?? "0").replace(
                  /[^0-9.]/g,
                  ""
                )
              ) || 0,
            category: (d.category ?? "").toString().trim(),
            telemed,
            allowMulti,
            active,
          } as Service;
        })
        .filter((d) => d.name && d.clinic);

      setServices((prev) => {
        let maxId = prev.reduce(
          (m, x) => Math.max(m, Number(x.id) || 0),
          0
        );

        const dedupeKey = new Set(
          prev.map((x) =>
            `${x.name}|${x.doctor}|${x.clinic}`.toLowerCase()
          )
        );

        const toAdd = normalized
          .filter(
            (x) =>
              !dedupeKey.has(
                `${x.name}|${x.doctor}|${x.clinic}`.toLowerCase()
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
        Alert.alert("Imported", `Added ${toAdd.length} service(s).`);
        return updated;
      });
    } catch (e: any) {
      Alert.alert("Import error", e?.message ?? "Failed to import file.");
    }
  };

  // ---------- Inline form handlers ----------

  const resetForm = () => {
    setEditingId(null);
    setSServiceId("");
    setSName("");
    setSClinic("AdaptIT Sample Clinic 2");
    setSDoctor("");
    setSDoctorAll(false);
    setSCharge("");
    setSDuration("");
    setSCategory("");
    setSTelemed("no");
    setSAllowMulti("yes");
    setSActive("active");
    setOpenDropdown(null);
    setErrors(emptyErrors);
  };

  const toggleForm = () => {
    if (showForm) {
      setShowForm(false);
      resetForm();
    } else {
      resetForm();
      setShowForm(true);
    }
  };

  const openEditForm = (svc: Service) => {
    setEditingId(svc.id);
    setSServiceId(String(svc.serviceId ?? ""));
    setSName(svc.name ?? "");
    setSClinic(svc.clinic ?? "");
    const isAll = (svc.doctor ?? "").toLowerCase() === "all doctors";
    setSDoctorAll(isAll);
    setSDoctor(isAll ? "" : svc.doctor ?? "");
    setSCharge(String(svc.charge ?? ""));
    const minutes = svc.durationMinutes || 0;
    if (minutes > 0) {
      const hh = Math.floor(minutes / 60)
        .toString()
        .padStart(2, "0");
      const mm = (minutes % 60).toString().padStart(2, "0");
      setSDuration(`${hh}:${mm}`);
    } else {
      setSDuration("");
    }
    setSCategory(svc.category ?? "");
    setSTelemed(svc.telemed ? "yes" : "no");
    setSAllowMulti(svc.allowMulti ? "yes" : "no");
    setSActive(svc.active ? "active" : "inactive");
    setOpenDropdown(null);
    setErrors(emptyErrors);
    setShowForm(true);
  };

  const parseDurationToMinutes = (value: string): number => {
    const raw = value.trim();
    if (!raw) return 0;
    if (raw.includes(":")) {
      const [hStr, mStr] = raw.split(":");
      const h = parseInt(hStr || "0", 10) || 0;
      const m = parseInt(mStr || "0", 10) || 0;
      return h * 60 + m;
    }
    return Number(raw.replace(/[^0-9]/g, "")) || 0;
  };

  const handleSaveService = async () => {
    const nextErrors: Record<ErrorKey, string> = { ...emptyErrors };

    if (!sCategory.trim()) nextErrors.category = "Required";
    if (!sName.trim()) nextErrors.name = "Required";
    if (!sCharge.trim()) nextErrors.charges = "Required";
    if (!sDuration.trim()) nextErrors.duration = "Required";
    if (!sDoctorAll && !sDoctor.trim())
      nextErrors.doctor = "Required";

    const numericCharge =
      Number(sCharge.replace(/[^0-9.]/g, "")) >= 0
        ? Number(sCharge.replace(/[^0-9.]/g, ""))
        : NaN;
    if (!Number.isFinite(numericCharge) || numericCharge <= 0) {
      nextErrors.charges = "Enter valid amount";
    }

    const durationMinutes = parseDurationToMinutes(sDuration);
    if (durationMinutes <= 0) {
      nextErrors.duration = "Enter valid duration";
    }

    setErrors(nextErrors);
    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) {
      Alert.alert("Missing / invalid fields", "Please fix highlighted fields.");
      return;
    }

    const payload: Omit<Service, "id"> = {
      serviceId: sServiceId.trim() || "AUTO",
      name: sName.trim(),
      clinic: sClinic.trim(),
      doctor: sDoctorAll ? "All Doctors" : sDoctor.trim(),
      charge: numericCharge,
      durationMinutes,
      category: sCategory.trim(),
      telemed: sTelemed === "yes",
      allowMulti: sAllowMulti === "yes",
      active: sActive === "active",
    };

    if (editingId != null) {
      await updateService(editingId, payload);
    } else {
      await addService(payload);
    }
    setShowForm(false);
    resetForm();
  };

  // ---------- Filtered list ----------

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;

    return services.filter((d) => {
      switch (field) {
        case "id":
          return String(d.id ?? "").toLowerCase().includes(q);
        case "serviceId":
          return String(d.serviceId ?? "").toLowerCase().includes(q);
        case "name":
          return (d.name ?? "").toLowerCase().includes(q);
        case "clinic":
          return (d.clinic ?? "").toLowerCase().includes(q);
        case "doctor":
          return (d.doctor ?? "").toLowerCase().includes(q);
        case "category":
          return (d.category ?? "").toLowerCase().includes(q);
        case "charge":
          return String(d.charge ?? "")
            .toLowerCase()
            .includes(q.replace(/[^0-9.]/g, ""));
        case "status":
          return (d.active ? "active1true" : "inactive0false").includes(q);
        default:
          return true;
      }
    });
  }, [services, search, field]);

  const data = safe(filtered).slice(0, visible);
  const loadMore = () => setVisible((n) => n + 20);

  // ---------- Inline form UI ----------

  const renderFormInner = () => {
    const filteredCategories =
      sCategory.trim().length === 0
        ? categoryOptions
        : categoryOptions.filter((c) =>
            c.toLowerCase().includes(sCategory.trim().toLowerCase())
          );
    const hasExactCategory = categoryOptions.some(
      (c) => c.toLowerCase() === sCategory.trim().toLowerCase()
    );

    return (
      <View style={styles.formContent}>
        {/* FIRST ROW */}
        <View
          style={[
            styles.formRowTop,
            isMobile && { flexDirection: "column" },
          ]}
        >
          {/* Service category */}
          <View style={styles.formField}>
            <FieldLabel label="Service category" required />
            <View style={{ position: "relative" }}>
              <View
                style={[
                  styles.dropdownShell,
                  errors.category && styles.errorBorder,
                ]}
              >
                <TextInput
                  style={styles.dropdownInput}
                  placeholder="Select service category"
                  value={sCategory}
                  onChangeText={(v) => {
                    setSCategory(v);
                    setOpenDropdown("category");
                  }}
                  onFocus={() => setOpenDropdown("category")}
                  autoCapitalize="none"
                />
                {sCategory ? (
                  <Pressable
                    style={styles.clearBtn}
                    onPress={() => {
                      setSCategory("");
                      setOpenDropdown("category");
                    }}
                  >
                    <Ionicons
                      name="close"
                      size={16}
                      color="#94A3B8"
                    />
                  </Pressable>
                ) : null}
                <Pressable
                  style={styles.chevronBtn}
                  onPress={() =>
                    setOpenDropdown(
                      openDropdown === "category" ? null : "category"
                    )
                  }
                >
                  <Ionicons
                    name={
                      openDropdown === "category"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={16}
                    color="#0F3F8E"
                  />
                </Pressable>
              </View>
              {openDropdown === "category" && (
                <View style={styles.dropdownMenu}>
                  <ScrollView
                    style={{ maxHeight: 220 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredCategories.map((c) => (
                      <Pressable
                        key={c}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSCategory(c);
                          setOpenDropdown(null);
                        }}
                      >
                        <ThemedText style={styles.dropdownText}>
                          {c}
                        </ThemedText>
                      </Pressable>
                    ))}
                    {!hasExactCategory &&
                      sCategory.trim().length > 0 && (
                        <Pressable
                          style={[
                            styles.dropdownItem,
                            { backgroundColor: "#EFF6FF" },
                          ]}
                          onPress={() => setOpenDropdown(null)}
                        >
                          <ThemedText style={styles.dropdownText}>
                            Use “{sCategory.trim()}”
                          </ThemedText>
                        </Pressable>
                      )}
                  </ScrollView>
                </View>
              )}
            </View>
            {errors.category ? (
              <ThemedText style={styles.errorText}>
                {errors.category}
              </ThemedText>
            ) : (
              openDropdown !== "category" && (
                <ThemedText style={styles.helperText}>
                  Type and press enter to add new category
                </ThemedText>
              )
            )}
          </View>

          {/* Service Name */}
          <View style={styles.formField}>
            <FieldLabel label="Service Name" required />
            <View
              style={[
                styles.dropdownShell,
                errors.name && styles.errorBorder,
              ]}
            >
              <TextInput
                style={styles.dropdownInput}
                placeholder="Enter service name"
                value={sName}
                onChangeText={setSName}
                onFocus={() => setOpenDropdown(null)}
              />
            </View>
            {errors.name ? (
              <ThemedText style={styles.errorText}>
                {errors.name}
              </ThemedText>
            ) : null}
          </View>

          {/* Charges */}
          <View style={styles.formField}>
            <FieldLabel label="Charges" required />
            <View
              style={[
                styles.amountWrapper,
                errors.charges && styles.errorBorder,
              ]}
            >
              <View style={styles.amountPrefix}>
                <ThemedText style={styles.amountPrefixText}>
                  $
                </ThemedText>
              </View>
              <TextInput
                placeholder="Enter charges"
                style={styles.amountInput}
                keyboardType="numeric"
                value={sCharge}
                onChangeText={setSCharge}
                onFocus={() => setOpenDropdown(null)}
              />
              <View style={styles.amountSuffix}>
                <ThemedText style={styles.amountSuffixText}>
                  CAD
                </ThemedText>
              </View>
            </View>
            {errors.charges ? (
              <ThemedText style={styles.errorText}>
                {errors.charges}
              </ThemedText>
            ) : null}
          </View>
        </View>

        {/* SECOND ROW */}
        <View
          style={[
            styles.formRowMiddle,
            isMobile && { flexDirection: "column" },
          ]}
        >
          {/* Telemed dropdown */}
          <View style={styles.formField}>
            <FieldLabel
              label="Is this a telemed service ?"
              required
            />
            <FormDropdown
              id="telemed"
              current={openDropdown}
              setCurrent={setOpenDropdown}
              value={sTelemed}
              display={sTelemed === "yes" ? "Yes" : "No"}
              options={[
                { key: "no", label: "No" },
                { key: "yes", label: "Yes" },
              ]}
              onSelect={(key) => setSTelemed(key as "yes" | "no")}
            />
          </View>

          {/* Doctor + select all */}
          <View style={styles.formField}>
            <FieldLabel label="Doctor" required />
            <View style={{ position: "relative" }}>
              <View
                style={[
                  styles.dropdownShell,
                  errors.doctor && styles.errorBorder,
                ]}
              >
                <Pressable
                  style={styles.selectTouch}
                  disabled={sDoctorAll}
                  onPress={() =>
                    setOpenDropdown(
                      openDropdown === "doctor" ? null : "doctor"
                    )
                  }
                >
                  <ThemedText
                    style={[
                      styles.dropdownInputText,
                      !sDoctor && !sDoctorAll && {
                        color: "#9CA3AF",
                      },
                      sDoctorAll && { color: "#9CA3AF" },
                    ]}
                  >
                    {sDoctorAll
                      ? "All doctors selected"
                      : sDoctor || "Select doctor"}
                  </ThemedText>
                  <Ionicons
                    name={
                      openDropdown === "doctor"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={16}
                    color="#0F3F8E"
                  />
                </Pressable>
              </View>
              {openDropdown === "doctor" && !sDoctorAll && (
                <View style={styles.dropdownMenu}>
                  <ScrollView
                    style={{ maxHeight: 220 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {doctorOptions.map((doc) => (
                      <Pressable
                        key={doc}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSDoctor(doc);
                          setOpenDropdown(null);
                        }}
                      >
                        <ThemedText style={styles.dropdownText}>
                          {doc}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
            {openDropdown !== "doctor" && (
              <View style={styles.checkboxRow}>
                <Pressable
                  style={styles.checkboxOuter}
                  onPress={() => {
                    const next = !sDoctorAll;
                    setSDoctorAll(next);
                    if (next) setOpenDropdown(null);
                  }}
                >
                  {sDoctorAll && (
                    <View style={styles.checkboxInner} />
                  )}
                </Pressable>
                <ThemedText style={styles.checkboxLabel}>
                  Select all
                </ThemedText>
              </View>
            )}
            {errors.doctor ? (
              <ThemedText style={styles.errorText}>
                {errors.doctor}
              </ThemedText>
            ) : null}
          </View>

          {/* Duration as dropdown */}
          <View style={styles.formField}>
            <FieldLabel label="Duration" required />
            <FormDropdown
              id="duration"
              current={openDropdown}
              setCurrent={setOpenDropdown}
              value={sDuration}
              display={sDuration || "HH:MM"}
              options={DURATION_OPTIONS}
              onSelect={(key) => setSDuration(key)}
              hasError={!!errors.duration}
              errorText={errors.duration}
            />
          </View>
        </View>

        {/* THIRD ROW */}
        <View
          style={[
            styles.formRowBottom,
            isMobile && { flexDirection: "column" },
          ]}
        >
          {/* Status */}
          <View style={styles.formField}>
            <FieldLabel label="Status" required />
            <FormDropdown
              id="status"
              current={openDropdown}
              setCurrent={setOpenDropdown}
              value={sActive}
              display={sActive === "active" ? "Active" : "Inactive"}
              options={[
                { key: "active", label: "Active" },
                { key: "inactive", label: "Inactive" },
              ]}
              onSelect={(key) =>
                setSActive(key as "active" | "inactive")
              }
            />
          </View>

          {/* Allow multi selection while booking? */}
          <View style={styles.formField}>
            <FieldLabel
              label="Allow multi selection while booking?"
              required
            />
            <FormDropdown
              id="multi"
              current={openDropdown}
              setCurrent={setOpenDropdown}
              value={sAllowMulti}
              display={sAllowMulti === "yes" ? "Yes" : "No"}
              options={[
                { key: "yes", label: "Yes" },
                { key: "no", label: "No" },
              ]}
              onSelect={(key) =>
                setSAllowMulti(key as "yes" | "no")
              }
            />
          </View>

          {!isMobile && <View style={styles.formField} />}
        </View>

        {/* Actions row */}
        <View style={styles.formActionsRow}>
          <ThemedButton
            title="Cancel"
            onPress={() => {
              setShowForm(false);
              resetForm();
            }}
          />
          <ThemedButton
            title="Save"
            type="positive"
            onPress={handleSaveService}
          />
        </View>
      </View>
    );
  };

  const renderInlineForm = () => {
    if (!showForm) return null;

    return (
      <View style={[styles.formCard, isMobile && styles.formCardMobile]}>
        {Platform.OS === "web" ? (
          // WEB: plain View so dropdowns are never clipped
          renderFormInner()
        ) : (
          // MOBILE: keep ScrollView for vertical scrolling
          <ScrollView
            horizontal={false}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 4 }}
          >
            {renderFormInner()}
          </ScrollView>
        )}
      </View>
    );
  };

  // ---------- Render ----------

  return (
    <View style={styles.screen}>
      {/* Top bar with title & right aligned buttons */}
      <View style={styles.topBar}>
        <ThemedText style={styles.topTitle}>Service List</ThemedText>
        <View style={styles.topActions}>
          <Pressable
            style={styles.btnPrimary}
            onPress={importServicesFromFile}
          >
            <MaterialCommunityIcons
              name="database-import"
              size={18}
              color="#fff"
            />
            <ThemedText style={styles.btnText}>
              Import data
            </ThemedText>
          </Pressable>
          <Pressable style={styles.btnPrimary} onPress={toggleForm}>
            <Ionicons
              name={showForm ? "remove" : "add"}
              size={18}
              color="#fff"
            />
            <ThemedText style={styles.btnText}>
              {showForm ? "Close form" : "Add Service"}
            </ThemedText>
          </Pressable>
        </View>
      </View>

      {/* Inline Add / Edit form section */}
      {renderInlineForm()}

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Pressable
            style={styles.dropBtn}
            onPress={() => {
              setOpenDropdown(null);
              setOpenSearchMenu((x) => !x);
            }}
          >
            <ThemedText style={styles.dropBtnText}>
              {FIELDS.find((f) => f.key === field)?.label}
            </ThemedText>
            <Ionicons
              name={openSearchMenu ? "chevron-up" : "chevron-down"}
              size={18}
              color="#0F3F8E"
            />
          </Pressable>
          <View style={styles.vDivider} />
          <Ionicons name="search-outline" size={20} color="#2653A1" />
          <TextInput
            placeholder="Search services data by id, doctor, name, category, price and status(0 or 1)"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            onFocus={() => {
              setOpenDropdown(null);
            }}
          />
          {openSearchMenu && (
            <>
              <Pressable
                style={styles.backdrop}
                onPress={() => setOpenSearchMenu(false)}
              />
              <View style={styles.menu}>
                {FIELDS.map((f) => (
                  <Pressable
                    key={f.key}
                    onPress={() => {
                      setField(f.key);
                      setSearch("");
                      setOpenSearchMenu(false);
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

      {/* Table / cards */}
      <View style={styles.tableCard}>
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) =>
            isMobile ? (
              <ServiceCard
                service={item}
                onToggle={() => toggleService(item.id)}
                onEdit={() => openEditForm(item)}
                onDelete={() => deleteService(item.id)}
              />
            ) : (
              <TableRow
                service={item}
                onToggle={() => toggleService(item.id)}
                onEdit={() => openEditForm(item)}
                onDelete={() => deleteService(item.id)}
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

// ---------- CSV parser ----------

function parseCsvToServices(csv: string): Partial<Service>[] {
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

  const res: Partial<Service>[] = [];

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
    mapField("serviceId", "serviceid", "service_id", "code");
    mapField("name");
    mapField("clinic", "clinicname");
    mapField("doctor", "doctorname");
    mapField("charge", "charges", "price");
    mapField("durationMinutes", "duration", "duration_min");
    mapField("category");
    mapField("active", "status");
    mapField("telemed", "istelemed");
    mapField("allowMulti", "multiselect", "allowmulti");

    res.push(row);
  }

  return res;
}

// ---------- Small sub-components ----------

function TableHeader() {
  return (
    <View style={styles.headRow}>
      {[
        "ID",
        "Service ID",
        "Name",
        "Clinic Name",
        "Doctor",
        "Charges",
        "Duration",
        "Category",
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
  service,
  onToggle,
  onEdit,
  onDelete,
}: {
  service: Service;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isActive = service.active !== false;
  return (
    <View style={styles.row}>
      <Cell>{service.id}</Cell>
      <Cell>{service.serviceId}</Cell>
      <Cell>{service.name}</Cell>
      <Cell>{service.clinic}</Cell>
      <Cell>{service.doctor}</Cell>
      <Cell>{`$${service.charge}CAD`}</Cell>
      <Cell>
        {service.durationMinutes
          ? `${service.durationMinutes} min`
          : "0"}
      </Cell>
      <Cell>{service.category}</Cell>
      <View style={[styles.cell, { alignItems: "center" }]}>
        <Pressable
          onPress={onToggle}
          style={[
            styles.switch,
            isActive ? styles.switchOn : styles.switchOff,
          ]}
        >
          <View
            style={[
              styles.knob,
              isActive && { alignSelf: "flex-end" },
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

function ServiceCard({
  service,
  onToggle,
  onEdit,
  onDelete,
}: {
  service: Service;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isActive = service.active !== false;
  return (
    <View style={styles.card}>
      <ThemedText>
        <ThemedText style={styles.k}>ID: </ThemedText>
        {service.id}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Service ID: </ThemedText>
        {service.serviceId}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Name: </ThemedText>
        {service.name}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Clinic: </ThemedText>
        {service.clinic}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Doctor: </ThemedText>
        {service.doctor}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Charges: </ThemedText>
        {`$${service.charge}CAD`}
      </ThemedText>
      <ThemedText>
        <ThemedText style={styles.k}>Duration: </ThemedText>
        {service.durationMinutes
          ? `${service.durationMinutes} min`
          : "0"}
      </ThemedText>
      <ThemedText numberOfLines={2}>
        <ThemedText style={styles.k}>Category: </ThemedText>
        {service.category}
      </ThemedText>

      <View style={styles.cardFooter}>
        <View style={styles.badge}>
          <ThemedText style={styles.badgeText}>
            {isActive ? "Active" : "Inactive"}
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
              isActive ? styles.switchOn : styles.switchOff,
            ]}
          >
            <View
              style={[
                styles.knob,
                isActive && { alignSelf: "flex-end" },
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

function IconBtn({
  name,
  onPress,
}: {
  name: any;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.iconFrame} onPress={onPress}>
      <Ionicons name={name} size={18} color="#2653A1" />
    </Pressable>
  );
}

function FieldLabel({
  label,
  required,
}: {
  label: string;
  required?: boolean;
}) {
  return (
    <ThemedText style={styles.fieldLabel}>
      {label}
      {required ? " *" : ""}
    </ThemedText>
  );
}

type SimpleOption = { key: string; label: string };

function FormDropdown(props: {
  id: FormDropdownKey;
  current: FormDropdownKey | null;
  setCurrent: (k: FormDropdownKey | null) => void;
  value: string;
  display: string;
  options: SimpleOption[];
  onSelect: (key: string) => void;
  hasError?: boolean;
  errorText?: string;
}) {
  const {
    id,
    current,
    setCurrent,
    value,
    display,
    options,
    onSelect,
    hasError,
    errorText,
  } = props;

  const open = current === id;

  return (
    <View
      style={[
        styles.dropdownContainer,
        open && { zIndex: 2000 },
      ]}
    >
      <View
        style={[
          styles.dropdownShell,
          hasError && styles.errorBorder,
        ]}
      >
        <Pressable
          style={styles.selectTouch}
          onPress={() => setCurrent(open ? null : id)}
        >
          <ThemedText
            style={[
              styles.dropdownInputText,
              !value && { color: "#9CA3AF" },
            ]}
          >
            {display}
          </ThemedText>
          <Ionicons
            name={open ? "chevron-up" : "chevron-down"}
            size={16}
            color="#0F3F8E"
          />
        </Pressable>
      </View>

      {open && (
        <View style={styles.dropdownMenu}>
          <ScrollView
            style={{ maxHeight: 220 }}
            keyboardShouldPersistTaps="handled"
          >
            {options.map((o) => (
              <Pressable
                key={o.key}
                style={[
                  styles.dropdownItem,
                  value === o.key && { backgroundColor: "#EFF6FF" },
                ]}
                onPress={() => {
                  onSelect(o.key);
                  setCurrent(null);
                }}
              >
                <ThemedText style={styles.dropdownText}>
                  {o.label}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {hasError && (
        <ThemedText style={styles.errorText}>
          {errorText || "Required"}
        </ThemedText>
      )}
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#EEF4FB",
    padding: 16,
    gap: 12,
    ...Platform.select({
      web: {
        overflow: "visible",
      } as any,
      default: {},
    }),
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  topTitle: {
    color: "#000",
    fontSize: 18,
    fontWeight: "600",
  },
  topActions: {
    flexDirection: "row",
    gap: 10,
  },
  btnPrimary: {
    backgroundColor: "#27354A",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    marginLeft: 6,
  },

  // Inline form
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 20,
        overflow: "visible",
      } as any,
      default: { overflow: "visible" },
    }),
  },
  formCardMobile: {
    paddingHorizontal: 8,
    paddingVertical: 4, // smaller height in mobile
  },
  formContent: {
    gap: 8,
  },

  // three rows with stacked z-index
  formRowTop: {
    flexDirection: "row",
    gap: 10,
    ...Platform.select({
      web: {
        position: "relative",
        overflow: "visible",
        zIndex: 30,
      } as any,
      default: { overflow: "visible" },
    }),
  },
  formRowMiddle: {
    flexDirection: "row",
    gap: 10,
    ...Platform.select({
      web: {
        position: "relative",
        overflow: "visible",
        zIndex: 20,
      } as any,
      default: { overflow: "visible" },
    }),
  },
  formRowBottom: {
    flexDirection: "row",
    gap: 10,
    ...Platform.select({
      web: {
        position: "relative",
        overflow: "visible",
        zIndex: 10,
      } as any,
      default: { overflow: "visible" },
    }),
  },

  formField: {
    flex: 1,
    ...Platform.select({
      web: {
        position: "relative",
        overflow: "visible",
        zIndex: 1,
      } as any,
      default: {},
    }),
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },

  dropdownContainer: {
    position: "relative",
    ...Platform.select({
      web: {
        overflow: "visible",
        zIndex: 100,
      } as any,
      default: {},
    }),
  },
  dropdownShell: {
    backgroundColor: "#fff",
    borderColor: "#94A3B8",
    borderWidth: 1,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    height: 38, // a bit smaller
    paddingHorizontal: 14,
  },
  dropdownInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as any,
      default: {},
    }),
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
  clearBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  chevronBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },

  helperText: {
    marginTop: 4,
    fontSize: 11,
    color: "#6B7280",
  },
  errorText: {
    marginTop: 4,
    fontSize: 11,
    color: "#DC2626",
  },
  errorBorder: {
    borderColor: "#DC2626",
  },

  amountWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#94A3B8",
    borderRadius: 24,
    overflow: "hidden",
    height: 38, // match other fields
  },
  amountPrefix: {
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
  },
  amountPrefixText: {
    fontSize: 14,
    color: "#4B5563",
  },
  amountInput: {
    flex: 1,
    paddingHorizontal: 8,
    fontSize: 14,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as any,
      default: {},
    }),
  },
  amountSuffix: {
    paddingHorizontal: 10,
    justifyContent: "center",
    alignItems: "center",
    borderLeftWidth: 1,
    borderLeftColor: "#E5E7EB",
  },
  amountSuffixText: {
    fontSize: 13,
    color: "#4B5563",
  },

  dropdownMenu: {
    position: "absolute",
    top: 42,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D7E1F0",
    zIndex: 99999,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 25px rgba(15,23,42,0.18)",
      } as any,
      default: { elevation: 12 },
    }),
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
  },
  dropdownText: {
    fontSize: 14,
    color: "#111827",
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 6,
  },
  checkboxOuter: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxInner: {
    width: 12,
    height: 12,
    borderRadius: 2,
    backgroundColor: "#2563EB",
  },
  checkboxLabel: {
    fontSize: 13,
    color: "#111827",
  },

  formActionsRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },

  // Search
  searchContainer: {
    marginBottom: 8,
    ...Platform.select({
      web: { position: "relative", zIndex: 5 } as any,
      default: { position: "relative", zIndex: 5 },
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
  dropBtnText: {
    color: "#0F3F8E",
    fontSize: 13,
    fontWeight: "600",
  },
  vDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#D7E1F0",
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 14,
    color: "#000",
    ...Platform.select({
      web: {
        outlineStyle: "none",
      } as any,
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

  // List
  tableCard: {
    backgroundColor: "#fff",
    flex: 1,
    borderRadius: 12,
    padding: 10,
    ...Platform.select({
      web: {
        position: "relative",
        zIndex: 0,
        overflow: "visible",
      } as any,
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
  hText: {
    flex: 1,
    color: "#0F3F8E",
    fontWeight: "600",
    fontSize: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E6EE",
  },
  cell: {
    flex: 1,
    paddingHorizontal: 4,
  },
  cellText: {
    color: "#000",
  },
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
  switchOn: {
    backgroundColor: "#3A6BB7",
  },
  switchOff: {
    backgroundColor: "#CBD5E1",
  },
  knob: {
    width: 20,
    height: 20,
    borderRadius: 20,
    backgroundColor: "#fff",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
    gap: 6,
    ...Platform.select({
      web: {
        boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
      } as any,
      default: { elevation: 2 },
    }),
  },
  k: {
    fontWeight: "600",
  },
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
  badgeText: {
    color: "#24A859",
    fontSize: 12,
    fontWeight: "600",
  },
});
