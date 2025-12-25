// File: utils/notifications.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Storage keys
const WELLNESS_NOTIFICATIONS_KEY = '@wellness_notifications';
const BOOSIS_NOTIFICATIONS_KEY = '@boosis_notifications';
const NOTIFICATION_SETTINGS_KEY = '@notification_settings';

export interface NotificationSettings {
  wellnessEnabled: boolean;
  wellnessTime: string; // HH:MM format
  boosisEnabled: boolean;
  boosisTime: string; // HH:MM format
}

const DEFAULT_SETTINGS: NotificationSettings = {
  wellnessEnabled: false,
  wellnessTime: '09:00',
  boosisEnabled: false,
  boosisTime: '20:00',
};

// Request permissions
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('wellness', {
      name: 'Wellness Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#94D5EA',
    });

    await Notifications.setNotificationChannelAsync('boosis', {
      name: 'Boosis Care',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FCC198',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

// Load notification settings
export async function loadNotificationSettings(): Promise<NotificationSettings> {
  try {
    const saved = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch (error) {
    console.error('Error loading notification settings:', error);
  }
  return DEFAULT_SETTINGS;
}

// Save notification settings
export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving notification settings:', error);
  }
}

// Schedule daily wellness reminder
export async function scheduleWellnessReminder(time: string): Promise<string | null> {
  try {
    // Cancel existing wellness notifications
    await cancelWellnessReminder();

    const [hours, minutes] = time.split(':').map(Number);

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Daily Wellness Check-in',
        body: 'Time to log your water, sleep, and veggies! Your skin will thank you.',
        data: { type: 'wellness' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hours,
        minute: minutes,
      },
    });

    await AsyncStorage.setItem(WELLNESS_NOTIFICATIONS_KEY, identifier);
    return identifier;
  } catch (error) {
    console.error('Error scheduling wellness reminder:', error);
    return null;
  }
}

// Cancel wellness reminder
export async function cancelWellnessReminder(): Promise<void> {
  try {
    const identifier = await AsyncStorage.getItem(WELLNESS_NOTIFICATIONS_KEY);
    if (identifier) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      await AsyncStorage.removeItem(WELLNESS_NOTIFICATIONS_KEY);
    }
  } catch (error) {
    console.error('Error canceling wellness reminder:', error);
  }
}

// Schedule Boosis care reminder
export async function scheduleBoosisReminder(time: string): Promise<string | null> {
  try {
    // Cancel existing Boosis notifications
    await cancelBoosisReminder();

    const [hours, minutes] = time.split(':').map(Number);

    // Array of fun Boosis messages
    const boosisMessages = [
      "Your Boosis misses you! Time for your skincare routine.",
      "Boosis reminder: Don't forget to pamper your skin tonight!",
      "Hey! Your Boosis wants to help you glow. Skincare time!",
      "Boosis says: Clean skin = happy skin. Let's do this!",
      "Your skin buddy is waiting! Time for your evening routine.",
    ];

    const randomMessage = boosisMessages[Math.floor(Math.random() * boosisMessages.length)];

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Boosis Care Time',
        body: randomMessage,
        data: { type: 'boosis' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hours,
        minute: minutes,
      },
    });

    await AsyncStorage.setItem(BOOSIS_NOTIFICATIONS_KEY, identifier);
    return identifier;
  } catch (error) {
    console.error('Error scheduling Boosis reminder:', error);
    return null;
  }
}

// Cancel Boosis reminder
export async function cancelBoosisReminder(): Promise<void> {
  try {
    const identifier = await AsyncStorage.getItem(BOOSIS_NOTIFICATIONS_KEY);
    if (identifier) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
      await AsyncStorage.removeItem(BOOSIS_NOTIFICATIONS_KEY);
    }
  } catch (error) {
    console.error('Error canceling Boosis reminder:', error);
  }
}

// Get all scheduled notifications (for debugging)
export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  return await Notifications.getAllScheduledNotificationsAsync();
}

// Send a test notification
export async function sendTestNotification(type: 'wellness' | 'boosis'): Promise<void> {
  const content = type === 'wellness'
    ? {
        title: 'Daily Wellness Check-in',
        body: 'Time to log your water, sleep, and veggies! Your skin will thank you.',
      }
    : {
        title: 'Boosis Care Time',
        body: "Your Boosis misses you! Time for your skincare routine.",
      };

  await Notifications.scheduleNotificationAsync({
    content: {
      ...content,
      data: { type },
      sound: true,
    },
    trigger: null, // Send immediately
  });
}
