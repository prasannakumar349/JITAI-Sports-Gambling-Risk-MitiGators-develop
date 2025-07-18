import { Colors } from "@/constants/Colors";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { Ionicons } from "@expo/vector-icons";
import { AppUrls } from "@/constants/AppUrls";

const teams = [
  { label: "University of Florida", value: "FloridaGators" },
  { label: "Florida State University", value: "FSUSports" },
  { label: "University of Alabama", value: "rolltide" },
  { label: "University of Georgia", value: "GeorgiaBulldogs" },
  { label: "University of Miami", value: "MiamiHurricanes" },
  { label: "Auburn University", value: "wde" },
  { label: "University of Tennessee", value: "ockytop" },
];

export default function PopularGames() {
  const [selectedTeam, setSelectedTeam] = useState("FloridaGators");
  const [posts, setPosts] = useState<
    { title: string; ups: number; num_comments: number; id: string }[]
  >([]);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<{ [postId: string]: { author: string; body: string; created_utc: number; emotion?: string; emotion_score?: number; }[] }>({});
  const [refreshing, setRefreshing] = useState(false);
  const [loadingInitialPosts, setLoadingInitialPosts] = useState(true);
  const [loadingComments, setLoadingComments] = useState<{ [postId: string]: boolean }>({});
  const [currentlyLoadingComments, setCurrentlyLoadingComments] = useState(false);

  useEffect(() => {
    setLoadingInitialPosts(true);
    fetchRedditPosts();
  }, [selectedTeam]);

  const onRefresh = async () => {
    if(!currentlyLoadingComments) {
      fetchRedditPosts();
    }
  };

  const fetchRedditPosts = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(
        `${AppUrls.API_URL}/api/reddit-posts?team=${selectedTeam}`
      );
      const json = await response.json();

      setExpandedPostId(null);
      if (json.posts && Array.isArray(json.posts)) {
        setPosts(json.posts);
        setLoadingInitialPosts(false);
      } else {
        console.error("Unexpected API response format:", json);
        setPosts([]);
        setLoadingInitialPosts(false);
      }
    } catch (error) {
      console.error("Error fetching Reddit posts:", error);
      setLoadingInitialPosts(false);
    } finally {
      setRefreshing(false);
      setLoadingInitialPosts(false);
    }
  };

  const fetchComments = async (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }

    setLoadingComments(prev => ({ ...prev, [postId]: true }));
    setExpandedPostId(postId);

    try {
      setCurrentlyLoadingComments(true);
      const response = await fetch(
        `${AppUrls.API_URL}/api/reddit-comments?team=${selectedTeam}&id=${postId}`
      );
      const json = await response.json();

      if (json.comments && Array.isArray(json.comments)) {
        setComments((prevComments) => ({
          ...prevComments,
          [postId]: json.comments,
        }));
      } else {
        console.error("Unexpected API response format:", json);
        setComments((prevComments) => ({
          ...prevComments,
          [postId]: [],
        }));
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(prev => ({ ...prev, [postId]: false }));
      setCurrentlyLoadingComments(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.header}>Select Team</Text>
      <Dropdown
        data={teams}
        labelField="label"
        valueField="value"
        value={selectedTeam}
        onChange={(item) => {
          setPosts([]);
          setSelectedTeam(item.value);
        }}
        style={styles.dropdown}
      />

      <Text style={styles.header}>Top Posts from r/{selectedTeam}</Text>

      {loadingInitialPosts && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
        </View>
      )}

      {!loadingInitialPosts && posts.length === 0 && (
        <View style={styles.noPostsContainer}>
          <Text style={styles.noPostsText}>No posts found for this team</Text>
        </View>
      )}

      {posts.map((post) => (
        <View key={post.id} style={styles.postContainer}>
          <Text style={styles.postTitle}>{post.title.replace(/&amp;/g, '&')}</Text>
          <View style={styles.postDetails}>
            <Ionicons name="arrow-up-outline" size={14} style={styles.postStatIcon} />
            <Text style={styles.postStat}>{post.ups}</Text>
            <Text style={styles.postStatDivider}>|</Text>
            <Ionicons name="chatbox" size={14} style={styles.postStatIcon} />
            <Text style={styles.postStat}>{post.num_comments}</Text>
          </View>

          <TouchableOpacity onPress={() => fetchComments(post.id)} style={styles.commentButton}>
            <Text style={{ color: Colors.light.button }}>
              {expandedPostId === post.id ? "Hide Comments" : "Show Comments"}
            </Text>
          </TouchableOpacity>

          {expandedPostId === post.id && (
            <View style={styles.commentSection}>
              {loadingComments[post.id] ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={Colors.light.primary} />
                  <Text style={styles.loadingText}>Processing sentiment of comments...</Text>
                </View>
              ) : (
                comments[post.id]?.map((comment, index) => (
                  <View key={index} style={styles.commentContainer}>
                    <View style={styles.commentHeaderRow}>
                      <Text style={styles.commentAuthor}>{comment.author}</Text>
                      <Text style={styles.commentDate}>
                        {new Date(comment.created_utc * 1000).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "numeric",
                        })}
                      </Text>
                    </View>
                    {comment.emotion && comment.emotion_score !== undefined && (
                      <Text style={styles.emotionText}>
                        {`${comment.emotion} (${(comment.emotion_score * 100).toFixed(2)}%)`}
                      </Text>
                    )}
                    <Text style={styles.commentBody}>{comment.body.replace(/&amp;/g, '&')}</Text>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  dropdown: {
    height: 50,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    backgroundColor: Colors.light.white,
  },
  postContainer: {
    marginBottom: 15,
    padding: 10,
    backgroundColor: Colors.light.background,
    borderRadius: 8,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  postDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 3,
  },
  postStat: {
    marginLeft: 3,
    fontSize: 14,
    color: Colors.light.secondary,
  },
  postStatIcon: {
    color: Colors.light.secondary,
  },
  postStatDivider: {
    marginLeft: 5,
    marginRight: 5,
    color: Colors.light.secondary,
  },
  commentButton: {
    marginTop: 5,
  },
  commentSection: {
    marginTop: 10,
    padding: 10,
    backgroundColor: "#f2f2f2",
    borderRadius: 10,
  },
  commentHeader: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  commentContainer: {
    marginTop: 5,
  },
  commentHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  commentAuthor: {
    fontWeight: "bold",
  },
  commentDate: {
    color: Colors.light.secondary,
    fontSize: 12,
  },
  commentBody: {
    marginTop: 2,
    marginBottom: 15,
  },
  emotionText: {
    fontSize: 12,
    color: Colors.light.secondary,
    fontWeight: 'bold',
    marginBottom: 5,
    fontStyle: 'italic',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 10,
    color: Colors.light.secondary,
    fontSize: 14,
  },
  noPostsContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPostsText: {
    fontSize: 16,
    color: Colors.light.secondary,
  },
});