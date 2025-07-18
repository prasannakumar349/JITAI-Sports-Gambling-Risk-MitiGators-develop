import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ExpoNotifications from 'expo-notifications';
import { Colors } from '@/constants/Colors';
import { useUser } from '@/context/UserContext';
import { formatDistanceToNow } from 'date-fns';
import { AppUrls } from '@/constants/AppUrls';
import { Swipeable } from 'react-native-gesture-handler';

// Set up notifications configuration
ExpoNotifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

interface Notification {
    id: string;
    title: string;
    message: string;
    type: string;
    timestamp: string;
    read: boolean;
    system_notification: boolean;
}

export default function Notifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { user } = useUser();

    useEffect(() => {
        // Request permissions when component mounts
        (async () => {
            const { status } = await ExpoNotifications.requestPermissionsAsync();
            if (status !== 'granted') {
                console.log('Notification permissions not granted');
            }
        })();

        // Set up notification listener
        const subscription = ExpoNotifications.addNotificationReceivedListener(notification => {
            // When a notification is received, refresh the notifications list
            fetchNotifications();
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const fetchNotifications = async () => {
        if (!user?.uid) return;
        
        try {
            const response = await fetch(`${AppUrls.API_URL}/api/users/${user.uid}/notifications`);
            const data = await response.json();
            
            if (data.notifications) {
                setNotifications(data.notifications);
                
                data.notifications
                    .filter((notif: Notification) => !notif.read && notif.system_notification)
                    .forEach(async (notif: Notification) => {
                        await ExpoNotifications.scheduleNotificationAsync({
                            content: {
                                title: notif.title,
                                body: notif.message,
                                data: { id: notif.id },
                            },
                            trigger: null, // show immediately
                        });
                    });
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (user?.uid) {
            fetchNotifications();
        }

        const pollingInterval = setInterval(() => {
            fetchNotifications();
        }, 10000); // 10 seconds

        return () => clearInterval(pollingInterval);
    }, [user?.uid]);

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'game_alert':
                return 'basketball-outline';
            case 'game_result':
                return 'trophy-outline';
            case 'reminder':
                return 'star-outline';
            default:
                return 'notifications-outline';
        }
    };

    const deleteNotification = async (notificationId: string) => {
        if (!user?.uid) return;
        
        try {
            const response = await fetch(
                `${AppUrls.API_URL}/api/users/${user.uid}/notifications/${notificationId}`,
                {
                    method: 'DELETE',
                }
            );
            
            if (response.ok) {
                // Remove the notification from the local state
                setNotifications(prev => prev.filter(n => n.id !== notificationId));
            }
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    };

    const renderRightActions = (notificationId: string) => {
        return (
            <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteNotification(notificationId)}
            >
                <Ionicons name="trash-outline" size={24} color="white" />
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
            </View>
        );
    }

    if (notifications.length === 0) {
        return (
            <View style={styles.container}>
                <Ionicons name="notifications" size={55} color="black" style={styles.emptyDataSetIcon} />
                <Text style={styles.title}>No notifications yet</Text>
                <Text style={styles.subtitle}>When you receive a notification, it will appear here.</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView 
                style={styles.notificationsList}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            setRefreshing(true);
                            fetchNotifications();
                        }}
                    />
                }
            >
                {notifications.map((notification, index) => (
                    <Swipeable
                        key={index}
                        renderRightActions={() => renderRightActions(notification.id)}
                        rightThreshold={40}
                    >
                        <View style={styles.notificationItem}>
                            <View style={styles.notificationHeader}>
                                <Ionicons 
                                    name={getNotificationIcon(notification.type)} 
                                    size={24} 
                                    color={Colors.light.primary} 
                                />
                                <Text style={styles.timestamp}>
                                    {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                                </Text>
                            </View>
                            <Text style={styles.notificationTitle}>{notification.title}</Text>
                            <Text style={styles.notificationText}>{notification.message}</Text>
                        </View>
                    </Swipeable>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        color: Colors.light.secondary,
        fontSize: 16,
        textAlign: 'center',
        paddingHorizontal: 40
    },
    emptyDataSetIcon: {
        marginBottom: 10,
    },
    notificationsList: {
        width: '100%',
        padding: 15,
    },
    notificationItem: {
        backgroundColor: Colors.light.white,
        padding: 15,
        borderRadius: 10,
        marginBottom: 15,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    notificationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    timestamp: {
        color: Colors.light.secondary,
        fontSize: 14,
    },
    notificationTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.light.primary,
        marginBottom: 5,
    },
    notificationText: {
        fontSize: 14,
        color: Colors.light.text,
    },
    deleteButton: {
        backgroundColor: '#ff4444',
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
        height: '90%',
        borderRadius: 10,
        marginLeft: 10,
    },
});
