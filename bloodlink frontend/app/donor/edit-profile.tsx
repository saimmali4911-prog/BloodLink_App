import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { donorApi } from "@/api/endpoints";
import { fromApiBloodGroup, toApiBloodGroup } from "@/api/mappers";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { useAuth } from "@/features/auth/AuthContext";
import type { BloodGroup } from "@/features/auth/types";

export default function EditDonorProfileScreen() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [city, setCity] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | null>(null);
  const [lastDonationDate, setLastDonationDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const res = await donorApi.getProfile();
          if (!active) return;
          setCity(res.profile.city);
          setBloodGroup(fromApiBloodGroup(res.profile.bloodGroup));
          setLastDonationDate(
            res.profile.lastDonationDate
              ? res.profile.lastDonationDate.slice(0, 10)
              : "",
          );
        } catch (err) {
          if (active) {
            setError(
              err instanceof ApiError ? err.message : "Failed to load profile.",
            );
          }
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  async function onSave() {
    setError(null);
    if (city.trim().length < 2) {
      setError("Enter a valid city.");
      return;
    }
    if (!bloodGroup) {
      setError("Select your blood group.");
      return;
    }

    const trimmedDate = lastDonationDate.trim();
    let parsedDate: string | null | undefined = undefined;
    if (trimmedDate === "") {
      parsedDate = null;
    } else {
      const ms = Date.parse(trimmedDate);
      if (Number.isNaN(ms) || ms > Date.now()) {
        setError("Last donation date must be a valid past date (YYYY-MM-DD).");
        return;
      }
      parsedDate = new Date(ms).toISOString();
    }

    setSaving(true);
    try {
      await donorApi.updateProfile({
        city: city.trim(),
        bloodGroup: toApiBloodGroup(bloodGroup),
        lastDonationDate: parsedDate,
      });
      await refreshUser();
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not update profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="px-5 pt-4">
          <ScreenHeader title="Edit donor profile" />
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#B3202E" />
          </View>
        ) : (
          <ScrollView
            contentContainerClassName="gap-4 px-5 pb-8 pt-4"
            keyboardShouldPersistTaps="handled"
          >
            {error ? (
              <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
                <Text className="text-sm font-bold text-danger">{error}</Text>
              </View>
            ) : null}

            <TextField
              label="City"
              value={city}
              onChangeText={setCity}
              autoCapitalize="words"
            />

            <BloodGroupPicker
              label="Blood group"
              value={bloodGroup}
              onChange={setBloodGroup}
            />

            <TextField
              label="Last donation date (YYYY-MM-DD, optional)"
              placeholder="2026-08-14"
              value={lastDonationDate}
              onChangeText={setLastDonationDate}
            />

            <Text className="text-xs leading-4 text-muted">
              Changing your blood group will reset your verification status until
              an administrator reviews a new report.
            </Text>

            <View className="mt-2">
              <PrimaryButton
                title="Save changes"
                onPress={onSave}
                loading={saving}
              />
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
