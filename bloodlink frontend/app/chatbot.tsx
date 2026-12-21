import { Ionicons } from "@expo/vector-icons";
import { useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import {
  SEED_MESSAGES,
  SUGGESTIONS,
  getReply,
  type ChatMessage,
} from "@/features/chat/bloodcare";

function getAiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_AI_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return Platform.OS === "android"
    ? "http://10.0.2.2:8000"
    : "http://localhost:8000";
}

export default function ChatbotScreen() {
  const [messages, setMessages] = useState<readonly ChatMessage[]>(SEED_MESSAGES);
  const [draft, setDraft] = useState("");
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nextId = useRef(SEED_MESSAGES.length + 1);

  async function send(text: string) {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;

    const userMsg: ChatMessage = {
      id: `m${nextId.current++}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setDraft("");

    try {
      const res = await fetch(`${getAiBaseUrl()}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ question: trimmed }),
      });
      if (!res.ok) throw new Error(`AI service error (${res.status})`);
      const data = (await res.json()) as Omit<ChatMessage, "id" | "role">;
      const reply: ChatMessage = {
        id: `m${nextId.current++}`,
        role: "bot",
        text: data.text,
        ...(data.chips ? { chips: data.chips } : {}),
      };
      setMessages((prev) => [...prev, reply]);
    } catch {
      const reply: ChatMessage = {
        id: `m${nextId.current++}`,
        role: "bot",
        ...getReply(trimmed),
      };
      setMessages((prev) => [...prev, reply]);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="gap-3 px-5 pt-4">
          <ScreenHeader title="BloodCare AI" subtitle="Blood-group information" />
          <View className="flex-row items-start gap-2 rounded-xl bg-soft p-3">
            <Ionicons
              name="information-circle-outline"
              size={16}
              color="#6B6260"
            />
            <Text className="flex-1 text-xs leading-4 text-muted">
              Educational only. It cannot approve a donation or transfusion. A
              blood bank confirms compatibility.
            </Text>
          </View>
        </View>

        <ScrollView
          ref={listRef}
          className="flex-1"
          contentContainerClassName="gap-3 px-5 py-4"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((m) =>
            m.role === "user" ? (
              <View
                key={m.id}
                className="max-w-[85%] self-end rounded-2xl bg-primary px-4 py-3"
              >
                <Text className="text-base font-bold text-white">{m.text}</Text>
              </View>
            ) : (
              <View
                key={m.id}
                className="w-[92%] gap-3 self-start rounded-2xl border border-line bg-white p-4"
              >
                <Text className="text-base leading-6 text-ink">{m.text}</Text>
                {m.chips ? (
                  <View className="gap-2">
                    <Text className="text-sm text-muted">{m.chips.title}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {m.chips.groups.map((g) => (
                        <View key={g} className="rounded-lg bg-soft px-3 py-1.5">
                          <Text className="text-sm font-extrabold text-primary">
                            {g}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            ),
          )}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="grow-0"
          contentContainerClassName="gap-2 px-5 pb-3"
          keyboardShouldPersistTaps="handled"
        >
          {SUGGESTIONS.map((s) => (
            <Pressable
              key={s}
              onPress={() => send(s)}
              className="rounded-full border border-line bg-white px-4 py-2.5 active:bg-soft"
            >
              <Text className="text-sm font-bold text-ink">{s}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-3 px-5 pb-4">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask about blood groups"
            placeholderTextColor="#9A908D"
            returnKeyType="send"
            onSubmitEditing={() => send(draft)}
            className="h-12 flex-1 rounded-xl border border-line bg-white px-4 text-base text-ink"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            onPress={() => send(draft)}
            className="h-12 w-12 items-center justify-center rounded-xl bg-primary active:bg-primary-dark"
          >
            <Ionicons name="paper-plane-outline" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
