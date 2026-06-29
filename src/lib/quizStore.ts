import { QUIZ_QUESTIONS, type QuizQuestion } from "@/data/questions";
export type RoomStatus = "lobby" | "question" | "feedback" | "finished";
export interface Player {
  id: string;
  name: string;
  score: number;
  answersByQuestionId: Record<number, string | null>;
}
export interface Room {
  code: string;
  hostId: string;
  status: RoomStatus;
  players: Player[];
  questionOrder: QuizQuestion[];
  currentQuestionIndex: number;
  questionDeadline: number | null;
  maxQuestions: number;
  roundSeconds: number;
  createdAt: number;
}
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
export interface PublicRoomState {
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
  summary:
    | {
        leaderboard: Array<{
          id: string;
          name: string;
          score: number;
          correctAnswers: number;
          totalAnswered: number;
        }>;
      }
    | null;
}
const ROOM_CODE_LENGTH = 6;
const ROUND_SECONDS_DEFAULT = 15;
const TOTAL_QUESTIONS_DEFAULT = 5;
const MAX_ROOMS = 200;
const rooms = new Map<string, Room>();
function randomId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
function generateRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function createQuestionOrder(maxQuestions: number) {
  return shuffle(QUIZ_QUESTIONS).slice(0, Math.min(maxQuestions, QUIZ_QUESTIONS.length));
}
function normalizeName(name: string) {
  return name.trim().slice(0, 24);
}
function getCurrentQuestion(room: Room) {
  return room.questionOrder[room.currentQuestionIndex] ?? null;
}
function hasDeadlinePassed(room: Room, now = Date.now()) {
  return room.status === "question" && room.questionDeadline !== null && now >= room.questionDeadline;
}
function ensureQuestionClosed(room: Room) {
  if (hasDeadlinePassed(room)) {
    room.status = "feedback";
    room.questionDeadline = null;
  }
}
function cleanupRooms() {
  if (rooms.size <= MAX_ROOMS) {
    return;
  }
  const entries = [...rooms.values()].sort((a, b) => a.createdAt - b.createdAt);
  const roomsToDelete = entries.slice(0, rooms.size - MAX_ROOMS);
  for (const room of roomsToDelete) {
    rooms.delete(room.code);
  }
}
function buildSummary(room: Room) {
  const leaderboard = room.players
    .map((player) => {
      const correctAnswers = Object.entries(player.answersByQuestionId).filter(([questionId, answer]) => {
        const id = Number(questionId);
        const question = room.questionOrder.find((item) => item.id === id);
        return question ? answer === question.correctAnswer : false;
      }).length;
      return {
        id: player.id,
        name: player.name,
        score: player.score,
        correctAnswers,
        totalAnswered: Object.keys(player.answersByQuestionId).length,
      };
    })
    .sort((a, b) => b.score - a.score || b.correctAnswers - a.correctAnswers || a.name.localeCompare(b.name));
  return { leaderboard };
}
function toPublicRoomState(room: Room, viewerId: string): PublicRoomState {
  ensureQuestionClosed(room);
  const currentQuestion = getCurrentQuestion(room);
  const isHost = room.hostId === viewerId;
  const players: PublicPlayer[] = room.players.map((player) => {
    const currentQuestionId = currentQuestion?.id;
    const selectedAnswerCurrent =
      currentQuestionId !== undefined ? (player.answersByQuestionId[currentQuestionId] ?? null) : null;
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      hasAnsweredCurrent: selectedAnswerCurrent !== null,
      selectedAnswerCurrent: room.status === "feedback" || room.status === "finished" ? selectedAnswerCurrent : null,
    };
  });
  let question: PublicQuestion | null = null;
  if (currentQuestion) {
    question = {
      id: currentQuestion.id,
      question: currentQuestion.question,
      answers: currentQuestion.answers,
    };
    if (room.status === "feedback" || room.status === "finished") {
      question.correctAnswer = currentQuestion.correctAnswer;
      question.explanation = currentQuestion.explanation;
    }
  }
  const remainingSeconds =
    room.questionDeadline === null ? null : Math.max(0, Math.ceil((room.questionDeadline - Date.now()) / 1000));
  return {
    roomCode: room.code,
    status: room.status,
    isHost,
    roundSeconds: room.roundSeconds,
    deadlineMs: room.questionDeadline,
    remainingSeconds,
    currentQuestionNumber: Math.min(room.currentQuestionIndex + 1, room.maxQuestions),
    totalQuestions: room.maxQuestions,
    question,
    players,
    summary: room.status === "finished" ? buildSummary(room) : null,
  };
}
function mustGetRoom(code: string) {
  const room = rooms.get(code.toUpperCase());
  if (!room) {
    throw new Error("Room not found");
  }
  return room;
}
function mustGetPlayer(room: Room, playerId: string) {
  const player = room.players.find((item) => item.id === playerId);
  if (!player) {
    throw new Error("Player not found in room");
  }
  return player;
}
export const quizStore = {
  createRoom(hostName: string) {
    const normalizedHost = normalizeName(hostName);
    if (!normalizedHost) {
      throw new Error("Host name is required");
    }
    cleanupRooms();
    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }
    const hostId = randomId("host");
    const room: Room = {
      code,
      hostId,
      status: "lobby",
      players: [
        {
          id: hostId,
          name: normalizedHost,
          score: 0,
          answersByQuestionId: {},
        },
      ],
      questionOrder: createQuestionOrder(TOTAL_QUESTIONS_DEFAULT),
      currentQuestionIndex: 0,
      questionDeadline: null,
      maxQuestions: TOTAL_QUESTIONS_DEFAULT,
      roundSeconds: ROUND_SECONDS_DEFAULT,
      createdAt: Date.now(),
    };
    rooms.set(room.code, room);
    return { roomCode: room.code, playerId: hostId };
  },
  joinRoom(roomCode: string, playerName: string) {
    const room = mustGetRoom(roomCode);
    if (room.status !== "lobby") {
      throw new Error("Quiz already started");
    }
    const normalizedName = normalizeName(playerName);
    if (!normalizedName) {
      throw new Error("Player name is required");
    }
    if (room.players.some((player) => player.name.toLowerCase() === normalizedName.toLowerCase())) {
      throw new Error("Name already taken in this room");
    }
    const playerId = randomId("player");
    room.players.push({ id: playerId, name: normalizedName, score: 0, answersByQuestionId: {} });
    return { roomCode: room.code, playerId };
  },
  getState(roomCode: string, playerId: string) {
    const room = mustGetRoom(roomCode);
    mustGetPlayer(room, playerId);
    return toPublicRoomState(room, playerId);
  },
  startQuiz(roomCode: string, hostId: string) {
    const room = mustGetRoom(roomCode);
    if (room.hostId !== hostId) {
      throw new Error("Only host can start the quiz");
    }
    if (room.status !== "lobby") {
      throw new Error("Quiz already started");
    }
    room.status = "question";
    room.currentQuestionIndex = 0;
    room.questionDeadline = Date.now() + room.roundSeconds * 1000;
    for (const player of room.players) {
      player.score = 0;
      player.answersByQuestionId = {};
    }
    return toPublicRoomState(room, hostId);
  },
  submitAnswer(roomCode: string, playerId: string, answer: string) {
    const room = mustGetRoom(roomCode);
    ensureQuestionClosed(room);
    if (room.status !== "question") {
      throw new Error("Question is not active");
    }
    const player = mustGetPlayer(room, playerId);
    const question = getCurrentQuestion(room);
    if (!question) {
      throw new Error("No active question");
    }
    if (!question.answers.includes(answer)) {
      throw new Error("Invalid answer");
    }
    if (player.answersByQuestionId[question.id] !== undefined) {
      throw new Error("Answer already submitted");
    }
    player.answersByQuestionId[question.id] = answer;
    if (answer === question.correctAnswer) {
      player.score += 1;
    }
    return toPublicRoomState(room, playerId);
  },
  nextStep(roomCode: string, hostId: string) {
    const room = mustGetRoom(roomCode);
    if (room.hostId !== hostId) {
      throw new Error("Only host can continue");
    }
    ensureQuestionClosed(room);
    if (room.status === "question") {
      room.status = "feedback";
      room.questionDeadline = null;
      return toPublicRoomState(room, hostId);
    }
    if (room.status === "feedback") {
      const nextIndex = room.currentQuestionIndex + 1;
      if (nextIndex >= room.maxQuestions) {
        room.status = "finished";
        room.questionDeadline = null;
      } else {
        room.currentQuestionIndex = nextIndex;
        room.status = "question";
        room.questionDeadline = Date.now() + room.roundSeconds * 1000;
      }
      return toPublicRoomState(room, hostId);
    }
    if (room.status === "finished") {
      return toPublicRoomState(room, hostId);
    }
    throw new Error("Invalid room state");
  },
};
