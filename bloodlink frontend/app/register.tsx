import { Link, useRouter } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { normalizePhone, toApiBloodGroup } from "@/api/mappers";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { Checkbox } from "@/components/Checkbox";
import { CityPicker } from "@/components/CityPicker";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import { TextField } from "@/components/TextField";
import { useAuth } from "@/features/auth/AuthContext";
import type {
  RegisterErrors,
  RegisterForm,
  Role,
} from "@/features/auth/types";
import { validateRegister } from "@/features/auth/validation";

const ROLE_OPTIONS = [
  { value: "donor", label: "Donor" },
  { value: "recipient", label: "Recipient" },
] as const satisfies readonly { value: Role; label: string }[];

const INITIAL_FORM: RegisterForm = {
  role: "donor",
  fullName: "",
  phone: "",
  city: "Lahore",
  bloodGroup: null,
  password: "",
  shareConsent: true,
};

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState<RegisterForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const cityRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Type-safe field setter: key and value types stay linked.
  function setField<K extends keyof RegisterForm>(
    key: K,
    value: RegisterForm[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function onSubmit() {
    setServerError(null);
    const found = validateRegister(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: form.fullName.trim(),
        phone: normalizePhone(form.phone),
        password: form.password,
        role: form.role === "donor" ? "DONOR" : "RECIPIENT",
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.bloodGroup
          ? { bloodGroup: toApiBloodGroup(form.bloodGroup) }
          : {}),
      });
      router.replace("/(tabs)");
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Unable to create account. Check your connection.");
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
        <ScrollView
          contentContainerClassName="px-5 pb-8 pt-4 gap-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-1.5">
            <Text className="text-4xl font-extrabold text-ink">
              Create account
            </Text>
            <Text className="text-base text-muted">
              Join as a voluntary donor, or as a recipient who needs blood.
            </Text>
          </View>

          <SegmentedControl
            options={ROLE_OPTIONS}
            value={form.role}
            onChange={(role) => setField("role", role)}
          />

          {serverError ? (
            <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
              <Text className="text-sm font-bold text-danger">
                {serverError}
              </Text>
            </View>
          ) : null}

          <TextField
            label="Full name"
            placeholder="Your full name"
            value={form.fullName}
            onChangeText={(v) => setField("fullName", v)}
            error={errors.fullName}
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />

          <TextField
            ref={phoneRef}
            label="Phone number"
            placeholder="03XXXXXXXXX"
            value={form.phone}
            onChangeText={(v) => setField("phone", v.replace(/\D/g, "").slice(0, 11))}
            error={errors.phone}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={11}
            returnKeyType="next"
            onSubmitEditing={() => cityRef.current?.focus()}
          />

          <CityPicker
            ref={cityRef}
            label="City"
            value={form.city}
            onChange={(v) => setField("city", v)}
            error={errors.city}
          />

          <BloodGroupPicker
            value={form.bloodGroup}
            onChange={(g) => setField("bloodGroup", g)}
            error={errors.bloodGroup}
          />

          <TextField
            ref={passwordRef}
            label="Password"
            placeholder="At least 8 characters"
            value={form.password}
            onChangeText={(v) => setField("password", v)}
            error={errors.password}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={onSubmit}
          />

          <Checkbox
            checked={form.shareConsent}
            onChange={(v) => setField("shareConsent", v)}
            label="My phone number is shared with a recipient only after I accept their request."
          />

          <View className="mt-4 gap-3">
            <PrimaryButton
              title="Create account"
              onPress={onSubmit}
              loading={submitting}
            />
            <View className="flex-row justify-center">
              <Text className="text-sm text-muted">Already have an account? </Text>
              <Link href="/login" className="text-sm font-bold text-primary">
                Sign in
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
