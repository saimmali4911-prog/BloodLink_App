import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
};

export function ScreenHeader({ title, subtitle, right }: Props) {
  const router = useRouter();
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white"
      >
        <Ionicons name="chevron-back" size={20} color="#1F1A19" />
      </Pressable>
      <View className="flex-1">
        <Text className="text-xl font-extrabold text-ink">{title}</Text>
        {subtitle ? (
          <Text className="text-xs text-muted">{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
