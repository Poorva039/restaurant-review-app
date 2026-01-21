// context/ClinicDataContext.tsx
import React, { createContext, useContext, useEffect, useState } from "react";
import * as FileSystem from "expo-file-system";
import patientsData from "@/assets/data/patients.json";

const filePath = `${FileSystem.documentDirectory}patients.json`;

const ClinicDataContext = createContext<any>(null);

export function ClinicDataProvider({ children }: { children: React.ReactNode }) {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const exists = await FileSystem.getInfoAsync(filePath);
        if (exists.exists) {
          const json = await FileSystem.readAsStringAsync(filePath);
          setPatients(JSON.parse(json));
        } else {
          await FileSystem.writeAsStringAsync(filePath, JSON.stringify(patientsData));
          setPatients(patientsData);
        }
      } catch (e) {
        console.error("Error loading JSON:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveToFile = async (updated: any[]) => {
    setPatients(updated);
    await FileSystem.writeAsStringAsync(filePath, JSON.stringify(updated, null, 2));
  };

  const addPatient = async (p: any) => {
    const newList = [...patients, { id: Date.now(), ...p }];
    await saveToFile(newList);
  };

  const togglePatient = async (id: number) => {
    const updated = patients.map((p) =>
      p.id === id ? { ...p, active: !p.active } : p
    );
    await saveToFile(updated);
  };

  const importPatientsFromCSV = async () => {
    alert("📦 Import feature coming soon (CSV parser placeholder)");
  };

  return (
    <ClinicDataContext.Provider
      value={{ patients, addPatient, togglePatient, importPatientsFromCSV, loading }}
    >
      {children}
    </ClinicDataContext.Provider>
  );
}

export const useClinicData = () => useContext(ClinicDataContext);
