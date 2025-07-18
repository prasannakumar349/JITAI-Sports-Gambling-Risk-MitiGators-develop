import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { Colors } from "@/constants/Colors";

export function GameBox({ homeTeam, awayTeam, date }: { homeTeam: string; awayTeam: string; date: string }) {
  const hasGameData = homeTeam && awayTeam && date;

  return (
    <View style={styles.gameBox}>
      {hasGameData ? (
        <>
          <View style={styles.team}>
            <Image source={{ uri: "https://via.placeholder.com/100" }} style={styles.logo} />
            <Text style={styles.teamName}>{homeTeam}</Text>
          </View>
          <View>
            <Text style={styles.vsText}>VS</Text>
            <Text style={styles.date}>{date}</Text>
          </View>
          <View style={styles.team}>
            <Image source={{ uri: "https://via.placeholder.com/100" }} style={styles.logo} />
            <Text style={styles.teamName}>{awayTeam}</Text>
          </View>
        </>
      ) : (
        <Text style={styles.noGameText}>No game data available</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gameBox: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.white,
    padding: 20,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    width: "90%",
  },
  team: {
    alignItems: "center",
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 10,
  },
  teamName: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  vsText: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.light.secondary,
    textAlign: "center",
  },
  date: {
    fontSize: 14,
    color: Colors.light.secondary,
    textAlign: "center",
  },
  noGameText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.secondary,
    textAlign: "center",
  },
});
