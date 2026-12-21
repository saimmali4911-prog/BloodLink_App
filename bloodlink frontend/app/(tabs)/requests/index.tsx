import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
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
import { donorApi, requestApi } from "@/api/endpoints";
import type {
  ApiBloodRequest,
  ApiMatchedRequestItem,
  ApiRequestStatus,
} from "@/api/types";
import { RequestCard } from "@/components/RequestCard";
import { useAuth } from "@/features/auth/AuthContext";

const STATUS_FILTERS: readonly { label: string; value?: ApiRequestStatus }[] = [
  { label: "All" },
  { label: "Open", value: "OPEN" },
  { label: "Fulfilled", value: "FULFILLED" },
  { label: "Closed", value: "CLOSED" },
];

export default function RequestsListScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isDonor = user?.role === "DONOR";

  const [statusFilter, setStatusFilter] = useState<ApiRequestStatus | undefined>();
  const [myRequests, setMyRequests] = useState<ApiBloodRequest[]>([]);
  const [matched, setMatched] = useState<ApiMatchedRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      if (isDonor) {
        const res = await donorApi.getMatchedRequests(1, 50);
        setMatched(res.requests);
      } else if (user.role === "RECIPIENT") {
        const res = await requestApi.listMine(statusFilter, 1, 50);
        setMyRequests(res.requests);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, isDonor, statusFilter]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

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
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-extrabold text-ink">
            {isDonor ? "Matched requests" : "My requests"}
          </Text>
          {!isDonor && user?.role === "RECIPIENT" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New request"
              onPress={() => router.push("/new-request")}
              className="h-10 w-10 items-center justify-center rounded-full bg-primary active:bg-primary-dark"
            >
              <Ionicons name="add" size={22} color="#fff" />
            </Pressable>
          ) : null}
        </View>

        {!isDonor && user?.role === "RECIPIENT" ? (
          <View className="flex-row flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <Pressable
                  key={f.label}
                  onPress={() => setStatusFilter(f.value)}
                  className={`rounded-full px-4 py-1.5 ${
                    active
                      ? "bg-primary"
                      : "border border-line bg-white active:bg-soft"
                  }`}
                >
                  <Text
                    className={`text-sm font-bold ${
                      active ? "text-white" : "text-ink"
                    }`}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#B3202E" />
          </View>
        ) : isDonor ? (
          matched.length === 0 ? (
            <View className="items-center py-16">
              <Text className="text-muted">
                No matched blood requests right now.
              </Text>
            </View>
          ) : (
            matched.map((item) => (
              <RequestCard
                key={item.responseId}
                request={item.request}
                responseStatus={item.responseStatus}
              />
            ))
          )
        ) : myRequests.length === 0 ? (
          <View className="items-center py-16">
            <Text className="text-muted">You have not posted any requests.</Text>
          </View>
        ) : (
          myRequests.map((r) => <RequestCard key={r.id} request={r} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
