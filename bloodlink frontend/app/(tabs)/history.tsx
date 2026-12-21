import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { donorApi, requestApi } from "@/api/endpoints";
import { formatShortDate, fromApiBloodGroup } from "@/api/mappers";
import type {
  ApiBloodRequest,
  ApiDonationHistoryItem,
  ApiDonorProgress,
} from "@/api/types";
import { ProgressBar } from "@/components/ProgressBar";
import { RequestCard } from "@/components/RequestCard";
import { useAuth } from "@/features/auth/AuthContext";

export default function HistoryScreen() {
  const { user } = useAuth();
  const isDonor = user?.role === "DONOR";

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [progress, setProgress] = useState<ApiDonorProgress | null>(null);
  const [donations, setDonations] = useState<ApiDonationHistoryItem[]>([]);
  const [pastRequests, setPastRequests] = useState<ApiBloodRequest[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      if (isDonor) {
        const [progRes, histRes] = await Promise.all([
          donorApi.getProgress(),
          donorApi.getHistory(1, 30),
        ]);
        setProgress(progRes);
        setDonations(histRes.donations);
      } else if (user.role === "RECIPIENT") {
        const res = await requestApi.listMine("FULFILLED", 1, 30);
        setPastRequests(res.requests);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, isDonor]);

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
        <Text className="text-3xl font-extrabold text-ink">
          {isDonor ? "History and badges" : "History"}
        </Text>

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
          <>
            {progress ? (
              <View className="gap-3 rounded-3xl bg-ink p-5">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-xs text-white/70">Current level</Text>
                    <Text className="mt-1 text-2xl font-extrabold text-white">
                      Level {progress.level} · {progress.levelName}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-3xl font-extrabold text-white">
                      {progress.confirmedDonations}
                    </Text>
                    <Text className="text-xs text-white/70">donations</Text>
                  </View>
                </View>

                <ProgressBar
                  value={progress.confirmedDonations}
                  max={
                    progress.donationsForNextLevel ??
                    Math.max(1, progress.confirmedDonations)
                  }
                  trackClassName="bg-white/20"
                  fillClassName="bg-primary"
                />

                <Text className="text-xs leading-4 text-white/80">
                  Recognition only. No payments or financial rewards.
                </Text>
              </View>
            ) : null}

            <View className="gap-2">
              <Text className="text-xl font-extrabold text-ink">Badges</Text>
              {progress && progress.badges.length > 0 ? (
                <View className="flex-row flex-wrap gap-2.5">
                  {progress.badges.map((badge) => (
                    <View
                      key={badge.code}
                      className="w-[48%] items-center gap-2 rounded-2xl border border-line bg-white p-3.5"
                    >
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-success-soft">
                        <Ionicons
                          name="shield-checkmark-outline"
                          size={20}
                          color="#1E7A4C"
                        />
                      </View>
                      <Text className="text-center text-sm font-bold text-ink">
                        {badge.name}
                      </Text>
                    </View>
                  ))}
                  {progress.donationsForNextLevel ? (
                    <View className="w-[48%] items-center gap-2 rounded-2xl border border-dashed border-line bg-surface p-3.5">
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-soft">
                        <Ionicons
                          name="lock-closed-outline"
                          size={18}
                          color="#6B6260"
                        />
                      </View>
                      <Text className="text-center text-sm font-bold text-muted">
                        Level {progress.level + 1}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View className="rounded-2xl border border-line bg-white p-4">
                  <Text className="text-sm text-muted">
                    Earn badges by verifying your blood report and completing
                    confirmed donations.
                  </Text>
                </View>
              )}
            </View>

            <View className="gap-3">
              <Text className="text-xl font-extrabold text-ink">
                Confirmed donations
              </Text>
              {donations.length === 0 ? (
                <View className="items-center rounded-2xl border border-line bg-white p-6">
                  <Text className="text-sm text-muted">
                    No confirmed donations yet.
                  </Text>
                </View>
              ) : (
                donations.map((d) => (
                  <View
                    key={d.id}
                    className="gap-2 rounded-2xl border border-line bg-white p-4"
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="flex-1 pr-2 text-base font-extrabold text-ink">
                        {d.hospital}, {d.city}
                      </Text>
                      <Text className="text-xs text-muted">
                        {formatShortDate(d.date)}
                      </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                      <View className="rounded-lg bg-soft px-2.5 py-1">
                        <Text className="text-xs font-extrabold text-primary">
                          {fromApiBloodGroup(d.bloodGroup)} · {d.units}{" "}
                          {d.units === 1 ? "unit" : "units"}
                        </Text>
                      </View>

                      {d.review ? (
                        <View className="flex-row items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Ionicons
                              key={star}
                              name={
                                star <= d.review!.rating
                                  ? "star"
                                  : "star-outline"
                              }
                              size={14}
                              color="#D49B00"
                            />
                          ))}
                          <Text className="ml-1 text-xs text-muted">
                            Recipient review
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-xs text-muted">No review yet</Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        ) : pastRequests.length === 0 ? (
          <View className="items-center py-16">
            <Text className="text-muted">No completed requests yet.</Text>
          </View>
        ) : (
          pastRequests.map((r) => <RequestCard key={r.id} request={r} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
