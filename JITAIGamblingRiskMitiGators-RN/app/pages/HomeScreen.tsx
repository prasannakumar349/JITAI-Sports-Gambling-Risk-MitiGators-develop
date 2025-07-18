import React, { useState, useEffect, useRef } from "react";
import { StyleSheet, View, Text, ActivityIndicator, ScrollView, Animated, TouchableOpacity, Linking } from "react-native";
import { Colors } from "@/constants/Colors";
import { useUser } from "@/context/UserContext";
import { ProgressLogBox } from "@/components/ProgressLogBox";
import { getAuth } from "firebase/auth";
import { addDoc, collection, getDocs, getFirestore, limit, orderBy, query, serverTimestamp, doc, getDoc, updateDoc } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { formatDistanceToNow } from "date-fns";
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppUrls } from "@/constants/AppUrls";

interface GameData {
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

export default function HomeScreen() {
  const router = useRouter();
  const [favoriteGames, setFavoriteGames] = useState<GameData[]>([]);
  const [hasNoFavoriteTeams, setHasNoFavoriteTeams] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user, refreshUser } = useUser();
  const firestore = getFirestore();
  const [showSuccessProgressLog, setShowSuccessProgressLog] = useState(false);
  const [lastCheckInDate, setLastCheckInDate] = useState<string>("No check-in history");
  const [lastWeight, setLastWeight] = useState<number | null>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      if (user?.uid) {
        fetchFavoriteGames();
      }
    }, [user?.uid])
  );

  useEffect(() => {
    if (user?.uid) {
      fetchFavoriteGames();
      fetchLastCheckInDate();

      // Refresh every 30 seconds
      const interval = setInterval(fetchFavoriteGames, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.uid]);

  const fetchFavoriteGames = async () => {
    try {
      const userDoc = await getDoc(doc(firestore, "users", user!.uid));
      const favoriteTeams = userDoc.data()?.favorite_teams || [];

      if (favoriteTeams.length === 0) {
        setFavoriteGames([]);
        setHasNoFavoriteTeams(true);
        setLoading(false);
        return;
      }

      const today = new Date();
      const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

      const response = await fetch(`${AppUrls.API_URL}/api/ncaa-games?date=${formattedDate}`);
      const data = await response.json();

      if (!data.games || !Array.isArray(data.games)) {
        throw new Error("Invalid response format");
      }

      const relevantGames = data.games.filter((game: {
        home: { name: string },
        away: { name: string },
        gameState: string
      }) => {
        const isTeamFavorite = favoriteTeams.includes(game.home.name) || favoriteTeams.includes(game.away.name);
        const isLiveOrUpcoming = game.gameState === 'live' || game.gameState === 'pre';
        return isTeamFavorite && isLiveOrUpcoming;
      });
      
      const sortedGames = relevantGames.sort((a: { gameState: string }, b: { gameState: string }) => {
        if (a.gameState === 'live' && b.gameState !== 'live') return -1;
        if (a.gameState !== 'live' && b.gameState === 'live') return 1;
        return 0;
      });

      setFavoriteGames(sortedGames);
      setHasNoFavoriteTeams(false);
    } catch (error) {
      console.error("Error fetching favorite games:", error);
      setFavoriteGames([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchLastCheckInDate = async () => {
    const date = await getLastCheckInDate();
    setLastCheckInDate(date);
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good morning";
    if (hours < 18) return "Good afternoon";
    return "Good evening";
  };

  const getLastCheckInDate = async () => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
  
      if (!user) {
        throw new Error("User not authenticated");
      }
  
      const db = getFirestore();
      const progressRef = collection(db, "users", user.uid, "progress");
  
      const q = query(progressRef, orderBy("timestamp", "desc"), limit(1));
      const querySnapshot = await getDocs(q);
  
      if (!querySnapshot.empty) {
        const lastCheckIn = querySnapshot.docs[0].data();
        setLastWeight(lastCheckIn.weight);
        
        return formatDistanceToNow(lastCheckIn.timestamp.toDate(), { addSuffix: true });
      }
  
      return "No check-in history";
    } catch (error) {
      console.error("Error fetching last check-in date:", error);
      return "Error fetching data";
    }
  };

  /**
   * Saves a progress log entry to Firestore under the "progress" collection.
   * @param {number} weight - The user's weight.
   * @param {number} starRating - The rating for how the user feels.
   */
  async function saveProgressLog(weight: number | null, starRating: number) {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        throw new Error("Error saving progress log: User not authenticated");
      }

      const db = getFirestore();
      const progressRef = collection(db, "users", user.uid, "progress");

      await addDoc(progressRef, {
        weight,
        starRating,
        timestamp: serverTimestamp(),
      });

      console.log("Progress log saved successfully");

      fetchLastCheckInDate();

      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setShowSuccessProgressLog(true);
        
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();

        setTimeout(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            setShowSuccessProgressLog(false);
            
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }).start();
          });
        }, 5000);
      });
    } catch (error) {
      console.error("Error saving progress log:", error);
    }
  }

  const renderGameTile = () => {
    if (loading) {
      return (
        <View style={styles.gamesContainer}>
          <View style={styles.gameTile}>
            <ActivityIndicator size="small" color={Colors.light.primary} />
          </View>
        </View>
      );
    }

    if (favoriteGames.length === 0) {
      return (
        <View style={styles.gamesContainer}>
          <View style={styles.gameTile}>
            {!hasNoFavoriteTeams && (
              <Text style={styles.noGameText}>None of your favorite teams are playing today</Text>
            )}

            {hasNoFavoriteTeams && (
              <Text style={styles.noGameText}>You have not favorited any teams yet</Text>
            )}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.gamesContainer}>
        {favoriteGames.map((game, index) => (
          <View key={index} style={styles.gameTile}>
            <Text style={styles.gameTime}>
              {game.gameState === 'live' ? 'LIVE NOW' : game.startTime}
            </Text>
            
            <View style={styles.teamsContainer}>
              <View style={styles.teamInfo}>
                <Text style={[
                  styles.teamName,
                  game.away.winner && styles.winningTeam
                ]}>
                  {game.away.name}
                </Text>
                {game.gameState === 'live' && (
                  <Text style={[
                    styles.score,
                    game.away.winner && styles.winningTeam
                  ]}>
                    {game.away.score}
                  </Text>
                )}
              </View>

              <Text style={styles.vs}>VS</Text>

              <View style={styles.teamInfo}>
                <Text style={[
                  styles.teamName,
                  game.home.winner && styles.winningTeam
                ]}>
                  {game.home.name}
                </Text>
                {game.gameState === 'live' && (
                  <Text style={[
                    styles.score,
                    game.home.winner && styles.winningTeam
                  ]}>
                    {game.home.score}
                  </Text>
                )}
              </View>
            </View>

            {game.gameState === 'live' && (
              <Text style={styles.timeRemaining}>
                {game.status.includes("HALFTIME") ? "HALFTIME" : game.timeRemaining}
              </Text>
            )}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.rootContainer}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.greetingContainer}>
          <Text style={styles.greetingTitle}>{`${getGreeting()}, ${user.firstName}!`}</Text>
          <Text style={styles.greetingSubtitle}>Today is&nbsp;
            {
            new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })
            }</Text>
        </View>

        {/* Survey Banner */}
        {user?.uid && !user.hasCompletedSurvey && (
          <View style={styles.surveyBanner}>
            <TouchableOpacity 
              style={styles.surveyBannerContent}
              onPress={() => Linking.openURL('https://ufl.qualtrics.com/jfe/form/SV_2lh3PJts9RsUMFE')}
            >
              <Ionicons name="alert-circle" size={24} color={Colors.light.white} />
              <Text style={styles.surveyBannerText}>
                Tap here to complete the research survey
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.dismissButton}
              onPress={async () => {
                try {
                  const userRef = doc(firestore, "users", user.uid);
                  await updateDoc(userRef, {
                    hasCompletedSurvey: true
                  });
                  // Refresh user data to update the UI
                  await refreshUser();
                } catch (error) {
                  console.error("Error updating survey status:", error);
                }
              }}
            >
              <Ionicons name="close" size={20} color={Colors.light.white} />
            </TouchableOpacity>
          </View>
        )}

        {/* Progress Logging Section */}
        <Text style={styles.sectionTitle}>Check In</Text>
        <Text style={styles.sectionSubtitle}>Last check in:&nbsp;
          <Text style={styles.lastCheckInDate}>
            {
              // Weird fix needed for Android
              lastCheckInDate === "in less than a minute" ? "less than a minute ago" : lastCheckInDate
            }
          </Text>
        </Text>

        <Animated.View style={[styles.progressContainer, { opacity: fadeAnim }]}>
        {loading ? (
          <ActivityIndicator size="large" color={Colors.light.primary} />
        ) : showSuccessProgressLog ? (
            <View style={{ alignItems: "center" }}>
              <Ionicons style={styles.successCheckmark} name="checkmark-circle" size={32} />
              <Text style={styles.successMessage}>Check-in saved successfully!</Text>
            </View>
        ) : (
          <ProgressLogBox
            initialWeight={lastWeight || null}
            initialFeelBetterValue={0}
            date={new Date().toDateString()}
            viewOnly={false}
            onSave={async (newWeight, newFeelBetterValue) => {
              await saveProgressLog(newWeight, newFeelBetterValue);
            }}
            onHistoryPress={() => router.push("/pages/ProgressHistory")}
          />
        )}
        </Animated.View>
        
        <Text style={[styles.sectionTitle, styles.marginBottom]}>My Teams</Text>
        {renderGameTile()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    padding: 20,
    backgroundColor: Colors.light.background,
    alignItems: "center",
  },
  progressContainer: {
    width: "90%",
    backgroundColor: Colors.light.white,
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 10,
    borderRadius: 10,
    shadowColor: Colors.light.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    alignItems: "center",
    marginVertical: 10,
  },
  marginBottom: {
    marginBottom: 20,
  },
  greetingContainer: {
    alignSelf: "flex-start",
    marginBottom: 20,
  },
  greetingTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.light.primary,
  },
  greetingSubtitle: {
    fontSize: 17,
    color: Colors.light.secondary
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.light.primary,
    marginTop: 20,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: Colors.light.secondary,
    marginBottom: 10,
  },
  lastCheckInDate: {
    fontWeight: "500",
  },
  successCheckmark: {
    marginTop: 25,
    marginBottom: 5,
    color: "green",
  },
  successMessage: {
    fontSize: 18,
    fontWeight: "500",
    color: "green",
    textAlign: "center",
    marginBottom: 20,
  },
  gamesContainer: {
    width: '90%',
    gap: 10,
  },
  gameTile: {
    backgroundColor: Colors.light.white,
    padding: 15,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    width: '100%',
    alignItems: 'center',
  },
  gameTime: {
    fontSize: 14,
    fontWeight: "bold",
    color: Colors.light.secondary,
    textAlign: "center",
    marginBottom: 10,
  },
  teamsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: '100%',
    paddingHorizontal: 10,
  },
  teamInfo: {
    alignItems: "center",
    width: '42%',
  },
  teamName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.primary,
    textAlign: "center",
    flexWrap: 'wrap',
  },
  score: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.light.primary,
    marginTop: 5,
  },
  vs: {
    fontSize: 14,
    fontWeight: "bold",
    color: Colors.light.secondary,
    width: '16%',
    textAlign: 'center',
  },
  timeRemaining: {
    fontSize: 14,
    color: Colors.light.secondary,
    textAlign: "center",
    marginTop: 10,
  },
  winningTeam: {
    color: "#228B22",
  },
  noGameText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.secondary,
    textAlign: "center",
    lineHeight: 24,
  },
  surveyBanner: {
    backgroundColor: Colors.light.button,
    borderRadius: 10,
    marginBottom: 20,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
  },
  surveyBannerContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    flex: 1,
  },
  surveyBannerText: {
    color: Colors.light.white,
    fontSize: 14,
    fontWeight: "500",
    paddingLeft: 10,
    paddingRight: 5,
  },
  dismissButton: {
    padding: 10,
    marginRight: 5,
  },
});
