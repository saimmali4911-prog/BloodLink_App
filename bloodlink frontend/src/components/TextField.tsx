import { Ionicons } from "@expo/vector-icons";
import { forwardRef, useState, type ComponentRef } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export const TextField = forwardRef<ComponentRef<typeof TextInput>, Props>(
  function TextField({ label, error, secureTextEntry, ...rest }, ref) {
    const [revealed, setRevealed] = useState(false);
    const isPassword = Boolean(secureTextEntry);

    return (
      <View className="gap-1.5">
        <Text className="text-sm font-bold text-ink">{label}</Text>
        <View className="relative justify-center">
          <TextInput
            ref={ref}
            placeholderTextColor="#9A908D"
            secureTextEntry={isPassword && !revealed}
            className={`min-h-13 rounded-xl border bg-white py-3 pl-4 text-base text-ink ${
              isPassword ? "pr-12" : "pr-4"
            } ${error ? "border-danger" : "border-line"}`}
            {...rest}
          />
          {isPassword ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={revealed ? "Hide password" : "Show password"}
              onPress={() => setRevealed((prev) => !prev)}
              hitSlop={8}
              className="absolute right-3.5 h-8 w-8 items-center justify-center"
            >
              <Ionicons
                name={revealed ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#6B6260"
              />
            </Pressable>
          ) : null}
        </View>
        {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      </View>
    );
  },
);
