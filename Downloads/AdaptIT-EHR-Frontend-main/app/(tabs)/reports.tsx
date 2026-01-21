// app/(tabs)/reports.tsx
import React, { useMemo, useState } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-chart-kit";

import doctorsSeed from "@/assets/data/doctors.json";

const { width: screenWidth } = Dimensions.get("window");
const isMobile = screenWidth < 768;

// --- card + chart widths so the graph stays inside cards ---
const screenPadding = 16;
const outerWidth = screenWidth - screenPadding * 2;
const gapBetweenCards = isMobile ? 0 : 16;

const smallCardOuterWidth = isMobile
  ? outerWidth
  : (outerWidth - gapBetweenCards) / 2; // row of 2 cards on web
const chartWidthSmall = smallCardOuterWidth - 32; // card padding

const chartWidthWide = outerWidth - 32; // full-width cards

/* ------------------------------------------------------------------ */
/*  SAMPLE DATA – 4 clinics + 4 doctors so you see 4 lines            */
/* ------------------------------------------------------------------ */

type ReportRecord = {
  date: string; // "2025-01-15"
  doctor: string;
  clinic: string;
  revenue: number;
  appointments: number;
};

const SAMPLE_DATA: ReportRecord[] = [
  // Clinic 1 / Doctor 1
  {
    date: "2025-01-05",
    doctor: "AdaptIT_Sample_2_Doctor1",
    clinic: "AdaptIT Sample Clinic 1",
    revenue: 120,
    appointments: 3,
  },
  {
    date: "2025-03-15",
    doctor: "AdaptIT_Sample_2_Doctor1",
    clinic: "AdaptIT Sample Clinic 1",
    revenue: 210,
    appointments: 4,
  },

  // Clinic 2 / Doctor 2
  {
    date: "2025-02-10",
    doctor: "AdaptIT_Sample_2_Doctor2",
    clinic: "AdaptIT Sample Clinic 2",
    revenue: 150,
    appointments: 5,
  },
  {
    date: "2025-04-18",
    doctor: "AdaptIT_Sample_2_Doctor2",
    clinic: "AdaptIT Sample Clinic 2",
    revenue: 260,
    appointments: 6,
  },

  // Clinic 3 / Doctor 3
  {
    date: "2025-01-20",
    doctor: "AdaptIT_Sample_2_Doctor3",
    clinic: "AdaptIT Sample Clinic 3",
    revenue: 90,
    appointments: 2,
  },
  {
    date: "2025-05-10",
    doctor: "AdaptIT_Sample_2_Doctor3",
    clinic: "AdaptIT Sample Clinic 3",
    revenue: 230,
    appointments: 5,
  },

  // Clinic 4 / Doctor 4
  {
    date: "2025-03-02",
    doctor: "AdaptIT_Sample_2_Doctor4",
    clinic: "AdaptIT Sample Clinic 4",
    revenue: 180,
    appointments: 3,
  },
  {
    date: "2025-06-25",
    doctor: "AdaptIT_Sample_2_Doctor4",
    clinic: "AdaptIT Sample Clinic 4",
    revenue: 280,
    appointments: 6,
  },
];

type TimeMode = "Yearly" | "Monthly" | "Weekly";

/* ------------------------------------------------------------------ */
/*  HELPER FUNCTIONS                                                   */
/* ------------------------------------------------------------------ */

