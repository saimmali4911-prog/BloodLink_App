import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BloodGroupPicker } from "../src/components/BloodGroupPicker";
import { Checkbox } from "../src/components/Checkbox";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { SegmentedControl } from "../src/components/SegmentedControl";
import { TextField } from "../src/components/TextField";
import type {
  RegisterErrors,
  RegisterForm,
  Role,
} from "../src/features/auth/types";
import { validateRegister } from "../src/features/auth/validation";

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
  const [form, setForm] = useState<RegisterForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const phoneRef = useRef<any>(null);
  const cityRef = useRef<any>(null);
  const passwordRef = useRef<any>(null);

  function setField<K extends keyof RegisterForm>(
    key: K,
    value: RegisterForm[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function onSubmit() {
    const found = validateRegister(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.push({
        pathname: "/home",
        params: {
          name: form.fullName,
          role: form.role,
          bloodGroup: form.bloodGroup ?? "",
          city: form.city,
        },
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>
              Join as a voluntary donor, or as a recipient who needs blood.
            </Text>
          </View>

          <SegmentedControl
            options={ROLE_OPTIONS}
            value={form.role}
            onChange={(role) => setField("role", role)}
          />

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
            placeholder="03XX XXXXXXX"
            value={form.phone}
            onChangeText={(v) => setField("phone", v)}
            error={errors.phone}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={12}
            returnKeyType="next"
            onSubmitEditing={() => cityRef.current?.focus()}
          />

          <TextField
            ref={cityRef}
            label="City"
            value={form.city}
            onChangeText={(v) => setField("city", v)}
            error={errors.city}
            autoCapitalize="words"
            returnKeyType="done"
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

          <View style={styles.footer}>
            <PrimaryButton
              title="Create account"
              onPress={onSubmit}
              loading={submitting}
            />
            <View style={styles.signInRow}>
              <Text style={styles.signInText}>Already have an account? </Text>
              <Link href="/login" style={styles.signInLink}>
                Sign in
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9F4F2",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    paddingTop: 16,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#1F1A19",
  },
  subtitle: {
    fontSize: 16,
    color: "#6B6260",
  },
  footer: {
    marginTop: 16,
    gap: 12,
  },
  signInRow: {
    flexDirection: "row",
    justifyContent: "center",
  },
  signInText: {
    fontSize: 14,
    color: "#6B6260",
  },
  signInLink: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#B3202E",
  },
});
