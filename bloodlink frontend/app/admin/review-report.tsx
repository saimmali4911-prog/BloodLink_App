import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { adminApi } from "@/api/endpoints";
import { formatShortDate, fromApiBloodGroup } from "@/api/mappers";
import type { ApiAdminReportDetail } from "@/api/types";
import { Badge } from "@/components/Badge";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";

const MONO = Platform.select({ android: "monospace", default: "Menlo" });

export default function ReviewReportScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [report, setReport] = useState<ApiAdminReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!id) {
        setLoading(false);
        return;
      }
      let active = true;
      (async () => {
        try {
          const res = await adminApi.getReportById(id);
          if (active) setReport(res.report);
        } catch (err) {
          if (active) {
            setError(
              err instanceof ApiError ? err.message : "Failed to load report.",
            );
          }
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, [id]),
  );

  async function onVerify() {
    if (!id) return;
    setError(null);
    setSubmitting(true);
    try {
      await adminApi.verifyReport(id);
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not verify report.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function onReject() {
    if (!id) return;
    if (reason.trim().length < 5) {
      setReasonError("Enter a reason (at least 5 characters) to reject");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await adminApi.rejectReport(id, reason.trim());
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not reject report.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-surface px-5 pt-4">
        <ScreenHeader title="Review report" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#B3202E" />
        </View>
      </SafeAreaView>
    );
  }

  if (!report) {
    return (
      <SafeAreaView className="flex-1 bg-surface px-5 pt-4">
        <ScreenHeader title="Review report" />
        <Text className="mt-8 text-center text-muted">
          {error ?? "Report not found."}
        </Text>
      </SafeAreaView>
    );
  }

  const extractedLines = report.ocrExtractedText
    ? report.ocrExtractedText.split(/\r?\n/).filter(Boolean)
    : ["No OCR text extracted yet."];

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="gap-4 px-5 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title="Review report"
            right={
              <Badge
                label={
                  report.status === "PENDING"
                    ? "Under review"
                    : report.status
                }
                tone={
                  report.status === "VERIFIED"
                    ? "success"
                    : report.status === "REJECTED"
                      ? "urgent"
                      : "warn"
                }
              />
            }
          />

          {error ? (
            <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
              <Text className="text-sm font-bold text-danger">{error}</Text>
            </View>
          ) : null}

          <View className="flex-row items-center justify-between rounded-2xl border border-line bg-white p-4">
            <View>
              <Text className="text-lg font-extrabold text-ink">
                {report.donor.name}
              </Text>
              <Text className="text-sm text-muted">
                {report.donor.donorProfile?.city ?? "—"} · Uploaded{" "}
                {formatShortDate(report.createdAt)}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs text-muted">Stated group</Text>
              <Text className="text-3xl font-extrabold text-primary">
                {fromApiBloodGroup(report.statedBloodGroup)}
              </Text>
            </View>
          </View>

          <View className="items-center gap-2 rounded-2xl border-2 border-dashed border-line py-8">
            <Ionicons name="document-outline" size={44} color="#B3202E" />
            <Text className="text-base font-extrabold text-ink">
              {report.mimeType ?? "Blood group report"}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                if (report.signedUrl) {
                  void Linking.openURL(report.signedUrl);
                }
              }}
            >
              <Text className="text-sm font-bold text-primary">
                Open full report
              </Text>
            </Pressable>
          </View>

          <View className="gap-3 rounded-2xl border border-line bg-white p-4">
            <Text className="text-base font-extrabold text-ink">
              Extracted text
            </Text>
            <View className="gap-1 rounded-xl bg-surface p-3">
              {extractedLines.map((line, idx) => (
                <Text
                  key={`${idx}-${line}`}
                  className="text-sm text-ink"
                  style={{ fontFamily: MONO }}
                >
                  {line}
                </Text>
              ))}
            </View>
            <Text className="text-sm leading-5 text-muted">
              Text is extracted to assist you. Check it against the report. You
              make the decision.
            </Text>
          </View>

          {report.status === "PENDING" ? (
            <TextField
              label="Reason (required if rejecting)"
              placeholder="For example: report is not readable"
              value={reason}
              onChangeText={(v) => {
                setReason(v);
                setReasonError(undefined);
              }}
              error={reasonError}
            />
          ) : null}

          <View className="rounded-xl bg-soft p-3">
            <Text className="text-sm leading-5 text-muted">
              Verification confirms only the blood group stated in the report.
              It is not a certificate of medical fitness to donate.
            </Text>
          </View>
        </ScrollView>

        {report.status === "PENDING" ? (
          <View className="flex-row gap-3 px-5 pb-4 pt-2">
            <View className="flex-1">
              <PrimaryButton
                title="Reject"
                variant="outline"
                loading={submitting}
                onPress={onReject}
              />
            </View>
            <View className="flex-1">
              <PrimaryButton
                title="Verify donor"
                variant="success"
                loading={submitting}
                onPress={onVerify}
              />
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
