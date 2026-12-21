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
import { adminApi } from "@/api/endpoints";
import {
  formatDateTime,
  formatShortDate,
  fromApiBloodGroup,
} from "@/api/mappers";
import type {
  ApiAdminDashboard,
  ApiAdminReportListItem,
  ApiAdminRequestItem,
  ApiAdminUser,
} from "@/api/types";
import { Badge } from "@/components/Badge";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useAuth } from "@/features/auth/AuthContext";

type AdminTab = "reports" | "users" | "requests";

const TAB_OPTIONS = [
  { value: "reports", label: "Reports" },
  { value: "users", label: "Users" },
  { value: "requests", label: "Requests" },
] as const satisfies readonly { value: AdminTab; label: string }[];

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const [tab, setTab] = useState<AdminTab>("reports");
  const [dashboard, setDashboard] = useState<ApiAdminDashboard | null>(null);
  const [reports, setReports] = useState<ApiAdminReportListItem[]>([]);
  const [users, setUsers] = useState<ApiAdminUser[]>([]);
  const [requests, setRequests] = useState<ApiAdminRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [dashRes, repRes, userRes, reqRes] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.listReports("PENDING", 1, 30),
        adminApi.listUsers({ page: 1 }),
        adminApi.listRequests(undefined, 1),
      ]);
      setDashboard(dashRes.dashboard);
      setReports(repRes.reports);
      setUsers(userRes.users);
      setRequests(reqRes.requests);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load admin data.",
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

  async function toggleSuspend(target: ApiAdminUser) {
    setBusyUserId(target.id);
    setError(null);
    try {
      if (target.isActive) {
        await adminApi.suspendUser(target.id, "Suspended by administrator");
      } else {
        await adminApi.unsuspendUser(target.id);
      }
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not update user status.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-8 pt-4"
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
          <View>
            <Text className="text-sm text-muted">Admin panel</Text>
            <Text className="text-3xl font-extrabold text-ink">
              {user?.name ?? "Administrator"}
            </Text>
          </View>
          <Pressable
            onPress={async () => {
              await signOut();
              router.replace("/login");
            }}
            className="h-10 items-center justify-center rounded-xl border border-line bg-white px-3.5 active:bg-soft"
          >
            <Text className="text-sm font-bold text-primary">Sign out</Text>
          </Pressable>
        </View>

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        {dashboard ? (
          <View className="flex-row flex-wrap gap-3">
            <StatCard
              label="Pending reports"
              value={dashboard.pendingReports}
              accent
            />
            <StatCard label="Verified donors" value={dashboard.verifiedDonors} />
            <StatCard label="Open requests" value={dashboard.openRequests} />
            <StatCard
              label="Fulfilled"
              value={dashboard.fulfilledRequests}
            />
          </View>
        ) : null}

        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={setTab} />

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#B3202E" />
          </View>
        ) : tab === "reports" ? (
          reports.length === 0 ? (
            <View className="items-center rounded-2xl border border-line bg-white p-6">
              <Text className="text-sm text-muted">
                No pending reports to review.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {reports.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() =>
                    router.push({
                      pathname: "/admin/review-report",
                      params: { id: r.id },
                    })
                  }
                  className="flex-row items-center gap-3 rounded-2xl border border-line bg-white p-4 active:bg-soft"
                >
                  <View className="h-12 w-12 items-center justify-center rounded-xl bg-soft">
                    <Text className="text-base font-extrabold text-primary">
                      {fromApiBloodGroup(r.statedBloodGroup)}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-base font-extrabold text-ink">
                      {r.donorName}
                    </Text>
                    <Text className="text-sm text-muted">
                      {r.city ?? "—"} · {formatShortDate(r.createdAt)}
                    </Text>
                  </View>
                  <Badge label="Pending" tone="warn" />
                  <Ionicons name="chevron-forward" size={18} color="#6B6260" />
                </Pressable>
              ))}
            </View>
          )
        ) : tab === "users" ? (
          <View className="gap-3">
            {users.map((u) => (
              <View
                key={u.id}
                className="gap-3 rounded-2xl border border-line bg-white p-4"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-extrabold text-ink">
                      {u.name}
                    </Text>
                    <Text className="text-sm text-muted">
                      {u.role} {u.city ? `· ${u.city}` : ""}
                    </Text>
                  </View>
                  <Badge
                    label={u.isActive ? "Active" : "Suspended"}
                    tone={u.isActive ? "success" : "urgent"}
                  />
                </View>

                {u.role !== "ADMIN" ? (
                  <PrimaryButton
                    title={u.isActive ? "Suspend user" : "Unsuspend user"}
                    variant={u.isActive ? "outline" : "outlineSuccess"}
                    size="sm"
                    loading={busyUserId === u.id}
                    onPress={() => toggleSuspend(u)}
                  />
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <View className="gap-3">
            {requests.map((req) => (
              <View
                key={req.id}
                className="gap-1.5 rounded-2xl border border-line bg-white p-4"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-extrabold text-ink">
                    {fromApiBloodGroup(req.bloodGroup)} · {req.hospital}
                  </Text>
                  <Badge
                    label={req.status}
                    tone={
                      req.status === "FULFILLED"
                        ? "success"
                        : req.status === "OPEN"
                          ? "warn"
                          : "neutral"
                    }
                  />
                </View>
                <Text className="text-sm text-muted">
                  By {req.recipientName} · {req.city} · {req.confirmedUnits}/
                  {req.unitsNeeded} units
                </Text>
                <Text className="text-xs text-muted">
                  Needed: {formatDateTime(req.requiredAt)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <View
      className={`w-[48%] gap-1 rounded-2xl border p-4 ${
        accent ? "border-primary bg-primary" : "border-line bg-white"
      }`}
    >
      <Text
        className={`text-2xl font-extrabold ${
          accent ? "text-white" : "text-ink"
        }`}
      >
        {value}
      </Text>
      <Text
        className={`text-xs font-bold ${
          accent ? "text-white/90" : "text-muted"
        }`}
      >
        {label}
      </Text>
    </View>
  );
}
