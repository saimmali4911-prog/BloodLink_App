import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { donorApi, notificationApi, requestApi } from "@/api/endpoints";
import { formatShortDate, fromApiBloodGroup } from "@/api/mappers";
import type {
  ApiBloodRequest,
  ApiDonorProfile,
  ApiDonorProgress,
  ApiMatchedRequestItem,
} from "@/api/types";
import { Badge } from "@/components/Badge";
import { ProgressBar } from "@/components/ProgressBar";
import { RequestCard } from "@/components/RequestCard";
import { useAuth } from "@/features/auth/AuthContext";

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Recipient state
  const [myRequests, setMyRequests] = useState<ApiBloodRequest[]>([]);

  // Donor state
  const [profile, setProfile] = useState<ApiDonorProfile | null>(null);
  const [matched, setMatched] = useState<ApiMatchedRequestItem[]>([]);
  const [progress, setProgress] = useState<ApiDonorProgress | null>(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const notifRes = await notificationApi
        .list(1, 1)
        .catch(() => ({ unreadCount: 0 }));
      setUnreadCount(notifRes.unreadCount);

      if (user.role === "DONOR") {
        const [profRes, reqRes, progRes] = await Promise.all([
          donorApi.getProfile(),
          donorApi.getMatchedRequests(1, 5),
          donorApi.getProgress(),
        ]);
        setProfile(profRes.profile);
        setMatched(reqRes.requests);
        setProgress(progRes);
      } else if (user.role === "RECIPIENT") {
        const reqRes = await requestApi.listMine(undefined, 1, 5);
        setMyRequests(reqRes.requests);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load dashboard.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  async function toggleAvailability(nextValue: boolean) {
    if (!profile || togglingAvailability) return;
    setTogglingAvailability(true);
    setProfile({ ...profile, isAvailable: nextValue });
    try {
      const res = await donorApi.updateAvailability(nextValue);
      setProfile(res.profile);
    } catch (err) {
      setProfile({ ...profile, isAvailable: !nextValue });
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not update availability.",
      );
    } finally {
      setTogglingAvailability(false);
    }
  }

  const displayName = user?.name ?? "User";
  const isDonor = user?.role === "DONOR";

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-8 pt-3"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            tintColor="#B3202E"
          />
        }
      >
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-soft">
            <Text className="text-lg font-extrabold text-primary">
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="text-sm text-muted">Assalam o Alaikum,</Text>
            <Text className="text-2xl font-extrabold text-ink">
              {displayName}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={() => router.push("/notifications")}
            className="relative h-11 w-11 items-center justify-center rounded-full border border-line bg-white active:bg-soft"
          >
            <Ionicons name="notifications-outline" size={20} color="#1F1A19" />
            {unreadCount > 0 ? (
              <View className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-primary" />
            ) : null}
          </Pressable>
        </View>

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#B3202E" />
          </View>
        ) : isDonor ? (
          <>
            {profile ? (
              <View className="gap-3 rounded-3xl border border-line bg-white p-4">
                <View className="flex-row items-center justify-between">
                  {profile.isVerified ? (
                    <Badge label="Verified donor" tone="success" />
                  ) : (
                    <Pressable
                      onPress={() => router.push("/donor/upload-report")}
                    >
                      <Badge label="Upload report to verify" tone="warn" />
                    </Pressable>
                  )}
                  <Text className="text-2xl font-extrabold text-primary">
                    {fromApiBloodGroup(profile.bloodGroup)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-base font-extrabold text-ink">
                      Available to donate
                    </Text>
                    <Text className="text-sm text-muted">
                      Matching requests in {profile.city} will notify you.
                    </Text>
                  </View>
                  <Switch
                    value={profile.isAvailable}
                    onValueChange={toggleAvailability}
                    disabled={togglingAvailability}
                    trackColor={{ false: "#D9CFCC", true: "#1E7A4C" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View className="border-t border-line pt-3">
                  <Text className="text-sm text-muted">
                    Last donation:{" "}
                    <Text className="font-bold text-ink">
                      {formatShortDate(profile.lastDonationDate)}
                    </Text>
                  </Text>
                </View>
              </View>
            ) : null}

            <View className="flex-row items-center justify-between">
              <Text className="text-xl font-extrabold text-ink">
                Requests near you
              </Text>
              <Link href="/requests" className="text-sm font-bold text-primary">
                See all
              </Link>
            </View>

            {matched.length === 0 ? (
              <View className="items-center rounded-2xl border border-line bg-white p-6">
                <Text className="text-sm text-muted">
                  No open matching requests right now.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {matched.map((item) => (
                  <RequestCard
                    key={item.responseId}
                    request={item.request}
                    responseStatus={item.responseStatus}
                  />
                ))}
              </View>
            )}

            {progress ? (
              <View className="gap-2.5 rounded-3xl bg-ink p-5">
                <View className="flex-row items-baseline justify-between">
                  <Text className="text-lg font-extrabold text-white">
                    Level {progress.level} · {progress.levelName}
                  </Text>
                  <Text className="text-sm font-bold text-white/80">
                    {progress.donationsForNextLevel
                      ? `${progress.confirmedDonations} of ${progress.donationsForNextLevel} donations`
                      : `${progress.confirmedDonations} donations`}
                  </Text>
                </View>
                <ProgressBar
                  value={progress.confirmedDonations}
                  max={progress.donationsForNextLevel ?? Math.max(1, progress.confirmedDonations)}
                  trackClassName="bg-white/20"
                  fillClassName="bg-primary"
                />
                <Text className="text-xs text-white/80">
                  {progress.donationsForNextLevel
                    ? `${Math.max(
                        0,
                        progress.donationsForNextLevel -
                          progress.confirmedDonations,
                      )} more confirmed donations to reach Level ${progress.level + 1}`
                    : "Top donor recognition level reached. Thank you!"}
                </Text>
              </View>
            ) : null}
          </>
        ) : user?.role === "ADMIN" ? (
          <View className="gap-3 rounded-3xl bg-primary p-5">
            <Text className="text-2xl font-extrabold text-white">
              Admin Workspace
            </Text>
            <Text className="text-sm leading-5 text-white/90">
              Review donor blood-group reports, manage users, and monitor blood
              requests.
            </Text>
            <Pressable
              onPress={() => router.push("/admin")}
              className="mt-1 h-14 items-center justify-center rounded-2xl bg-white active:bg-soft"
            >
              <Text className="text-base font-bold text-primary">
                Open Admin Dashboard
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View className="gap-3 rounded-3xl bg-primary p-5">
              <Text className="text-2xl font-extrabold text-white">
                Need blood for a patient?
              </Text>
              <Text className="text-sm leading-5 text-white/90">
                Post a request and verified, available donors in your city are
                notified.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/new-request")}
                className="mt-1 h-14 items-center justify-center rounded-2xl bg-white active:bg-soft"
              >
                <Text className="text-base font-bold text-primary">
                  Create blood request
                </Text>
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xl font-extrabold text-ink">
                Your requests
              </Text>
              <Link href="/requests" className="text-sm font-bold text-primary">
                See all
              </Link>
            </View>

            {myRequests.length === 0 ? (
              <View className="items-center rounded-2xl border border-line bg-white p-6">
                <Text className="text-sm text-muted">
                  You have not posted any blood requests yet.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {myRequests.map((r) => (
                  <RequestCard key={r.id} request={r} />
                ))}
              </View>
            )}

            <View className="flex-row items-start gap-2">
              <Ionicons
                name="information-circle-outline"
                size={16}
                color="#6B6260"
              />
              <Text className="flex-1 text-xs leading-4 text-muted">
                A donor&apos;s contact details appear only after they accept
                your request.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
