import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { donorApi } from "@/api/endpoints";
import { formatShortDate, fromApiBloodGroup } from "@/api/mappers";
import type { ApiDonorProfile, ApiReport } from "@/api/types";
import { Badge, type BadgeTone } from "@/components/Badge";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAuth } from "@/features/auth/AuthContext";

type IconName = ComponentProps<typeof Ionicons>["name"];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const isDonor = user?.role === "DONOR";

  const [profile, setProfile] = useState<ApiDonorProfile | null>(null);
  const [report, setReport] = useState<ApiReport | null>(null);
  const [loadingDonor, setLoadingDonor] = useState(isDonor);

  const loadDonor = useCallback(async () => {
    if (!isDonor) return;
    try {
      const [profRes, repRes] = await Promise.all([
        donorApi.getProfile(),
        donorApi.getLatestReport(),
      ]);
      setProfile(profRes.profile);
      setReport(repRes.report);
    } catch {
      // Keep basic user info visible even if donor profile fetch fails.
    } finally {
      setLoadingDonor(false);
    }
  }, [isDonor]);

  useFocusEffect(
    useCallback(() => {
      void loadDonor();
    }, [loadDonor]),
  );

  const rows: { label: string; icon: IconName; href: Href }[] = [
    {
      label: "BloodCare AI",
      icon: "chatbubble-ellipses-outline",
      href: "/chatbot",
    },
    {
      label: "Notifications",
      icon: "notifications-outline",
      href: "/notifications",
    },
    ...(isDonor
      ? [
          {
            label: "Edit donor profile",
            icon: "create-outline" as IconName,
            href: "/donor/edit-profile" as Href,
          },
        ]
      : []),
    ...(user?.role === "ADMIN"
      ? [
          {
            label: "Admin dashboard",
            icon: "shield-checkmark-outline" as IconName,
            href: "/admin" as Href,
          },
        ]
      : []),
  ];

  const reportBadge: { label: string; tone: BadgeTone } = profile?.isVerified
    ? { label: "Verified", tone: "success" }
    : report?.status === "PENDING"
      ? { label: "Under review", tone: "warn" }
      : report?.status === "REJECTED"
        ? { label: "Rejected", tone: "urgent" }
        : { label: "Not uploaded", tone: "neutral" };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="gap-5 px-5 pb-8 pt-4">
        <Text className="text-3xl font-extrabold text-ink">My profile</Text>

        {isDonor ? (
          loadingDonor ? (
            <View className="items-center py-8">
              <ActivityIndicator size="small" color="#B3202E" />
            </View>
          ) : (
            <>
              <View className="gap-4 rounded-2xl border border-line bg-white p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-extrabold text-ink">
                    Blood-group verification
                  </Text>
                  <Badge label={reportBadge.label} tone={reportBadge.tone} />
                </View>

                <View className="flex-row items-center justify-between px-2">
                  <StepDot
                    step={1}
                    label="Report uploaded"
                    done={Boolean(report)}
                  />
                  <StepDot
                    step={2}
                    label="Admin review"
                    active={report?.status === "PENDING"}
                    done={profile?.isVerified}
                  />
                  <StepDot
                    step={3}
                    label="Verified badge"
                    done={profile?.isVerified}
                  />
                </View>

                {report ? (
                  <Pressable
                    onPress={() => {
                      if (report.signedUrl) {
                        void Linking.openURL(report.signedUrl);
                      }
                    }}
                    className="flex-row items-center gap-3 rounded-xl border border-dashed border-line bg-surface p-3"
                  >
                    <View className="h-10 w-10 items-center justify-center rounded-lg bg-soft">
                      <Ionicons
                        name="document-text-outline"
                        size={20}
                        color="#B3202E"
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-bold text-ink">
                        Blood group report ({fromApiBloodGroup(report.statedBloodGroup)})
                      </Text>
                      <Text className="text-xs text-muted">
                        Uploaded {formatShortDate(report.createdAt)}
                        {report.signedUrl ? " · Tap to open" : ""}
                      </Text>
                      {report.status === "REJECTED" && report.rejectionReason ? (
                        <Text className="mt-1 text-xs font-bold text-danger">
                          Reason: {report.rejectionReason}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                ) : null}

                {report?.status !== "PENDING" ? (
                  <PrimaryButton
                    title={report ? "Upload a new report" : "Upload blood report"}
                    variant="outline"
                    onPress={() => router.push("/donor/upload-report")}
                  />
                ) : null}
              </View>

              <View className="rounded-2xl border border-line bg-white px-4">
                <ProfileRow label="Name" value={user?.name ?? "—"} />
                <ProfileRow label="Phone" value={user?.phone ?? "—"} border />
                <ProfileRow
                  label="City"
                  value={profile?.city ?? "—"}
                  border
                />
                <ProfileRow
                  label="Blood group"
                  value={
                    profile ? fromApiBloodGroup(profile.bloodGroup) : "—"
                  }
                  border
                />
                <ProfileRow
                  label="Last donation"
                  value={formatShortDate(profile?.lastDonationDate)}
                  border
                />
              </View>

              <View className="flex-row items-start gap-2.5 rounded-2xl bg-soft p-4">
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color="#6B6260"
                />
                <Text className="flex-1 text-xs leading-5 text-muted">
                  An administrator confirms only the blood group stated in your
                  report. Verification is not a certificate that you are
                  medically fit to donate. The donation centre decides final
                  eligibility.
                </Text>
              </View>
            </>
          )
        ) : (
          <View className="flex-row items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-soft">
              <Text className="text-xl font-extrabold text-primary">
                {(user?.name ?? "U").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-lg font-extrabold text-ink">
                {user?.name ?? "User"}
              </Text>
              <Text className="text-sm text-muted">
                {user?.phone} · {user?.role}
              </Text>
            </View>
          </View>
        )}

        <View className="overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={() => router.push(row.href)}
              className={`flex-row items-center gap-3 px-4 py-4 active:bg-soft ${
                i > 0 ? "border-t border-line" : ""
              }`}
            >
              <Ionicons name={row.icon} size={20} color="#B3202E" />
              <Text className="flex-1 text-base font-bold text-ink">
                {row.label}
              </Text>
              <Ionicons name="chevron-forward" size={18} color="#6B6260" />
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={async () => {
            await signOut();
            router.replace("/login");
          }}
          className="h-14 items-center justify-center rounded-2xl border border-primary bg-white active:bg-soft"
        >
          <Text className="text-base font-bold text-primary">Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileRow({
  label,
  value,
  border,
}: {
  label: string;
  value: string;
  border?: boolean;
}) {
  return (
    <View
      className={`flex-row items-center justify-between py-3.5 ${
        border ? "border-t border-line" : ""
      }`}
    >
      <Text className="text-sm text-muted">{label}</Text>
      <Text className="text-sm font-extrabold text-ink">{value}</Text>
    </View>
  );
}

function StepDot({
  step,
  label,
  done,
  active,
}: {
  step: number;
  label: string;
  done?: boolean;
  active?: boolean;
}) {
  return (
    <View className="w-24 items-center gap-1.5">
      <View
        className={`h-8 w-8 items-center justify-center rounded-full ${
          done
            ? "bg-success"
            : active
              ? "bg-primary"
              : "border border-line bg-white"
        }`}
      >
        {done ? (
          <Ionicons name="checkmark" size={16} color="#fff" />
        ) : (
          <Text
            className={`text-xs font-extrabold ${
              active ? "text-white" : "text-muted"
            }`}
          >
            {step}
          </Text>
        )}
      </View>
      <Text className="text-center text-xs font-bold text-ink">{label}</Text>
    </View>
  );
}
