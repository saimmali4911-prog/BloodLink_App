import { forwardRef, type ComponentRef } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export const TextField = forwardRef<ComponentRef<typeof TextInput>, Props>(
  function TextField({ label, error, ...rest }, ref) {
    return (
      <View className="gap-1.5">
        <Text className="text-sm font-bold text-ink">{label}</Text>
        <TextInput
          ref={ref}
          placeholderTextColor="#9A908D"
          className={`min-h-13 rounded-xl border bg-white px-4 py-3 text-base text-ink ${
            error ? "border-danger" : "border-line"
          }`}
          {...rest}
        />
        {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      </View>
    );
  },
);
