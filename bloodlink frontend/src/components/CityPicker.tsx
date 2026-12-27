import { Ionicons } from "@expo/vector-icons";
import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { PAKISTAN_CITIES } from "@/data/pakistanCities";

type Props = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  error?: string | undefined;
  cities?: readonly string[];
};

export const CityPicker = forwardRef<ComponentRef<typeof TextInput>, Props>(
  function CityPicker(
    {
      value,
      onChange,
      label = "City",
      placeholder = "Type or select your city",
      error,
      cities = PAKISTAN_CITIES,
    },
    ref,
  ) {
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const [open, setOpen] = useState(false);
    const [filtering, setFiltering] = useState(false);

    useImperativeHandle(ref, () => inputRef.current as ComponentRef<typeof TextInput>);

    const trimmed = value.trim();
    const lowerQuery = trimmed.toLowerCase();

    const filteredCities = useMemo(() => {
      if (!filtering || !lowerQuery) return cities;
      const prefix: string[] = [];
      const contains: string[] = [];
      for (const city of cities) {
        const lower = city.toLowerCase();
        if (lower.startsWith(lowerQuery)) {
          prefix.push(city);
        } else if (lower.includes(lowerQuery)) {
          contains.push(city);
        }
      }
      return [...prefix, ...contains];
    }, [cities, filtering, lowerQuery]);

    const hasExactMatch = useMemo(
      () => cities.some((city) => city.toLowerCase() === lowerQuery),
      [cities, lowerQuery],
    );

    const showCustomOption = trimmed.length >= 2 && !hasExactMatch;

    function handleSelect(city: string) {
      onChange(city);
      setOpen(false);
      setFiltering(false);
      inputRef.current?.blur();
    }

    function handleToggle() {
      setOpen((prev) => {
        const next = !prev;
        if (next) {
          setFiltering(false);
        }
        return next;
      });
    }

    function handleClear() {
      onChange("");
      setFiltering(false);
      setOpen(true);
      inputRef.current?.focus();
    }

    return (
      <View className="gap-1.5">
        <Text className="text-sm font-bold text-ink">{label}</Text>

        <View className="relative justify-center">
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={(text) => {
              onChange(text);
              setFiltering(true);
              setOpen(true);
            }}
            onFocus={() => {
              setFiltering(false);
              setOpen(true);
            }}
            onSubmitEditing={() => {
              setOpen(false);
              setFiltering(false);
            }}
            placeholder={placeholder}
            placeholderTextColor="#9A908D"
            autoCapitalize="words"
            returnKeyType="done"
            className={`min-h-13 rounded-xl border bg-white py-3 pl-4 pr-20 text-base text-ink ${
              error ? "border-danger" : open ? "border-primary" : "border-line"
            }`}
          />

          <View className="absolute right-2 flex-row items-center">
            {value.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear city"
                onPress={handleClear}
                hitSlop={6}
                className="h-8 w-8 items-center justify-center"
              >
                <Ionicons name="close-circle" size={18} color="#9A908D" />
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={open ? "Hide city list" : "Show city list"}
              onPress={handleToggle}
              hitSlop={6}
              className="h-8 w-8 items-center justify-center"
            >
              <Ionicons
                name={open ? "chevron-up" : "chevron-down"}
                size={20}
                color="#6B6260"
              />
            </Pressable>
          </View>
        </View>

        {open ? (
          <View className="overflow-hidden rounded-xl border border-line bg-white">
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 220 }}
            >
              {showCustomOption && filteredCities.length === 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleSelect(trimmed)}
                  className="flex-row items-center gap-2 px-4 py-3 active:bg-soft"
                >
                  <Ionicons name="add-circle-outline" size={18} color="#B3202E" />
                  <Text className="text-sm font-semibold text-primary">
                    Use &quot;{trimmed}&quot;
                  </Text>
                </Pressable>
              ) : null}

              {filteredCities.map((city, index) => {
                const selected = city.toLowerCase() === lowerQuery;
                return (
                  <Pressable
                    key={city}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handleSelect(city)}
                    className={`flex-row items-center justify-between px-4 py-3 active:bg-soft ${
                      index > 0 ? "border-t border-line/50" : ""
                    } ${selected ? "bg-soft" : "bg-white"}`}
                  >
                    <Text
                      className={`text-sm ${
                        selected ? "font-bold text-primary" : "text-ink"
                      }`}
                    >
                      {city}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={18} color="#B3202E" />
                    ) : null}
                  </Pressable>
                );
              })}

              {showCustomOption && filteredCities.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleSelect(trimmed)}
                  className="flex-row items-center gap-2 border-t border-line/50 px-4 py-3 active:bg-soft"
                >
                  <Ionicons name="add-circle-outline" size={18} color="#B3202E" />
                  <Text className="text-sm font-semibold text-primary">
                    Use &quot;{trimmed}&quot;
                  </Text>
                </Pressable>
              ) : null}

              {filteredCities.length === 0 && !showCustomOption ? (
                <View className="px-4 py-3">
                  <Text className="text-sm text-muted">
                    Type at least 2 characters to enter a custom city.
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      </View>
    );
  },
);
