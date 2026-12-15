import { Platform } from "react-native";

const TOKEN_KEY = "bloodlink_auth_token";

let memoryToken: string | null = null;

export async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}

export async function setStoredToken(token: string | null): Promise<void> {
  memoryToken = token;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      if (token === null) {
        window.localStorage.removeItem(TOKEN_KEY);
      } else {
        window.localStorage.setItem(TOKEN_KEY, token);
      }
    } catch {
      // Ignore storage quota / privacy mode errors on web.
    }
  }
}
