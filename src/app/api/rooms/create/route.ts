import { NextResponse } from "next/server";
import { quizStore } from "@/lib/quizStore";
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string };
    const created = quizStore.createRoom(body.name ?? "");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
