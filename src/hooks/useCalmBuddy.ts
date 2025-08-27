// src/hooks/useCalmBuddy.ts
import { useState } from "react";


type ChatPayload = {
userId: string;
message: string;
mode?: "friend" | "mom" | "monk" | "gf/bf";
optimized?: boolean;
context?: string;
};


export function useCalmBuddy(userId: string) {
const [loading, setLoading] = useState(false);
const [last, setLast] = useState<{ text: string; optimized: any } | null>(null);


async function send(p: Omit<ChatPayload, "userId"> & { userId?: string }) {
setLoading(true);
try {
const res = await fetch("/api/chat", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ ...p, userId: p.userId ?? userId }),
});
const json = await res.json();
setLast({ text: json.text, optimized: json.optimized });
return json;
} finally {
setLoading(false);
}
}


async function saveQuiz(quiz: any) {
const res = await fetch("/api/quiz", {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ userId, quiz }),
});
return res.json();
}


return { loading, last, send, saveQuiz };
}