import { Ionicons } from "@expo/vector-icons";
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
import { normalizePhone } from "@/api/mappers";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { useAuth } from "@/features/auth/AuthContext";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [identifierError, setIdentifierError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  async function onSubmit() {
    setServerError(null);
    const trimmed = identifier.trim();
    let hasError = false;

    if (trimmed.length < 3) {
      setIdentifierError("Enter your phone number or email");
      hasError = true;
    } else {
      setIdentifierError(undefined);
    }

    if (password.length === 0) {
      setPasswordError("Enter your password");
      hasError = true;
    } else {
      setPasswordError(undefined);
    }

    if (hasError) return;

    const isEmail = trimmed.includes("@");
    setSubmitting(true);
    try {
      const user = await signIn({
        ...(isEmail ? { email: trimmed.toLowerCase() } : { phone: normalizePhone(trimmed) }),
        password,
      });
      router.replace(user.role === "ADMIN" ? "/admin" : "/(tabs)");
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Unable to reach the server. Check your connection.");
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
          contentContainerClassName="flex-grow justify-center gap-5 px-5 py-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-3">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary">
              <Ionicons name="water-outline" size={28} color="#fff" />
            </View>
            <Text className="text-4xl font-extrabold text-ink">Blood Link</Text>
            <Text className="text-base leading-6 text-muted">
              Find voluntary blood donors quickly, and follow every request
              until it is fulfilled.
            </Text>
          </View>

          {serverError ? (
            <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
              <Text className="text-sm font-bold text-danger">
                {serverError}
              </Text>
            </View>
          ) : null}

          <View className="gap-4">
            <TextField
              label="Phone number or email"
              placeholder="03XX XXXXXXX or email"
              value={identifier}
              onChangeText={(v) => {
                setIdentifier(v);
                setIdentifierError(undefined);
                setServerError(null);
              }}
              error={identifierError}
              autoCapitalize="none"
              keyboardType="default"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <TextField
              ref={passwordRef}
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setPasswordError(undefined);
                setServerError(null);
              }}
              error={passwordError}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />
          </View>

          <PrimaryButton
            title="Sign in"
            onPress={onSubmit}
            loading={submitting}
          />

          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-muted">New to Blood Link?</Text>
            <Link href="/register" className="text-sm font-bold text-primary">
              Create an account
            </Link>
          </View>

          <View className="mt-2 flex-row items-start gap-2.5 rounded-2xl border border-line bg-white p-4">
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#6B6260"
            />
            <Text className="flex-1 text-xs leading-5 text-muted">
              Blood Link only connects voluntary donors with requests. It does
              not replace blood banks, laboratory testing or medical screening.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
