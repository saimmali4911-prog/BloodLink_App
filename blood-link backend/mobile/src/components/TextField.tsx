import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string | undefined;
};

export const TextField = forwardRef<any, Props>(function TextField(
  { label, error, ...inputProps },
  ref,
) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor="#9A908D"
        style={[
          styles.input,
          error ? styles.inputError : styles.inputNormal,
        ]}
        {...inputProps}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1F1A19",
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#1F1A19",
  },
  inputNormal: {
    borderColor: "#D9CFCC",
  },
  inputError: {
    borderColor: "#C62828",
  },
  errorText: {
    fontSize: 12,
    color: "#C62828",
  },
});
