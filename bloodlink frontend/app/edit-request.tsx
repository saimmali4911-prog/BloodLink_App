import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { requestApi } from "@/api/endpoints";
import {
  formatDateTime,
  fromApiBloodGroup,
  toApiBloodGroup,
} from "@/api/mappers";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { TextField } from "@/components/TextField";
import type { BloodGroup } from "@/features/auth/types";
import type { Urgency } from "@/types/domain";

const URGENCY_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "urgent", label: "Urgent" },
] as const satisfies readonly { value: Urgency; label: string }[];

const MIN_UNITS = 1;
const MAX_UNITS = 10;

export default function EditRequestScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | null>(null);
  const [units, setUnits] = useState(1);
  const [minUnits, setMinUnits] = useState(1);
  const [urgency, setUrgency] = useState<Urgency>("normal");
  const [city, setCity] = useState("");
  const [hospital, setHospital] = useState("");
  const [requiredAt, setRequiredAt] = useState("");
  const [note, setNote] = useState("");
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
          const res = await requestApi.getById(id);
          if (!active) return;
          const r = res.request;
          setBloodGroup(fromApiBloodGroup(r.bloodGroup));
          setUnits(r.unitsNeeded);
          setMinUnits(Math.max(MIN_UNITS, r.confirmedUnits));
          setUrgency(r.urgency === "URGENT" ? "urgent" : "normal");
          setCity(r.city);
          setHospital(r.hospital);
          setRequiredAt(r.requiredAt);
          setNote(r.note ?? "");
        } catch (err) {
          if (active) {
            setError(
              err instanceof ApiError ? err.message : "Failed to load request.",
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

  async function onSave() {
    if (!id || !bloodGroup) return;
    setError(null);

    if (city.trim().length < 2) {
      setError("Enter a valid city.");
      return;
    }
    if (hospital.trim().length < 2) {
      setError("Enter a valid hospital name.");
      return;
    }
    const parsedDate = Date.parse(requiredAt.trim());
    if (Number.isNaN(parsedDate) || parsedDate <= Date.now()) {
      setError("Required date/time must be a valid future ISO timestamp.");
      return;
    }

    setSubmitting(true);
    try {
      await requestApi.update(id, {
        bloodGroup: toApiBloodGroup(bloodGroup),
        unitsNeeded: units,
        urgency: urgency === "urgent" ? "URGENT" : "NORMAL",
        city: city.trim(),
        hospital: hospital.trim(),
        requiredAt: new Date(parsedDate).toISOString(),
        note: note.trim() ? note.trim() : null,
      });
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not update request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="px-5 pt-4">
          <ScreenHeader title="Edit blood request" />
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

            <BloodGroupPicker
              label="Blood group needed"
              value={bloodGroup}
              onChange={setBloodGroup}
            />

            <View className="gap-1.5">
              <Text className="text-sm font-bold text-ink">Units</Text>
              <View className="flex-row items-center gap-3">
                <Pressable
                  disabled={units <= minUnits}
                  onPress={() => setUnits((u) => Math.max(minUnits, u - 1))}
                  className={`h-11 w-11 items-center justify-center rounded-xl border border-line bg-white ${
                    units <= minUnits ? "opacity-40" : "active:bg-soft"
                  }`}
                >
                  <Ionicons name="remove" size={18} color="#1F1A19" />
                </Pressable>
                <Text className="w-6 text-center text-xl font-extrabold text-ink">
                  {units}
                </Text>
                <Pressable
                  disabled={units >= MAX_UNITS}
                  onPress={() => setUnits((u) => Math.min(MAX_UNITS, u + 1))}
                  className={`h-11 w-11 items-center justify-center rounded-xl border border-line bg-white ${
                    units >= MAX_UNITS ? "opacity-40" : "active:bg-soft"
                  }`}
                >
                  <Ionicons name="add" size={18} color="#1F1A19" />
                </Pressable>
                <View className="ml-1 flex-1">
                  <SegmentedControl
                    options={URGENCY_OPTIONS}
                    value={urgency}
                    onChange={setUrgency}
                  />
                </View>
              </View>
            </View>

            <TextField
              label="City"
              value={city}
              onChangeText={setCity}
              autoCapitalize="words"
            />

            <TextField
              label="Hospital"
              value={hospital}
              onChangeText={setHospital}
              autoCapitalize="words"
            />

            <TextField
              label="Required date and time (ISO)"
              value={requiredAt}
              onChangeText={setRequiredAt}
            />
            {!Number.isNaN(Date.parse(requiredAt)) ? (
              <Text className="text-xs text-muted">
                Scheduled for: {formatDateTime(requiredAt)}
              </Text>
            ) : null}

            <TextField
              label="Note for donors"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={4}
              style={{ minHeight: 92, textAlignVertical: "top" }}
            />

            <View className="mt-2">
              <PrimaryButton
                title="Save changes"
                onPress={onSave}
                loading={submitting}
              />
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
