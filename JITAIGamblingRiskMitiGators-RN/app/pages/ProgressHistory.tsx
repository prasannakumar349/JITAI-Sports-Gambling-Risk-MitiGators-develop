import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator, SectionList, TouchableOpacity } from "react-native";
import { Colors } from "@/constants/Colors";
import { useUser } from "@/context/UserContext";
import { ProgressLogBox } from "@/components/ProgressLogBox";
import { getAuth } from "firebase/auth";
import { collection, getDocs, getFirestore, orderBy, query } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";

interface ProgressLog {
  id: string;
  weight: number;
  starRating: number;
  date: string;
  timestamp: any;
}

interface Section {
  title: string;
  data: ProgressLog[];
  isExpanded: boolean;
}

export default function ProgressHistory() {
  const { user } = useUser();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchProgressLogs();
    }
  }, [user]);

  const groupLogsByMonth = (logs: ProgressLog[]) => {
    const grouped = logs.reduce((acc: { [key: string]: ProgressLog[] }, log) => {
      const date = new Date(log.timestamp?.seconds * 1000);
      const monthYear = date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      
      if (!acc[monthYear]) {
        acc[monthYear] = [];
      }
      acc[monthYear].push(log);
      return acc;
    }, {});

    return Object.entries(grouped).map(([title, data]) => ({
      title,
      data,
      isExpanded: true
    }));
  };

  const toggleSection = (sectionTitle: string) => {
    setSections(currentSections =>
      currentSections.map(section =>
        section.title === sectionTitle
          ? { ...section, isExpanded: !section.isExpanded }
          : section
      )
    );
  };

  async function fetchProgressLogs() {
    try {
      setLoading(true);
      const auth = getAuth();
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("User not authenticated");
      }

      const db = getFirestore();
      const progressRef = collection(db, "users", currentUser.uid, "progress");
      const q = query(progressRef, orderBy("timestamp", "desc"));
      const querySnapshot = await getDocs(q);

      const logs = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        weight: doc.data().weight,
        starRating: doc.data().starRating,
        timestamp: doc.data().timestamp,
        date: new Date(doc.data().timestamp?.seconds * 1000).toLocaleString("en-US", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
      }));

      const groupedSections = groupLogsByMonth(logs);
      setSections(groupedSections);
    } catch (error) {
      console.error("Error fetching progress logs:", error);
    } finally {
      setLoading(false);
    }
  }

  const renderSectionHeader = ({ section }: { section: Section }) => (
    <TouchableOpacity
      style={styles.sectionHeader}
      onPress={() => toggleSection(section.title)}
    >
      <Text style={styles.sectionTitle}>{section.title}</Text>
      <Ionicons
        name={section.isExpanded ? "chevron-up" : "chevron-down"}
        size={24}
        color={Colors.light.primary}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.rootContainer}>
      {loading ? (
        <ActivityIndicator size="large" color={Colors.light.primary} />
      ) : sections.length === 0 ? (
        <Text style={styles.noLogsText}>No progress logs found.</Text>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderSectionHeader={renderSectionHeader}
          renderItem={({ item, section }) => 
            section.isExpanded ? (
              <View style={styles.progressLogBox}>
                <ProgressLogBox
                  initialWeight={item.weight}
                  initialFeelBetterValue={item.starRating}
                  date={item.date}
                  viewOnly={true}
                  onSave={() => {}}
                  onHistoryPress={() => {}}
                />
              </View>
            ) : null
          }
          stickySectionHeadersEnabled={true}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
    padding: 20,
  },
  noLogsText: {
    fontSize: 16,
    color: Colors.light.secondary,
    marginTop: 20,
    textAlign: "center",
  },
  progressLogBox: {
    backgroundColor: Colors.light.white,
    padding: 20,
    borderRadius: 10,
    shadowColor: Colors.light.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    alignItems: "center",
    marginVertical: 10,
    marginHorizontal: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.light.white,
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    shadowColor: Colors.light.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.light.primary,
  },
});