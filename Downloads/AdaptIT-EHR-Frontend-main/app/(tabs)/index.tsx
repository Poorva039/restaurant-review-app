// app/(tabs)/dashboard.tsx
import dayjs from "dayjs";
import { useRouter } from "expo-router";
import React, { useMemo, useState, useEffect } from "react"; // ✅ ADDED useEffect (Week 2 test)
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Platform,
} from "react-native";
import { BarChart } from "react-native-chart-kit";
import Icon from "react-native-vector-icons/FontAwesome5";

import ThemedText from "@/components/ui/ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useClinicData } from "@/context/ClinicDataContext";

import { getDummyUsers } from "@/services/dummyUsers"; // ✅ ADDED (Week 2: axios GET /users test)

// --- JSON fallbacks ---
import patientsSeed from "@/assets/data/patients.json";
import doctorsSeed from "@/assets/data/doctors.json";
import appointmentsSeed from "@/assets/data/appointments.json";

/** null-safe helper so .length / .map never crash while context hydrates */
const safe = <T,>(x: T[] | undefined | null): T[] => (Array.isArray(x) ? x : []);

type StatCardProps = {
  title: string;
  value: React.ReactNode;
  sub: string;
  icon: string;
};

/* ---------------- Stat Card ---------------- */
function StatCard({ title, value, sub, icon }: StatCardProps) {
  const card = useThemeColor("card");
  const text = useThemeColor("text");
  const muted = useThemeColor("textMuted");
  const primary = useThemeColor("primary");
  const border = useThemeColor("border");
  const shadow = useThemeColor("shadow");

  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: card,
          borderColor: border,
          shadowColor: shadow,
          ...(Platform.OS === "web"
            ? ({ boxShadow: `0 8px 24px ${shadow}` } as any)
            : {}),
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <ThemedText style={[s.cardTitle, { color: text }]}>{title}</ThemedText>
        <ThemedText style={[s.cardValue, { color: primary }]}>{value}</ThemedText>
        <ThemedText style={[s.cardSub, { color: muted }]}>{sub}</ThemedText>
      </View>
      <View style={[s.iconCircle, { backgroundColor: primary }]}>
        <Icon name={icon as any} size={18} color="#fff" />
      </View>
    </View>
  );
}

