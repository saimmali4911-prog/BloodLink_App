import { Pressable, Text, View } from "react-native";

import { BLOOD_GROUPS, type BloodGroup } from "@/features/auth/types";

type Props = {
  value: BloodGroup | null;
  onChange: (value: BloodGroup) => void;
  label?: string;
  error?: string | undefined;
};

export function BloodGroupPicker({
  value,
  onChange,
  label = "Blood group",
  error,
}: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-bold text-ink">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {BLOOD_GROUPS.map((group) => {
          const selected = group === value;
          return (
            <Pressable
              key={group}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(group)}
              // 4 per row: (100% - 3 gaps of 8px) / 4
              style={{ width: "23.5%" }}
              className={`items-center rounded-xl border py-3 ${
                selected ? "border-primary bg-primary" : "border-line bg-white"
              }`}
            >
              <Text
                className={`text-sm font-bold ${
                  selected ? "text-white" : "text-ink"
                }`}
              >
                {group}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  );
}
