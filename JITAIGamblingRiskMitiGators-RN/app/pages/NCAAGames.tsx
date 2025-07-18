import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Modal,
  TextInput,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import { getFirestore, doc, updateDoc, getDoc } from "firebase/firestore";
import { useUser } from "@/context/UserContext";
import { AppUrls } from "@/constants/AppUrls";

export default function NCAAGames() {
  interface Game {
    gameID: string;
    home: {
      name: string;
      score: string | null;
      winner: boolean;
    };
    away: {
      name: string;
      score: string | null;
      winner: boolean;
    };
    status: string;
    startTime: string;
    timeRemaining: string;
    gameState: string;
  }

  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [favoriteTeams, setFavoriteTeams] = useState<string[]>([]);
  const { user } = useUser();
  const firestore = getFirestore();

  useEffect(() => {
    fetchGames(true);
    if (user?.uid) {
      fetchFavoriteTeams();
    }

	  // Auto-refresh games every 30 seconds
    const interval = setInterval(() => {
      fetchGames(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [date, searchQuery, user?.uid]);

  const fetchGames = async (shouldShowLoadingIndicator: boolean) => {
    if (shouldShowLoadingIndicator) {
	    setLoading(true);
	  }
    try {
      const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const searchParam = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
      
      const response = await fetch(
        `${AppUrls.API_URL}/api/ncaa-games?date=${formattedDate}${searchParam}`
      );
      const json = await response.json();

      if (json.games && Array.isArray(json.games)) {
        setGames(json.games);
      } else {
        console.error("Unexpected API response format:", json);
        setGames([]);
      }
    } catch (error) {
      console.error("Error fetching NCAA games:", error);
      setGames([]);
    } finally {
	    if (shouldShowLoadingIndicator) {
		    setLoading(false);
	    }
    }
  };

  const fetchFavoriteTeams = async () => {
    if (!user?.uid) return;
    
    try {
      const userDoc = await getDoc(doc(firestore, "users", user.uid));
      const userData = userDoc.data();
      setFavoriteTeams(userData?.favorite_teams || []);
    } catch (error) {
      console.error("Error fetching favorite teams:", error);
    }
  };

  const toggleFavorite = async (teamName: string) => {
    if (!user?.uid) return;

    try {
      const userRef = doc(firestore, "users", user.uid);
      const newFavorites = favoriteTeams.includes(teamName)
        ? favoriteTeams.filter(team => team !== teamName)
        : [...favoriteTeams, teamName];

      await updateDoc(userRef, {
        favorite_teams: newFavorites
      });

      setFavoriteTeams(newFavorites);
    } catch (error) {
      console.error("Error updating favorite teams:", error);
    }
  };

  const sortGames = (games: Game[]) => {
    return games.sort((a, b) => {
      const aHasFavorite = favoriteTeams.includes(a.home.name) || favoriteTeams.includes(a.away.name);
      const bHasFavorite = favoriteTeams.includes(b.home.name) || favoriteTeams.includes(b.away.name);
      
      if (aHasFavorite && !bHasFavorite) return -1;
      if (!aHasFavorite && bHasFavorite) return 1;
      
      if (a.gameState === 'live' && b.gameState !== 'live') return -1;
      if (a.gameState !== 'live' && b.gameState === 'live') return 1;
      
      return 0;
    });
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (selectedDate) {
      if (Platform.OS !== 'ios') {
        // weird workaround necessary for Android
        setShowDatePicker(false);
      }
      setDate(selectedDate);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.datePicker}
        onPress={() => setShowDatePicker(true)}
      >
        <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
        <Text style={styles.dateText}>
          {date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </Text>
      </TouchableOpacity>

      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color={Colors.light.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search teams..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={Colors.light.secondary}
        />
        {searchQuery !== "" && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={20} color={Colors.light.secondary} />
          </TouchableOpacity>
        )}
      </View>
	  
      {Platform.OS === "ios" && showDatePicker && (
        <Modal
          transparent={true}
          animationType="fade"
          visible={showDatePicker}
        >
          <View style={styles.modalContainer}>
            <View style={styles.pickerContainer}>
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                textColor={Colors.light.primary}
                style={{height: '100%', width: '100%'}}
              />
              <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.doneButton}>
                <Text style={styles.doneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {Platform.OS === "android" && showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <ScrollView style={styles.scrollContainer}>
        {loading ? (
          <ActivityIndicator size="large" color={Colors.light.primary} />
        ) : games.length === 0 ? (
          <Text style={styles.noGames}>No games found for the selected date</Text>
        ) : (
          sortGames(games).map((game, index) => (
            <View key={index} style={styles.gameCard}>
              <Text style={styles.gameTime}>{game.startTime}</Text>

              <View style={styles.scoreRow}>
                <View style={styles.teamContainer}>
                  <TouchableOpacity 
                    onPress={() => toggleFavorite(game.away.name)}
                    style={styles.favoriteButton}
                  >
                    <Ionicons 
                      name={favoriteTeams.includes(game.away.name) ? "star" : "star-outline"} 
                      size={20} 
                      color={favoriteTeams.includes(game.away.name) ? Colors.light.primary : Colors.light.secondary} 
                    />
                  </TouchableOpacity>
                  <Text style={[styles.score, game.away.winner && styles.winningTeam]}>
                    {game.away.score}
                  </Text>
                  <Text style={[styles.teamName, game.away.winner && styles.winningTeam]}>
                    {game.away.name}
                  </Text>
                </View>

                <Text style={styles.vs}>VS</Text>

                <View style={styles.teamContainer}>
                  <TouchableOpacity 
                    onPress={() => toggleFavorite(game.home.name)}
                    style={styles.favoriteButton}
                  >
                    <Ionicons 
                      name={favoriteTeams.includes(game.home.name) ? "star" : "star-outline"} 
                      size={20} 
                      color={favoriteTeams.includes(game.home.name) ? Colors.light.primary : Colors.light.secondary} 
                    />
                  </TouchableOpacity>
                  <Text style={[styles.score, game.home.winner && styles.winningTeam]}>
                    {game.home.score}
                  </Text>
                  <Text style={[styles.teamName, game.home.winner && styles.winningTeam]}>
                    {game.home.name}
                  </Text>
                </View>
              </View>

              <Text style={styles.status}>
                {game.gameState !== "pre" && game.status}
                {game.gameState === "pre" && "SCHEDULED"}
                {game.status.includes("HALFTIME") || game.status.includes("FINAL") || game.gameState === "pre"
                  ? ""
                  : ` | ${game.timeRemaining}`}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: Colors.light.primary,
  },
  datePicker: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.white,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    justifyContent: "center",
  },
  dateText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.light.primary,
  },
  scrollContainer: {
    flex: 1,
  },
  gameCard: {
    backgroundColor: Colors.light.white,
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    alignItems: "center",
  },
  gameTime: {
    fontSize: 14,
    fontWeight: "bold",
    color: Colors.light.secondary,
    marginBottom: 5,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
    paddingVertical: 10,
  },
  teamContainer: {
    alignItems: "center",
    width: "40%",
    flexDirection: "column",
  },
  score: {
    fontSize: 32,
    fontWeight: "bold",
    color: Colors.light.primary,
  },
  teamName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.secondary,
    marginTop: 5,
  },
  vs: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.light.primary,
    marginHorizontal: 10,
  },
  status: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.secondary,
  },
  noGames: {
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.light.secondary,
    marginTop: 30,
  },
  winningTeam: {
	color: "#228B22",
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  pickerContainer: {
    backgroundColor: Colors.light.white,
    padding: 20,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 20,
  },
  doneButton: {
    marginTop: 10,
    backgroundColor: Colors.light.primary,
    padding: 10,
    borderRadius: 10,
  },
  doneText: {
    color: Colors.light.white,
    fontWeight: "bold",
	paddingHorizontal: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.white,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
    fontSize: 16,
    color: Colors.light.text,
  },
  favoriteButton: {
    padding: 5,
    marginBottom: 5,
  },
});
