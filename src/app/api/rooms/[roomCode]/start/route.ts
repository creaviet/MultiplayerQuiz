import { NextResponse } from "next/server";
import { quizStore } from "@/lib/quizStore";
interface Params {
  params: Promise<{ roomCode: string }>;
}
export async function POST(req: Request, { params }: Params) {
  try {
    const { roomCode } = await params;
    const body = (await req.json()) as { playerId?: string };
    const state = quizStore.startQuiz(roomCode, body.playerId ?? "");
    return NextResponse.json(state);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
