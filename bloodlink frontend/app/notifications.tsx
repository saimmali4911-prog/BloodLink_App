import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { notificationApi } from "@/api/endpoints";
import { formatRelativeTime } from "@/api/mappers";
import type { ApiNotification } from "@/api/types";
import { ScreenHeader } from "@/components/ScreenHeader";

export default function NotificationsScreen() {
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await notificationApi.list(1, 50);
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load notifications.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function markOneRead(item: ApiNotification) {
    if (item.isRead) return;
    setItems((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await notificationApi.markRead(item.id);
    } catch {
      void load();
    }
  }

  async function markAllRead() {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationApi.markAllRead();
    } catch {
      void load();
    }
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-4 px-5 pb-8 pt-4"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor="#B3202E"
          />
        }
      >
        <ScreenHeader
          title="Notifications"
          right={
            unreadCount > 0 ? (
              <Pressable onPress={markAllRead}>
                <Text className="text-sm font-bold text-primary">
                  Mark all read
                </Text>
              </Pressable>
            ) : undefined
          }
        />

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#B3202E" />
          </View>
        ) : items.length === 0 ? (
          <View className="items-center gap-2 py-16">
            <Ionicons
              name="notifications-off-outline"
              size={36}
              color="#6B6260"
            />
            <Text className="text-muted">No notifications yet.</Text>
          </View>
        ) : (
          <View className="gap-3">
            {items.map((n) => (
              <Pressable
                key={n.id}
                onPress={() => markOneRead(n)}
                className={`gap-1.5 rounded-2xl border p-4 ${
                  n.isRead
                    ? "border-line bg-white"
                    : "border-primary/40 bg-soft/60"
                }`}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-base font-extrabold text-ink">
                    {n.title}
                  </Text>
                  <Text className="text-xs text-muted">
                    {formatRelativeTime(n.createdAt)}
                  </Text>
                </View>
                <Text className="text-sm leading-5 text-muted">{n.body}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