/* ---------------- Screen ---------------- */
export default function Dashboard() {
  const ctx = useClinicData();

  useEffect(() => { // ✅ ADDED (Week 2 verification)
    (async () => {
      try {
        const data = await getDummyUsers(); // ✅ ADDED
        console.log("✅ Dummy users fetched:", data.users.length); // ✅ ADDED
        console.log("First user:", data.users[0]); // ✅ ADDED
      } catch (err) {
        console.log("❌ Dummy users error:", err); // ✅ ADDED
      }
    })();
  }, []); // ✅ ADDED

  // ---- prefer context data, fallback to JSON seeds ----
  const patients = safe<any>(
    ctx?.patients && ctx.patients.length ? (ctx.patients as any[]) : (patientsSeed as any[])
  );
  const doctors = safe<any>(
    ctx?.doctors && ctx.doctors.length ? (ctx.doctors as any[]) : (doctorsSeed as any[])
  );
  const appointments = safe<any>(
    ctx?.appointments && ctx.appointments.length
      ? (ctx.appointments as any[])
      : (appointmentsSeed as any[])
  );

  const router = useRouter();
  const [mode, setMode] = useState<"weekly" | "monthly">("weekly");
  const { width } = useWindowDimensions();

  const isWide = width >= 1024; // 4-per-row on web
  const statBasis = isWide ? "24%" : "100%";

  // theme tokens
  const background = useThemeColor("background");
  const card = useThemeColor("card");
  const text = useThemeColor("text");
  const muted = useThemeColor("textMuted");
  const primary = useThemeColor("primary");
  const border = useThemeColor("border");
  const soft = useThemeColor("primarySoft");

  const totals = useMemo(() => {
    const totalAppts = appointments.length;

    // --- robust revenue calculation (numbers or strings, charge or charges) ---
    const revenue = appointments.reduce((sum: number, a: any) => {
      const raw = a?.charge ?? a?.charges ?? 0;
      const num =
        typeof raw === "number"
          ? raw
          : parseFloat(String(raw).replace(/[^0-9.-]+/g, "")) || 0;
      return sum + num;
    }, 0);

    return {
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      totalAppts,
      revenue,
    };
  }, [patients, doctors, appointments]);

  const chartData = useMemo(() => {
    if (!appointments.length)
      return { labels: [] as string[], datasets: [{ data: [] as number[] }] };

    if (mode === "weekly") {
      const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const counts = Array(7).fill(0);
      appointments.forEach((a: any) => {
        const d = a?.date && dayjs(a.date);
        if (
          d &&
          d.isValid() &&
          d.isAfter(dayjs().startOf("week")) &&
          d.isBefore(dayjs().endOf("week"))
        ) {
          counts[d.day()]++;
        }
      });
      return { labels, datasets: [{ data: counts }] };
    }

    const labels = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const counts = Array(12).fill(0);
    appointments.forEach((a: any) => {
      const d = a?.date && dayjs(a.date);
      if (d && d.isValid()) counts[d.month()]++;
    });
    return { labels, datasets: [{ data: counts }] };
  }, [appointments, mode]);

  const hasChart =
    Array.isArray(chartData.datasets) &&
    chartData.datasets[0] &&
    Array.isArray(chartData.datasets[0].data) &&
    chartData.datasets[0].data.length > 0;

  const chartWidth = Math.max(260, Math.min(width - 60, isWide ? 640 : width - 60));

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
      >
        {/* ---- Top: 4 stats ---- */}
        <View
          style={[
            s.statsWrap,
            { flexDirection: "row", flexWrap: isWide ? "nowrap" : "wrap", gap: 16 },
          ]}
        >
          <TouchableOpacity style={{ flexBasis: statBasis }} onPress={() => router.push("/patients")}>
            <StatCard
              title="Total Patients"
              value={totals.totalPatients}
              sub="Total Visited Patients"
              icon="user-nurse"
            />
          </TouchableOpacity>

          <TouchableOpacity style={{ flexBasis: statBasis }} onPress={() => router.push("/doctors")}>
            <StatCard
              title="Total Doctors"
              value={totals.totalDoctors}
              sub="Total Clinic Doctors"
              icon="user-md"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={{ flexBasis: statBasis }}
            onPress={() => router.push("/appointments")}
          >
            <StatCard
              title="Total Appointments"
              value={totals.totalAppts}
              sub="Total Clinic Appointments"
              icon="calendar-check"
            />
          </TouchableOpacity>

          <View style={{ flexBasis: statBasis }}>
            <StatCard
              title="Total Revenue"
              value={`$${totals.revenue} CAD`}
              sub="Total Clinic Revenue"
              icon="credit-card"
            />
          </View>
        </View>

        {/* ---- Bottom: panels ---- */}
        <View style={[s.bottomRow, { flexDirection: isWide ? "row" : "column", gap: 16 }]}>
          {/* Left panel: Latest */}
          <View
            style={[
              s.panel,
              {
                backgroundColor: card,
                borderColor: border,
                flex: isWide ? 1 : undefined,
                marginBottom: isWide ? 0 : 16,
              },
            ]}
          >
            <ThemedText style={[s.sectionTitle, { color: text }]}>
              Latest Appointments
            </ThemedText>
            <ThemedText style={[s.sectionSub, { color: primary }]}>
              {"Today's Appointment List"}
            </ThemedText>

            {!appointments.length ? (
              <View style={[s.emptyBox, { backgroundColor: soft }]}>
                <ThemedText style={{ color: muted }}>No Appointments Found.</ThemedText>
              </View>
            ) : (
              appointments.slice(-3).map((a: any, i: number) => {
                const patientFromAppt = a?.patientName || a?.patientname;
                const doctorFromAppt = a?.doctorName || a?.doctorname;

                const patient = patients.find(
                  (x: any) => String(x?.id) === String(a?.patientId)
                ) as any;
                const doctor = doctors.find(
                  (x: any) => String(x?.id) === String(a?.doctorId)
                ) as any;

                const displayPatient =
                  patientFromAppt || patient?.name || "Unknown patient";
                const displayDoctor =
                  doctorFromAppt || doctor?.name || "Unknown doctor";

                const date = a?.date ? dayjs(a.date).format("MMM D, YYYY") : "No Date";

                const service =
                  Array.isArray(a?.services) && a.services.length
                    ? a.services.join(", ")
                    : a?.service || "Consultation";

                const status = a?.status || "Booked";

                return (
                  <View key={a?.id ?? i} style={{ marginBottom: 8 }}>
                    <ThemedText style={[s.listItem, { color: text, fontWeight: "700" }]}>
                      {displayPatient}
                    </ThemedText>
                    <ThemedText style={[s.listItem, { color: muted }]}>
                      {displayDoctor} • {date} • {service}
                    </ThemedText>
                    <ThemedText style={[s.listItem, { color: primary }]}>
                      Status: {status}
                    </ThemedText>
                  </View>
                );
              })
            )}
          </View>

          {/* Right panel: Weekly/Monthly */}
          <View
            style={[
              s.panel,
              {
                backgroundColor: card,
                borderColor: border,
                flex: isWide ? 1 : undefined,
                minHeight: 320,
              },
            ]}
          >
            <ThemedText style={[s.sectionTitle, { color: text }]}>
              Weekly Appointments
            </ThemedText>
            <ThemedText style={[s.sectionSub, { color: primary }]}>
              {mode === "weekly" ? "Weekly Total Appointments" : "Monthly Total Appointments"}
            </ThemedText>

            <View style={s.pillsRow}>
              <TouchableOpacity
                style={[
                  s.pill,
                  { backgroundColor: soft, borderColor: border },
                  mode === "weekly" && { backgroundColor: primary, borderColor: primary },
                ]}
                onPress={() => setMode("weekly")}
              >
                <ThemedText style={[s.pillText, { color: mode === "weekly" ? "#fff" : primary }]}>
                  Weekly
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  s.pill,
                  { backgroundColor: soft, borderColor: border },
                  mode === "monthly" && { backgroundColor: primary, borderColor: primary },
                ]}
                onPress={() => setMode("monthly")}
              >
                <ThemedText style={[s.pillText, { color: mode === "monthly" ? "#fff" : primary }]}>
                  Monthly
                </ThemedText>
              </TouchableOpacity>
            </View>

            {!hasChart ? (
              <View style={[s.emptyBox, { backgroundColor: soft }]}>
                <ThemedText style={{ color: muted }}>No Appointments Found.</ThemedText>
              </View>
            ) : (
              <View style={s.chartBox}>
                <BarChart
                  data={chartData}
                  width={chartWidth}
                  height={220}
                  fromZero
                  showValuesOnTopOfBars
                  withInnerLines
                  chartConfig={{
                    backgroundColor: card,
                    backgroundGradientFrom: card,
                    backgroundGradientTo: card,
                    decimalPlaces: 0,
                    color: (o = 1) => `rgba(58, 107, 183, ${o})`,
                    labelColor: () => muted,
                    barPercentage: 0.6,
                  }}
                  style={{ borderRadius: 12 }}
                />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* ---------------- Styles ---------------- */
const s = StyleSheet.create({
  statsWrap: { marginBottom: 8 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 18,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    minHeight: 110,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontWeight: "700", fontSize: 15, marginBottom: 4 },
  cardValue: { fontSize: 22, fontWeight: "700" },
  cardSub: { fontSize: 13, marginTop: 2 },

  bottomRow: {},
  panel: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },

  sectionTitle: { fontWeight: "700", fontSize: 16, marginBottom: 4 },
  sectionSub: { fontWeight: "600", marginBottom: 12 },

  pillsRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  pillText: { fontWeight: "700" },

  emptyBox: {
    height: 180,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  listItem: { fontSize: 14, paddingVertical: 4 },

  chartBox: {
    marginTop: 6,
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