const monthLabels = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseDate(value: string): Date | null {
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function getYear(d: Date) {
  return d.getFullYear();
}
function getMonthIndex(d: Date) {
  return d.getMonth(); // 0-11
}

/* ------------------------------------------------------------------ */
/*  DROPDOWN COMPONENT – shared global open state like services.tsx    */
/* ------------------------------------------------------------------ */

type SimpleDropdownProps = {
  id: string;
  currentOpenId: string | null;
  setOpenId: (id: string | null) => void;
  label?: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  style?: any;
};

const SimpleDropdown: React.FC<SimpleDropdownProps> = ({
  id,
  currentOpenId,
  setOpenId,
  label,
  value,
  options,
  onChange,
  style,
}) => {
  const open = currentOpenId === id;

  return (
    <View
      style={[
        styles.filterField,
        style,
        open && styles.filterFieldOpen,
      ]}
    >
      {label && <Text style={styles.filterLabel}>{label}</Text>}

      <View style={styles.dropdownShell}>
        <Pressable
          style={styles.dropdownTouch}
          onPress={() => setOpenId(open ? null : id)}
        >
          <Text
            style={styles.dropdownValueText}
            numberOfLines={1}
          >
            {value}
          </Text>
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
            {options.map((opt) => (
              <Pressable
                key={opt}
                style={[
                  styles.dropdownItem,
                  value === opt && {
                    backgroundColor: "#EFF6FF",
                  },
                ]}
                onPress={() => {
                  onChange(opt);
                  setOpenId(null);
                }}
              >
                <Text style={styles.dropdownItemText}>{opt}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

/* ------------------------------------------------------------------ */
/*  MAIN SCREEN                                                        */
/* ------------------------------------------------------------------ */

export default function ReportsScreen() {
  // clinics from data
  const clinicNames = useMemo(
    () => Array.from(new Set(SAMPLE_DATA.map((x) => x.clinic))),
    []
  );

  // doctors from doctors.json (for main doctor filter)
  const doctors = useMemo(() => {
    if (!Array.isArray(doctorsSeed)) return ["All"];
    const names = (doctorsSeed as any[])
      .map((d) =>
        (d.name ?? d.doctorName ?? "").toString().trim()
      )
      .filter(Boolean);
    const unique = Array.from(new Set(names));
    return ["All", ...unique];
  }, []);

  // top filters
  const [selectedDoctor, setSelectedDoctor] = useState<string>("All");
  const [mode, setMode] = useState<TimeMode>("Yearly");
  const [year, setYear] = useState<string>("2025");
  const [month, setMonth] = useState<string>("3");
  const [week, setWeek] = useState<string>("1");

  // Appointment Count status dropdowns (visual only)
  const [clinicCountFilter, setClinicCountFilter] =
    useState<string>("All");
  const [doctorCountFilter, setDoctorCountFilter] =
    useState<string>("All");

  // global dropdown controller
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(
    null
  );

  const yearOptions = ["2024", "2025", "2026"];
  const monthOptions = Array.from({ length: 12 }, (_, i) =>
    String(i + 1)
  );
  // Week-of-month 1–4
  const weekOptions = ["1", "2", "3", "4"];

  /* ---------------- Filtered DATA (by doctor & time) ---------------- */

  const filteredData = useMemo(() => {
    return SAMPLE_DATA.filter((rec) => {
      const d = parseDate(rec.date);
      if (!d) return false;

      // doctor filter
      if (
        selectedDoctor !== "All" &&
        rec.doctor !== selectedDoctor
      ) {
        return false;
      }

      const y = getYear(d);

      if (mode === "Yearly") {
        return y === Number(year);
      }

      if (mode === "Monthly") {
        const m = getMonthIndex(d) + 1;
        return y === Number(year) && m === Number(month);
      }

      // Weekly mode -> week-of-month 1–4
      const weekOfMonth =
        Math.floor((d.getDate() - 1) / 7) + 1; // 1..5
      return y === Number(year) && weekOfMonth === Number(week);
    });
  }, [selectedDoctor, mode, year, month, week]);

  /* ----------------------- BUCKET HELPERS --------------------------- */

  type BucketInfo = {
    labels: string[];
    indexFromDate: (d: Date) => number; // bucket index or -1
  };

  const buildBucketInfo = (): BucketInfo => {
    if (mode === "Yearly") {
      // Always show Jan–Dec
      const labels = monthLabels;
      return {
        labels,
        indexFromDate: (d: Date) => getMonthIndex(d), // 0-11
      };
    }

    if (mode === "Monthly") {
      // 1-week scale: Week1..Week5
      const labels = ["Week1", "Week2", "Week3", "Week4", "Week5"];
      return {
        labels,
        indexFromDate: (d: Date) => {
          const day = d.getDate();
          const idx = Math.floor((day - 1) / 7); // 0..4
          return Math.min(4, Math.max(0, idx));
        },
      };
    }

    // Weekly: labels are dates (day-of-month) that appear
    const dates = filteredData
      .map((r) => parseDate(r.date))
      .filter((d): d is Date => !!d);
    const uniqueDays = Array.from(
      new Set(dates.map((d) => d.getDate()))
    ).sort((a, b) => a - b);
    const labels = uniqueDays.map((d) => d.toString());
    return {
      labels,
      indexFromDate: (d: Date) => {
        const day = d.getDate();
        return uniqueDays.indexOf(day); // may be -1
      },
    };
  };

  const bucketInfo = buildBucketInfo();

  /* ----------------------- CHART DATA BUILDERS ----------------------- */

  // colours for lines: yellow, red, blue, green
  const lineColors = [
    "250, 204, 21",
    "248, 113, 113",
    "59, 130, 246",
    "34, 197, 94",
  ];

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) =>
      `rgba(56, 189, 248, ${opacity})`,
    labelColor: (opacity = 1) =>
      `rgba(100, 116, 139, ${opacity})`,
    propsForDots: {
      r: "4",
    },
    propsForBackgroundLines: {
      strokeDasharray: "",
      strokeWidth: 0.4,
      stroke: "#E0F2FE",
    },
  };

  const xLabelRotation = 45;

  const clinicRevenueOverall = useMemo(() => {
    if (!filteredData.length) return 0;
    return filteredData.reduce((sum, x) => sum + x.revenue, 0);
  }, [filteredData]);

  // Helper: build per-clinic lines (revenue or appointments)
  const buildClinicLines = (
    valueSelector: (r: ReportRecord) => number
  ) => {
    const source = filteredData;

    if (!source.length || bucketInfo.labels.length === 0) {
      return {
        labels: bucketInfo.labels,
        datasets: [] as { clinic: string; data: number[] }[],
      };
    }

    const clinics = Array.from(
      new Set(source.map((r) => r.clinic))
    );

    const datasets = clinics.map((clinic) => {
      const data = Array(bucketInfo.labels.length).fill(0);
      source
        .filter((r) => r.clinic === clinic)
        .forEach((r) => {
          const d = parseDate(r.date)!;
          const idx = bucketInfo.indexFromDate(d);
          if (idx >= 0 && idx < data.length) {
            data[idx] += valueSelector(r);
          }
        });
      return { clinic, data };
    });

    return { labels: bucketInfo.labels, datasets };
  };

  // Helper: build per-doctor lines (revenue or appointments)
  const buildDoctorLines = (
    valueSelector: (r: ReportRecord) => number
  ) => {
    const source = filteredData;

    if (!source.length || bucketInfo.labels.length === 0) {
      return {
        labels: bucketInfo.labels,
        datasets: [] as { doctor: string; data: number[] }[],
      };
    }

    const doctorNames = Array.from(
      new Set(source.map((r) => r.doctor))
    );

    const datasets = doctorNames.map((name) => {
      const data = Array(bucketInfo.labels.length).fill(0);
      source
        .filter((r) => r.doctor === name)
        .forEach((r) => {
          const d = parseDate(r.date)!;
          const idx = bucketInfo.indexFromDate(d);
          if (idx >= 0 && idx < data.length) {
            data[idx] += valueSelector(r);
          }
        });
      return { doctor: name, data };
    });

    return { labels: bucketInfo.labels, datasets };
  };

  // Clinic Revenue Detail – per clinic
  const clinicRevenueDetail = useMemo(
    () => buildClinicLines((r) => r.revenue),
    [filteredData, mode, year, month, week]
  );

  // Clinic Appointment Count – per clinic (status not affecting values)
  const clinicAppointmentLines = useMemo(
    () => buildClinicLines((r) => r.appointments),
    [filteredData, mode, year, month, week, clinicCountFilter]
  );

  // Clinic Doctor Revenue – per doctor
  const doctorRevenueLines = useMemo(
    () => buildDoctorLines((r) => r.revenue),
    [filteredData, mode, year, month, week]
  );

  // Doctor Appointment Count – per doctor
  const doctorAppointmentLines = useMemo(
    () => buildDoctorLines((r) => r.appointments),
    [filteredData, mode, year, month, week, doctorCountFilter]
  );

  /* ------------------------------------------------------------------ */
  /*  RENDER                                                             */
  /* ------------------------------------------------------------------ */

  const hasAnyDropdownOpen = !!openDropdownId;

  const renderLegend = (labels: string[]) => {
    if (!labels.length) return null;
    return (
      <View style={styles.legendContainer}>
        {labels.map((label, index) => {
          const color =
            lineColors[index % lineColors.length];
          return (
            <View style={styles.legendRow} key={label}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: `rgb(${color})` },
                ]}
              />
              <Text
                style={styles.legendText}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: 24 }}
      onScrollBeginDrag={() => setOpenDropdownId(null)}
    >
      {/* Backdrop under cards – closes any open dropdown */}
      {hasAnyDropdownOpen && (
        <Pressable
          style={styles.globalBackdrop}
          onPress={() => setOpenDropdownId(null)}
        />
      )}

      {/* ---------------- Filters ---------------- */}
      <View style={styles.filtersCard}>
        <Text style={styles.filtersTitle}>Filters</Text>

        <View style={styles.filtersRow}>
          <SimpleDropdown
            id="doctor-main"
            currentOpenId={openDropdownId}
            setOpenId={setOpenDropdownId}
            label="Select doctor *"
            value={selectedDoctor}
            options={doctors}
            onChange={setSelectedDoctor}
            style={{ flex: 1 }}
          />

          <SimpleDropdown
            id="mode-main"
            currentOpenId={openDropdownId}
            setOpenId={setOpenDropdownId}
            label="Filter By *"
            value={mode}
            options={["Yearly", "Monthly", "Weekly"]}
            onChange={(v) => setMode(v as TimeMode)}
            style={{ flex: 1 }}
          />

          {mode === "Yearly" && (
            <SimpleDropdown
              id="year-main"
              currentOpenId={openDropdownId}
              setOpenId={setOpenDropdownId}
              label="Year *"
              value={year}
              options={yearOptions}
              onChange={setYear}
              style={{ flex: 1 }}
            />
          )}

          {mode === "Monthly" && (
            <SimpleDropdown
              id="month-main"
              currentOpenId={openDropdownId}
              setOpenId={setOpenDropdownId}
              label="Month *"
              value={month}
              options={monthOptions}
              onChange={setMonth}
              style={{ flex: 1 }}
            />
          )}

          {mode === "Weekly" && (
            <SimpleDropdown
              id="week-main"
              currentOpenId={openDropdownId}
              setOpenId={setOpenDropdownId}
              label="Week *"
              value={week}
              options={weekOptions}
              onChange={setWeek}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </View>

      {/* ---------------- Clinic Revenue ---------------- */}
      <View style={styles.sectionRow}>
        {/* Overall Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Clinic Revenue (Overall)
          </Text>
          {clinicRevenueOverall === 0 ? (
            <View style={styles.noDataBox}>
              <Text style={styles.noDataText}>
                No Data Found
              </Text>
            </View>
          ) : (
            <View style={styles.overallNumberBox}>
              <Text style={styles.overallNumberLabel}>
                Total Revenue
              </Text>
              <Text style={styles.overallNumberValue}>
                ${clinicRevenueOverall.toFixed(2)} CAD
              </Text>
            </View>
          )}
        </View>

        {/* Detail Card – per clinic lines */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Clinic Revenue (Detail)
          </Text>
          {clinicRevenueDetail.labels.length === 0 ||
          clinicRevenueDetail.datasets.length === 0 ? (
            <View style={styles.noDataBox}>
              <Text style={styles.noDataText}>
                No Data Found
              </Text>
            </View>
          ) : (
            <>
              <LineChart
                width={chartWidthSmall}
                height={isMobile ? 260 : 260}
                fromZero
                yAxisLabel="$"
                yAxisSuffix="CAD"
                chartConfig={chartConfig}
                data={{
                  labels: clinicRevenueDetail.labels,
                  datasets: clinicRevenueDetail.datasets.map(
                    (ds, i) => ({
                      data: ds.data,
                      color: (opacity = 1) => {
                        const base =
                          lineColors[
                            i % lineColors.length
                          ];
                        return `rgba(${base}, ${opacity})`;
                      },
                      strokeWidth: 2,
                    })
                  ),
                }}
                style={styles.chart}
                verticalLabelRotation={xLabelRotation}
              />
              {renderLegend(
                clinicRevenueDetail.datasets.map(
                  (ds) => ds.clinic
                )
              )}
            </>
          )}
        </View>
      </View>

      {/* ---------------- Clinic Doctor Revenue ---------------- */}
      <View style={styles.sectionCardWide}>
        <Text style={styles.sectionTitle}>
          Clinic Doctor Revenue
        </Text>
        {doctorRevenueLines.labels.length === 0 ||
        doctorRevenueLines.datasets.length === 0 ? (
          <View style={styles.noDataBox}>
            <Text style={styles.noDataText}>No Data Found</Text>
          </View>
        ) : (
          <>
            <LineChart
              width={chartWidthWide}
              height={isMobile ? 270 : 270}
              fromZero
              yAxisLabel="$"
              yAxisSuffix="CAD"
              chartConfig={chartConfig}
              data={{
                labels: doctorRevenueLines.labels,
                datasets: doctorRevenueLines.datasets.map(
                  (ds, i) => ({
                    data: ds.data,
                    color: (opacity = 1) => {
                      const base =
                        lineColors[
                          i % lineColors.length
                        ];
                      return `rgba(${base}, ${opacity})`;
                    },
                    strokeWidth: 2,
                  })
                ),
              }}
              style={styles.chart}
              verticalLabelRotation={xLabelRotation}
            />
            {renderLegend(
              doctorRevenueLines.datasets.map(
                (ds) => ds.doctor
              )
            )}
          </>
        )}
      </View>

      {/* ---------------- Appointment Counts ---------------- */}
      <View style={styles.sectionRow}>
        {/* Clinic Appointment Count – per clinic */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              Clinic Appointment Count
            </Text>
            <SimpleDropdown
              id="clinic-count"
              currentOpenId={openDropdownId}
              setOpenId={setOpenDropdownId}
              value={clinicCountFilter}
              options={[
                "All",
                "Booked",
                "Completed",
                "Cancelled",
                "CheckIn",
                "Pending",
              ]}
              onChange={setClinicCountFilter}
              style={{
                width: isMobile ? "45%" : 150,
                alignSelf: "flex-end",
              }}
            />
          </View>
          {clinicAppointmentLines.labels.length === 0 ||
          clinicAppointmentLines.datasets.length === 0 ? (
            <View style={styles.noDataBox}>
              <Text style={styles.noDataText}>
                No Data Found
              </Text>
            </View>
          ) : (
            <>
              <LineChart
                width={chartWidthSmall}
                height={isMobile ? 270 : 270}
                fromZero
                yAxisSuffix=""
                yAxisLabel=""
                chartConfig={chartConfig}
                data={{
                  labels: clinicAppointmentLines.labels,
                  datasets: clinicAppointmentLines.datasets.map(
                    (ds, i) => ({
                      data: ds.data,
                      color: (opacity = 1) => {
                        const base =
                          lineColors[
                            i % lineColors.length
                          ];
                        return `rgba(${base}, ${opacity})`;
                      },
                      strokeWidth: 2,
                    })
                  ),
                }}
                style={styles.chart}
                verticalLabelRotation={xLabelRotation}
              />
              {renderLegend(
                clinicAppointmentLines.datasets.map(
                  (ds) => ds.clinic
                )
              )}
            </>
          )}
        </View>

        {/* Doctor Appointment Count – per doctor */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              Doctor Appointment Count
            </Text>
            <SimpleDropdown
              id="doctor-count"
              currentOpenId={openDropdownId}
              setOpenId={setOpenDropdownId}
              value={doctorCountFilter}
              options={[
                "All",
                "Booked",
                "Completed",
                "Cancelled",
                "CheckIn",
                "Pending",
              ]}
              onChange={setDoctorCountFilter}
              style={{
                width: isMobile ? "45%" : 150,
                alignSelf: "flex-end",
              }}
            />
          </View>
          {doctorAppointmentLines.labels.length === 0 ||
          doctorAppointmentLines.datasets.length === 0 ? (
            <View style={styles.noDataBox}>
              <Text style={styles.noDataText}>
                No Data Found
              </Text>
            </View>
          ) : (
            <>
              <LineChart
                width={chartWidthSmall}
                height={isMobile ? 270 : 270}
                fromZero
                yAxisSuffix=""
                yAxisLabel=""
                chartConfig={chartConfig}
                data={{
                  labels: doctorAppointmentLines.labels,
                  datasets: doctorAppointmentLines.datasets.map(
                    (ds, i) => ({
                      data: ds.data,
                      color: (opacity = 1) => {
                        const base =
                          lineColors[
                            i % lineColors.length
                          ];
                        return `rgba(${base}, ${opacity})`;
                      },
                      strokeWidth: 2,
                    })
                  ),
                }}
                style={styles.chart}
                verticalLabelRotation={xLabelRotation}
              />
              {renderLegend(
                doctorAppointmentLines.datasets.map(
                  (ds) => ds.doctor
                )
              )}
            </>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */
/*  STYLES                                                             */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F3F7FB",
    padding: 16,
    position: "relative",
    ...Platform.select({
      web: { overflow: "visible" } as any,
      default: {},
    }),
  },

  globalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },

  /* Filters */
  filtersCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    zIndex: 20,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
        overflow: "visible",
      } as any,
      default: { elevation: 3 },
    }),
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
  },
  filtersRow: {
    flexDirection: isMobile ? "column" : "row",
    gap: 12,
  },
  filterField: {
    position: "relative",
    zIndex: 10,
    ...Platform.select({
      web: {
        overflow: "visible",
      } as any,
      default: {},
    }),
  },
  filterFieldOpen: {
    zIndex: 2000,
  },
  filterLabel: {
    fontSize: 12,
    marginBottom: 4,
    color: "#0F172A",
  },

  dropdownShell: {
    backgroundColor: "#fff",
    borderColor: "#BFDBFE",
    borderWidth: 1,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    paddingHorizontal: 14,
  },
  dropdownTouch: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownValueText: {
    flex: 1,
    fontSize: 13,
    color: "#0F172A",
    marginRight: 8,
  },
  dropdownMenu: {
    position: "absolute",
    top: 44,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    zIndex: 3000,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 25px rgba(15,23,42,0.18)",
        overflow: "visible",
      } as any,
      default: {
        elevation: 8,
        overflow: "hidden",
      },
    }),
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
  },
  dropdownItemText: {
    fontSize: 13,
    color: "#0F172A",
  },

  /* Sections */
  sectionRow: {
    flexDirection: isMobile ? "column" : "row",
    gap: 16,
    marginBottom: 16,
  },
  sectionCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    zIndex: 10,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 30px rgba(15,23,42,0.05)",
        overflow: "visible",
      } as any,
      default: { elevation: 2 },
    }),
  },
  sectionCardWide: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    zIndex: 10,
    ...Platform.select({
      web: {
        boxShadow: "0 10px 30px rgba(15,23,42,0.05)",
        overflow: "visible",
      } as any,
      default: { elevation: 2 },
    }),
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    position: "relative",
    zIndex: 15,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
    marginBottom: 8,
  },

  noDataBox: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    color: "#9CA3AF",
    fontSize: 13,
  },

  chart: {
    marginTop: 8,
    alignSelf: "center",
  },

  overallNumberBox: {
    flex: 1,
    paddingTop: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  overallNumberLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  overallNumberValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A",
  },

  /* Legend */
  legendContainer: {
    marginTop: 8,
    gap: 4,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: "#0F172A",
    flexShrink: 1,
  },
});
