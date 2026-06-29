"use client";
import { useCallback, useEffect, useRef, useState } from "react";
type RoomStatus = "lobby" | "question" | "feedback" | "finished";
interface PublicPlayer {
  id: string;
  name: string;
  score: number;
  hasAnsweredCurrent: boolean;
  selectedAnswerCurrent: string | null;
}
interface PublicQuestion {
  id: number;
  question: string;
  answers: string[];
  correctAnswer?: string;
  explanation?: string;
}
interface PublicRoomState {
  roomCode: string;
  status: RoomStatus;
  isHost: boolean;
  roundSeconds: number;
  deadlineMs: number | null;
  remainingSeconds: number | null;
  currentQuestionNumber: number;
  totalQuestions: number;
  question: PublicQuestion | null;
  players: PublicPlayer[];
  summary: {
    leaderboard: Array<{
      id: string;
      name: string;
      score: number;
      correctAnswers: number;
      totalAnswered: number;
    }>;
  } | null;
}
interface JoinResponse {
  roomCode: string;
  playerId: string;
}
export default function HomePage() {
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [state, setState] = useState<PublicRoomState | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const previousQuestionKeyRef = useRef<string>("idle");
  const callApi = useCallback(async <T,>(url: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error ?? "Request failed");
    }
    return data as T;
  }, []);
  const fetchState = useCallback(async () => {
    if (!roomCode || !playerId) {
      return;
    }
    const roomState = await callApi<PublicRoomState>(
      `/api/rooms/${roomCode}/state?playerId=${encodeURIComponent(playerId)}`
    );
    const questionId = roomState.question?.id ?? "none";
    const currentQuestionKey = `${roomState.status}:${String(questionId)}`;
    if (currentQuestionKey !== previousQuestionKeyRef.current) {
      setSelectedAnswer(null);
      previousQuestionKeyRef.current = currentQuestionKey;
    }
    setState(roomState);
  }, [callApi, playerId, roomCode]);
  useEffect(() => {
    if (!roomCode || !playerId) {
      return;
    }
    const tick = async () => {
      try {
        await fetchState();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not refresh room state";
        setError(message);
      }
    };
    tick();
    const intervalId = setInterval(tick, 1000);
    return () => clearInterval(intervalId);
  }, [fetchState, playerId, roomCode]);
  const createRoom = async () => {
    setError(null);
    setActionLoading(true);
    try {
      const data = await callApi<JoinResponse>("/api/rooms/create", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      setRoomCode(data.roomCode);
      setPlayerId(data.playerId);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create room";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };
  const joinRoom = async () => {
    setError(null);
    setActionLoading(true);
    try {
      const normalizedCode = joinCode.trim().toUpperCase();
      const data = await callApi<JoinResponse>(`/api/rooms/${normalizedCode}/join`, {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      setRoomCode(data.roomCode);
      setPlayerId(data.playerId);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not join room";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };
  const startQuiz = async () => {
    if (!roomCode || !playerId) {
      return;
    }
    setActionLoading(true);
    setError(null);
    try {
      await callApi(`/api/rooms/${roomCode}/start`, {
        method: "POST",
        body: JSON.stringify({ playerId }),
      });
      await fetchState();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not start quiz";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };
  const submitAnswer = async () => {
    if (!roomCode || !playerId || !selectedAnswer) {
      return;
    }
    setActionLoading(true);
    setError(null);
    try {
      await callApi(`/api/rooms/${roomCode}/answer`, {
        method: "POST",
        body: JSON.stringify({ playerId, answer: selectedAnswer }),
      });
      await fetchState();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not submit answer";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };
  const nextStep = async () => {
    if (!roomCode || !playerId) {
      return;
    }
    setActionLoading(true);
    setError(null);
    try {
      await callApi(`/api/rooms/${roomCode}/next`, {
        method: "POST",
        body: JSON.stringify({ playerId }),
      });
      await fetchState();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not continue quiz";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };
  const leaveRoom = () => {
    setRoomCode(null);
    setPlayerId(null);
    setState(null);
    setJoinCode("");
    setSelectedAnswer(null);
    setError(null);
    setActionLoading(false);
    previousQuestionKeyRef.current = "idle";
  };
  if (!roomCode || !playerId || !state) {
    const canProceed = name.trim().length > 0;
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-center gap-6 px-4 py-10">
        <h1 className="text-3xl font-bold">Multiplayer Quiz</h1>
        <p className="text-sm text-slate-600">
          Create a room on one device, share the room code, then everyone joins from their smartphone.
        </p>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">Your name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded border border-slate-300 px-3 py-2"
            placeholder="Alex"
            maxLength={24}
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={createRoom}
            disabled={!canProceed || actionLoading}
            className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            Create room
          </button>
          <input
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
            className="rounded border border-slate-300 px-3 py-2 uppercase"
            placeholder="Room code"
            maxLength={6}
          />
          <button
            onClick={joinRoom}
            disabled={!canProceed || joinCode.trim().length < 4 || actionLoading}
            className="rounded bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            Join room
          </button>
        </div>
        {error && <p className="rounded bg-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>}
      </main>
    );
  }
  const me = state.players.find((player) => player.id === playerId);
  const hasAnswered = Boolean(me?.hasAnsweredCurrent);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 bg-white p-4">
        <div>
          <h1 className="text-xl font-bold">Room {state.roomCode}</h1>
          <p className="text-sm text-slate-600">
            Player: <span className="font-semibold">{me?.name ?? "Unknown"}</span>
            {state.isHost ? " (Host)" : ""}
          </p>
        </div>
        <button onClick={leaveRoom} className="rounded bg-slate-100 px-3 py-2 text-sm font-medium">
          Leave room
        </button>
      </header>
      {error && <p className="rounded bg-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {state.status === "lobby" && (
        <section className="rounded border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Lobby</h2>
          <p className="mt-1 text-sm text-slate-600">Waiting for players. Share this room code: {state.roomCode}</p>
          <ul className="mt-4 space-y-1 text-sm">
            {state.players.map((player) => (
              <li key={player.id}>
                {player.name} {player.id === playerId ? "(you)" : ""}
              </li>
            ))}
          </ul>
          {state.isHost ? (
            <button
              onClick={startQuiz}
              disabled={state.players.length < 1 || actionLoading}
              className="mt-4 rounded bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              Start quiz
            </button>
          ) : (
            <p className="mt-4 text-sm text-slate-600">Waiting for host to start...</p>
          )}
        </section>
      )}
      {state.status === "question" && state.question && (
        <section className="rounded border border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Question {state.currentQuestionNumber} / {state.totalQuestions}
            </h2>
            <span className="rounded bg-slate-100 px-2 py-1 text-sm">
              {state.remainingSeconds ?? state.roundSeconds}s left
            </span>
          </div>
          <p className="mb-4 text-base font-medium">{state.question.question}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {state.question.answers.map((answer) => {
              const isSelected = selectedAnswer === answer;
              return (
                <button
                  key={answer}
                  onClick={() => setSelectedAnswer(answer)}
                  disabled={hasAnswered}
                  className={`rounded border px-3 py-2 text-left ${
                    isSelected ? "border-indigo-500 bg-indigo-50" : "border-slate-300"
                  } ${hasAnswered ? "opacity-60" : ""}`}
                >
                  {answer}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={submitAnswer}
              disabled={!selectedAnswer || hasAnswered || actionLoading}
              className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {hasAnswered ? "Answer submitted" : "Submit answer"}
            </button>
            {state.isHost && (
              <button
                onClick={nextStep}
                disabled={actionLoading}
                className="rounded bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                Close question
              </button>
            )}
          </div>
        </section>
      )}
      {state.status === "feedback" && state.question && (
        <section className="rounded border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold">
            Round result {state.currentQuestionNumber} / {state.totalQuestions}
          </h2>
          <p className="mt-2 font-medium">{state.question.question}</p>
          <p className="mt-3 text-emerald-700">
            Correct answer: <span className="font-semibold">{state.question.correctAnswer}</span>
          </p>
          <p className="mt-1 text-sm text-slate-600">{state.question.explanation}</p>
          <div className="mt-4">
            <h3 className="text-sm font-semibold">Player answers</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {state.players.map((player) => (
                <li key={player.id}>
                  {player.name}: {player.selectedAnswerCurrent ?? "(no answer)"}
                </li>
              ))}
            </ul>
          </div>
          {state.isHost ? (
            <button
              onClick={nextStep}
              disabled={actionLoading}
              className="mt-4 rounded bg-indigo-600 px-4 py-2 font-semibold text-white"
            >
              {state.currentQuestionNumber >= state.totalQuestions ? "Show summary" : "Next question"}
            </button>
          ) : (
            <p className="mt-4 text-sm text-slate-600">Waiting for host to continue...</p>
          )}
        </section>
      )}
      {state.status === "finished" && state.summary && (
        <section className="rounded border border-slate-200 bg-white p-4">
          <h2 className="text-xl font-bold">Final summary</h2>
          <p className="mt-1 text-sm text-slate-600">Performance of everyone who joined</p>
          <ol className="mt-4 space-y-2">
            {state.summary.leaderboard.map((player, index) => (
              <li key={player.id} className="rounded border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    #{index + 1} {player.name}
                  </span>
                  <span className="font-semibold">{player.score} pts</span>
                </div>
                <p className="text-sm text-slate-600">
                  Correct: {player.correctAnswers} / {state.totalQuestions} | Answered: {player.totalAnswered}
                </p>
              </li>
            ))}
          </ol>
          <button onClick={leaveRoom} className="mt-4 rounded bg-slate-900 px-4 py-2 font-semibold text-white">
            Back to start
          </button>
        </section>
      )}
    </main>
  );
}
