import { getCurrentAccessToken } from "./cognito";

export interface ChatRequest {
  message: string;
  useWebSearch?: boolean;
}

interface ChatResponse {
  answer: string;
}

export async function sendChatMessage({
  message,
  useWebSearch = false,
}: ChatRequest): Promise<string> {
  const accessToken = await getCurrentAccessToken();

  if (!accessToken) {
    throw new Error("Sign in to use the LEGO chat.");
  }

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ message, useWebSearch }),
  });

  const data = await response.json() as ChatResponse | { message: string };

  if (!response.ok) {
    throw new Error("message" in data ? data.message : "Chat request failed.");
  }

  return (data as ChatResponse).answer;
}
