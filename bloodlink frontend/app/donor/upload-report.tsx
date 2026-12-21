import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError, getApiBaseUrl } from "@/api/client";
import { getStoredToken } from "@/api/storage";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";

type SelectedFile = {
  name: string;
  type: string;
  uri?: string;
  webFile?: File;
};

export default function UploadReportScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<SelectedFile | null>(null);
  const [manualUri, setManualUri] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function pickWebFile() {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,image/jpeg,image/png";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      setError(null);
      setSelected({
        name: file.name,
        type: file.type || "application/pdf",
        webFile: file,
      });
    };
    input.click();
  }

  async function onUpload() {
    setError(null);

    let formData: FormData;
    if (selected?.webFile) {
      formData = new FormData();
      formData.append("file", selected.webFile);
    } else if (manualUri.trim()) {
      const uri = manualUri.trim();
      const fileName = uri.split("/").pop() || "blood-report.jpg";
      const isPdf = fileName.toLowerCase().endsWith(".pdf");
      formData = new FormData();
      formData.append("file", {
        uri,
        name: fileName,
        type: isPdf ? "application/pdf" : "image/jpeg",
      } as unknown as Blob);
    } else {
      setError("Select a PDF, JPG, or PNG blood-group report first.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getStoredToken();
      const res = await fetch(`${getApiBaseUrl()}/donor/report`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      const payload = (await res.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;

      if (!res.ok) {
        throw new ApiError(
          res.status,
          payload?.message || payload?.error || `Upload failed (${res.status})`,
        );
      }

      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not upload report. Check your connection.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-8 pt-4"
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title="Upload blood report" />

        <Text className="text-sm leading-5 text-muted">
          Upload a clear lab report (PDF, JPG, or PNG, max 5 MB) showing your
          blood group. An administrator will review and verify it.
        </Text>

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        {Platform.OS === "web" ? (
          <Pressable
            onPress={pickWebFile}
            className="items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-white py-10 active:bg-soft"
          >
            <Ionicons name="cloud-upload-outline" size={40} color="#B3202E" />
            <Text className="text-base font-extrabold text-ink">
              {selected ? selected.name : "Choose PDF, JPG, or PNG file"}
            </Text>
            <Text className="text-xs text-muted">
              Tap to select a file from your device
            </Text>
          </Pressable>
        ) : (
          <TextField
            label="Report file URI"
            placeholder="file:///.../blood-report.pdf"
            value={manualUri}
            onChangeText={(v) => {
              setManualUri(v);
              setError(null);
            }}
            autoCapitalize="none"
          />
        )}

        <View className="flex-row items-start gap-2.5 rounded-2xl bg-soft p-4">
          <Ionicons
            name="information-circle-outline"
            size={18}
            color="#6B6260"
          />
          <Text className="flex-1 text-xs leading-5 text-muted">
            Verification confirms only the blood group stated in your report.
            Final medical eligibility is determined at the donation centre.
          </Text>
        </View>

        <PrimaryButton
          title="Submit report for review"
          onPress={onUpload}
          loading={submitting}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
