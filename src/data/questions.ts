export interface QuizQuestion {
  id: number;
  question: string;
  answers: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
}
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: "What does HTTP stand for?",
    answers: [
      "HyperText Transfer Protocol",
      "HighText Transfer Protocol",
      "Home Tool Transfer Protocol",
      "Hyperlink Text Transport Protocol",
    ],
    correctAnswer: "HyperText Transfer Protocol",
    explanation: "HTTP is the standard protocol used for transferring web resources.",
  },
  {
    id: 2,
    question: "Which array method creates a new array with elements that pass a test?",
    answers: ["map", "reduce", "filter", "forEach"],
    correctAnswer: "filter",
    explanation: "filter() returns a new array containing only items that match the condition.",
  },
  {
    id: 3,
    question: "Which company created TypeScript?",
    answers: ["Google", "Meta", "Microsoft", "Amazon"],
    correctAnswer: "Microsoft",
    explanation: "TypeScript was developed and is maintained by Microsoft.",
  },
  {
    id: 4,
    question: "What is the default port of a Next.js dev server?",
    answers: ["3000", "5173", "8080", "4200"],
    correctAnswer: "3000",
    explanation: "Next.js runs on port 3000 by default when you execute npm run dev.",
  },
  {
    id: 5,
    question: "Which keyword declares a constant in JavaScript?",
    answers: ["let", "const", "var", "static"],
    correctAnswer: "const",
    explanation: "const creates a read-only binding that cannot be reassigned.",
  },
  {
    id: 6,
    question: "Which database type is PostgreSQL?",
    answers: ["NoSQL document", "Key-value", "Relational", "Graph"],
    correctAnswer: "Relational",
    explanation: "PostgreSQL is a relational database management system (RDBMS).",
  },
  {
    id: 7,
    question: "What does CSS stand for?",
    answers: [
      "Creative Style Sheets",
      "Cascading Style Sheets",
      "Computer Style Syntax",
      "Colorful Style System",
    ],
    correctAnswer: "Cascading Style Sheets",
    explanation: "CSS is used to style and layout web pages.",
  },
  {
    id: 8,
    question: "Which of these is NOT a JavaScript primitive type?",
    answers: ["string", "number", "boolean", "object"],
    correctAnswer: "object",
    explanation: "object is a reference type; primitives include string, number, boolean, null, undefined, symbol, bigint.",
  },
  {
    id: 9,
    question: "What is used to uniquely identify React list items?",
    answers: ["id", "key", "name", "indexRef"],
    correctAnswer: "key",
    explanation: "React uses the key prop to track items between renders efficiently.",
  },
  {
    id: 10,
    question: "Which method converts JSON text into a JavaScript object?",
    answers: ["JSON.stringify", "JSON.parse", "JSON.object", "JSON.decode"],
    correctAnswer: "JSON.parse",
    explanation: "JSON.parse transforms valid JSON text into a JavaScript object.",
  },
];
