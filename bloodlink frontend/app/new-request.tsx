import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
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
import { formatDateTime, toApiBloodGroup } from "@/api/mappers";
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

type Errors = Partial<
  Record<"bloodGroup" | "city" | "hospital" | "requiredAt", string>
>;

function addHoursIso(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

export default function NewRequestScreen() {
  const router = useRouter();

  const [bloodGroup, setBloodGroup] = useState<BloodGroup | null>("B+");
  const [units, setUnits] = useState(2);
  const [urgency, setUrgency] = useState<Urgency>("urgent");
  const [city, setCity] = useState("Lahore");
  const [hospital, setHospital] = useState("");
  const [requiredAt, setRequiredAt] = useState(() => addHoursIso(6));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onPost() {
    setServerError(null);
    const next: Errors = {};
    if (bloodGroup === null) next.bloodGroup = "Select a blood group";
    if (city.trim().length < 2) next.city = "Enter a city";
    if (hospital.trim().length < 2) next.hospital = "Enter the hospital";

    const parsedDate = Date.parse(requiredAt.trim());
    if (requiredAt.trim().length === 0 || Number.isNaN(parsedDate)) {
      next.requiredAt = "Enter a valid ISO date/time or use a quick preset";
    } else if (parsedDate <= Date.now()) {
      next.requiredAt = "Required date/time must be in the future";
    }

    setErrors(next);
    if (Object.keys(next).length > 0 || bloodGroup === null) return;

    setSubmitting(true);
    try {
      await requestApi.create({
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
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Unable to post blood request. Check your connection.");
      }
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
          <ScreenHeader title="New blood request" />
        </View>

        <ScrollView
          contentContainerClassName="gap-4 px-5 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {serverError ? (
            <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
              <Text className="text-sm font-bold text-danger">
                {serverError}
              </Text>
            </View>
          ) : null}

          <BloodGroupPicker
            label="Blood group needed"
            value={bloodGroup}
            onChange={(g) => {
              setBloodGroup(g);
              setErrors((e) => ({ ...e, bloodGroup: undefined }));
            }}
            error={errors.bloodGroup}
          />

          <View className="gap-1.5">
            <Text className="text-sm font-bold text-ink">Units</Text>
            <View className="flex-row items-center gap-3">
              <StepButton
                icon="remove"
                label="Decrease units"
                disabled={units <= MIN_UNITS}
                onPress={() => setUnits((u) => Math.max(MIN_UNITS, u - 1))}
              />
              <Text className="w-6 text-center text-xl font-extrabold text-ink">
                {units}
              </Text>
              <StepButton
                icon="add"
                label="Increase units"
                disabled={units >= MAX_UNITS}
                onPress={() => setUnits((u) => Math.min(MAX_UNITS, u + 1))}
              />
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
            onChangeText={(v) => {
              setCity(v);
              setErrors((e) => ({ ...e, city: undefined }));
            }}
            error={errors.city}
            autoCapitalize="words"
          />

          <TextField
            label="Hospital"
            placeholder="Hospital name"
            value={hospital}
            onChangeText={(v) => {
              setHospital(v);
              setErrors((e) => ({ ...e, hospital: undefined }));
            }}
            error={errors.hospital}
            autoCapitalize="words"
          />

          <View className="gap-2">
            <TextField
              label="Required date and time (ISO)"
              placeholder="YYYY-MM-DDTHH:mm:ssZ"
              value={requiredAt}
              onChangeText={(v) => {
                setRequiredAt(v);
                setErrors((e) => ({ ...e, requiredAt: undefined }));
              }}
              error={errors.requiredAt}
            />
            <View className="flex-row flex-wrap gap-2">
              {[
                { label: "In 4 hours", hours: 4 },
                { label: "In 12 hours", hours: 12 },
                { label: "Tomorrow", hours: 24 },
              ].map((preset) => (
                <Pressable
                  key={preset.label}
                  onPress={() => {
                    setRequiredAt(addHoursIso(preset.hours));
                    setErrors((e) => ({ ...e, requiredAt: undefined }));
                  }}
                  className="rounded-full border border-line bg-white px-3 py-1.5 active:bg-soft"
                >
                  <Text className="text-xs font-bold text-ink">
                    {preset.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {!Number.isNaN(Date.parse(requiredAt)) ? (
              <Text className="text-xs text-muted">
                Scheduled for: {formatDateTime(requiredAt)}
              </Text>
            ) : null}
          </View>

          <TextField
            label="Note for donors"
            placeholder="Anything donors should know"
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
            style={{ minHeight: 92, textAlignVertical: "top" }}
          />

          <Text className="text-xs leading-4 text-muted">
            Verified, available, compatible donors in this city are notified.
            Your request can be updated later.
          </Text>
        </ScrollView>

        <View className="px-5 pb-4 pt-2">
          <PrimaryButton
            title="Post request"
            onPress={onPost}
            loading={submitting}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: "add" | "remove";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center rounded-xl border border-line bg-white ${
        disabled ? "opacity-40" : "active:bg-soft"
      }`}
    >
      <Ionicons name={icon} size={18} color="#1F1A19" />
    </Pressable>
  );
}
