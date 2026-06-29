import { NextResponse } from "next/server";
import { quizStore } from "@/lib/quizStore";
interface Params {
  params: Promise<{ roomCode: string }>;
}
export async function GET(req: Request, { params }: Params) {
  try {
    const { roomCode } = await params;
    const { searchParams } = new URL(req.url);
    const playerId = searchParams.get("playerId") ?? "";
    const state = quizStore.getState(roomCode, playerId);
    return NextResponse.json(state);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
