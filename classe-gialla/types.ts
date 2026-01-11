
export enum GameType {
  DOPPIE = 'Parole con doppie',
  MAGGIORE_MINORE = 'Maggiore e minore',
  UNITA_DECINE = 'Unità e decine',
  OPERAZIONI = 'Operazioni',
  TABELLINE = 'Tabelline'
}

export interface Question {
  id: number;
  word: string;
  hint?: string;
  options: string[];
  correctIndex: number;
}

export interface MathQuestion {
  id: number;
  statement: string;
  isTrue: boolean;
}

export interface GameState {
  currentQuestionIndex: number;
  score: number;
  firstTryCorrect: number;
  completed: boolean;
  failedIndices: number[];
}
