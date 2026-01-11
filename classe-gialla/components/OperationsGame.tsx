
import React, { useState, useEffect, useCallback } from 'react';
import { GameState, Question } from '../types';
import { speakText } from '../services/geminiService';
import FeedbackPopup from './FeedbackPopup';
import { shuffleArray } from '../utils/gameUtils';

interface OperationsGameProps {
  onBack: () => void;
}

type Difficulty = 'senza' | 'con';

const OperationsGame: React.FC<OperationsGameProps> = ({ onBack }) => {
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [gameState, setGameState] = useState<GameState>({
    currentQuestionIndex: 0,
    score: 0,
    firstTryCorrect: 0,
    completed: false,
    failedIndices: [],
  });
  
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const generateOperations = (mode: Difficulty) => {
    const ops: Question[] = [];
    const usedOps = new Set<string>();

    while (ops.length < 20) {
      const isAddition = Math.random() > 0.5;
      let a = Math.floor(Math.random() * 100);
      let b = Math.floor(Math.random() * 100);
      let result = 0;
      let opString = "";
      let isValid = false;

      if (isAddition) {
        result = a + b;
        if (result <= 100) {
          const unitsA = a % 10;
          const unitsB = b % 10;
          const hasCarry = (unitsA + unitsB) >= 10;
          
          if (mode === 'con' || (mode === 'senza' && !hasCarry)) {
            opString = `${a} + ${b} =`;
            isValid = true;
          }
        }
      } else {
        if (a < b) [a, b] = [b, a];
        result = a - b;
        const unitsA = a % 10;
        const unitsB = b % 10;
        const hasBorrow = unitsA < unitsB;

        if (mode === 'con' || (mode === 'senza' && !hasBorrow)) {
          opString = `${a} - ${b} =`;
          isValid = true;
        }
      }

      if (isValid && !usedOps.has(opString)) {
        usedOps.add(opString);
        
        const optionsSet = new Set<number>([result]);
        while (optionsSet.size < 4) {
          const offset = Math.floor(Math.random() * 11) - 5;
          const distractor = Math.max(0, Math.min(100, result + offset));
          if (distractor !== result) optionsSet.add(distractor);
        }

        const optionsArray = shuffleArray(Array.from(optionsSet));
        
        ops.push({
          id: ops.length + 1,
          word: opString,
          options: optionsArray.map(n => n.toString()),
          correctIndex: optionsArray.indexOf(result)
        });
      }
    }
    setQuestions(ops);
  };

  const handleDifficultySelect = (mode: Difficulty) => {
    setDifficulty(mode);
    generateOperations(mode);
  };

  const currentQuestion = questions[gameState.currentQuestionIndex];

  const handleManualSpeak = () => {
    if (currentQuestion) {
      const text = currentQuestion.word
        .replace('+', 'più')
        .replace('-', 'meno')
        .replace('=', '');
      speakText(`Quanto fa ${text}?`);
    }
  };

  const handleSelection = useCallback((index: number) => {
    if (isProcessing || gameState.completed || !currentQuestion) return;
    if (gameState.failedIndices.includes(index)) return;

    if (index === currentQuestion.correctIndex) {
      const wasFirstTry = gameState.failedIndices.length === 0;
      setFeedback('correct');
      setIsProcessing(true);
      
      setTimeout(() => {
        setFeedback(null);
        setIsProcessing(false);
        
        const nextIndex = gameState.currentQuestionIndex + 1;
        const isGameFinished = nextIndex >= questions.length;

        setGameState(prev => ({
          ...prev,
          currentQuestionIndex: isGameFinished ? prev.currentQuestionIndex : nextIndex,
          failedIndices: [],
          score: prev.score + 1,
          firstTryCorrect: wasFirstTry ? prev.firstTryCorrect + 1 : prev.firstTryCorrect,
          completed: isGameFinished
        }));
      }, 3000);
    } else {
      setFeedback('wrong');
      setIsProcessing(true);
      setGameState(prev => ({
        ...prev,
        failedIndices: [...prev.failedIndices, index]
      }));
      setTimeout(() => {
        setFeedback(null);
        setIsProcessing(false);
      }, 3000);
    }
  }, [currentQuestion, gameState, isProcessing, questions.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (difficulty === null) return;
      const num = parseInt(e.key);
      if (num >= 1 && num <= 4) {
        handleSelection(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelection, difficulty]);

  // Funzione per scomporre l'operazione per la visualizzazione in colonna
  const renderColumnMath = () => {
    if (!currentQuestion) return null;
    const parts = currentQuestion.word.split(' ');
    const num1 = parts[0];
    const operator = parts[1];
    const num2 = parts[2];

    const getDigits = (n: string) => {
      const val = parseInt(n);
      return {
        da: val >= 10 ? Math.floor(val / 10) : '',
        u: val % 10
      };
    };

    const d1 = getDigits(num1);
    const d2 = getDigits(num2);

    return (
      <div className="inline-block bg-white p-6 rounded-2xl border-2 border-gray-100 shadow-inner font-mono text-5xl">
        <div className="grid grid-cols-3 gap-x-4 items-center text-center">
          {/* Header Labels */}
          <div className="text-sm font-bold text-red-500">da</div>
          <div className="text-sm font-bold text-blue-500">u</div>
          <div className="w-12"></div>

          {/* First Number Row with Operator on the right */}
          <div className="w-12 text-red-600">{d1.da}</div>
          <div className="w-12 text-blue-600">{d1.u}</div>
          <div className="w-12 text-gray-400 font-sans">{operator}</div>

          {/* Second Number Row with Equals Sign on the right */}
          <div className="w-12 text-red-600">{d2.da}</div>
          <div className="w-12 text-blue-600">{d2.u}</div>
          <div className="w-12 text-gray-400 font-sans">=</div>

          {/* Separator line */}
          <div className="col-span-3 border-t-4 border-gray-800 my-2"></div>

          {/* Result Row placeholders */}
          <div className="w-12 bg-gray-50 rounded-lg text-gray-200">?</div>
          <div className="w-12 bg-gray-50 rounded-lg text-gray-200">?</div>
          <div className="w-12"></div>
        </div>
      </div>
    );
  };

  if (difficulty === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-green-300 max-w-4xl mx-auto">
        <h2 className="text-5xl text-green-600 mb-6">Scegli la modalità</h2>
        <p className="text-2xl text-gray-500 mb-12">Che tipo di operazioni vuoi fare oggi?</p>
        <div className="flex flex-col sm:flex-row gap-8 w-full px-4">
          <button
            onClick={() => handleDifficultySelect('senza')}
            className="flex-1 bg-green-400 hover:bg-green-500 text-white p-10 rounded-3xl shadow-xl transform transition-all hover:scale-105 active:scale-95 border-b-8 border-green-700"
          >
            <div className="text-5xl mb-4 text-green-100">😊</div>
            <div className="text-3xl font-bold uppercase">Senza Riporto</div>
            <p className="mt-2 text-green-100 opacity-80">Più semplici!</p>
          </button>
          <button
            onClick={() => handleDifficultySelect('con')}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white p-10 rounded-3xl shadow-xl transform transition-all hover:scale-105 active:scale-95 border-b-8 border-green-800"
          >
            <div className="text-5xl mb-4 text-green-200">💪</div>
            <div className="text-3xl font-bold uppercase">Con Riporto</div>
            <p className="mt-2 text-green-200 opacity-80">Per i veri esperti!</p>
          </button>
        </div>
        <button 
          onClick={onBack}
          className="mt-12 text-green-600 font-bold hover:underline text-xl"
        >
          ← Torna al Menu
        </button>
      </div>
    );
  }

  if (gameState.completed) {
    const totalQuestions = questions.length;
    const percentage = Math.round((gameState.firstTryCorrect / totalQuestions) * 100);

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-green-300 max-w-2xl mx-auto">
        <div className="text-8xl mb-6 animate-bounce">➕➖</div>
        <h2 className="text-5xl text-green-600 mb-2">GENIO DEL CALCOLO!</h2>
        <h3 className="text-2xl text-gray-500 mb-8 font-medium">Hai terminato le 20 operazioni!</h3>
        
        <div className="bg-green-50 rounded-3xl p-8 mb-10 w-full border-2 border-green-100 shadow-inner">
          <p className="text-3xl text-gray-700 mb-4">Indovinate al primo colpo:</p>
          <div className="text-7xl font-bold text-green-500 mb-2">
            {gameState.firstTryCorrect} / {totalQuestions}
          </div>
          <div className="w-full bg-gray-200 h-6 rounded-full overflow-hidden mt-6 border-2 border-white shadow-sm">
            <div 
              className="h-full bg-green-400 transition-all duration-1000 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className="mt-4 text-gray-500 font-bold italic">
            {percentage === 100 ? "Incredibile! Sei un calcolatore umano!" : percentage > 70 ? "Ottimo lavoro! La matematica non ha segreti per te!" : "Bravissimo! Continua così per diventare ancora più veloce!"}
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-green-400 hover:bg-green-500 text-white font-bold py-5 px-12 rounded-[2rem] text-3xl transition-all hover:scale-110 active:scale-95 shadow-xl border-b-8 border-green-600"
        >
          Torna al Menu
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-4xl mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={() => setDifficulty(null)}
          className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-full font-bold transition-colors shadow-sm"
        >
          ← Cambia Modalità
        </button>
        <div className="flex gap-4">
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Operazione {gameState.currentQuestionIndex + 1} di 20
          </div>
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Al primo colpo: {gameState.firstTryCorrect}
          </div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] shadow-xl border-8 border-green-200 text-center relative overflow-hidden">
        <div className="absolute top-4 left-4">
          <button 
            onClick={handleManualSpeak}
            className="p-4 bg-green-100 hover:bg-green-200 rounded-full transition-colors group shadow-md"
            title="Ascolta l'operazione"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-green-600 group-active:scale-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-around gap-8 mb-12">
          {/* Visualizzazione Orizzontale */}
          <div className="flex flex-col items-center">
            <h3 className="text-xl text-gray-400 mb-2 font-medium italic">Orizzontale:</h3>
            <div className="text-6xl font-bold text-green-600 drop-shadow-sm tracking-tighter">
              {currentQuestion?.word}
            </div>
          </div>

          <div className="hidden md:block w-px h-40 bg-gray-100"></div>

          {/* Visualizzazione in Colonna */}
          <div className="flex flex-col items-center">
            <h3 className="text-xl text-gray-400 mb-2 font-medium italic">In colonna:</h3>
            {renderColumnMath()}
          </div>
        </div>

        <h3 className="text-2xl text-gray-400 mb-6 font-medium italic">Scegli il risultato corretto:</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentQuestion?.options.map((option, index) => {
            const isFailed = gameState.failedIndices.includes(index);
            return (
              <button
                key={index}
                disabled={isFailed || isProcessing}
                onClick={() => handleSelection(index)}
                className={`
                  relative py-8 px-6 text-5xl font-bold rounded-[2rem] border-4 transition-all
                  ${isFailed 
                    ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-20 cursor-not-allowed scale-95 blur-[1px]' 
                    : 'bg-white border-green-400 text-green-700 hover:bg-green-50 hover:scale-[1.03] shadow-lg active:scale-95'}
                `}
              >
                <span className={`absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-xl flex items-center justify-center font-bold transition-colors shadow-sm
                  ${isFailed ? 'bg-gray-200 text-gray-400' : 'bg-green-400 text-white'}
                `}>
                  {index + 1}
                </span>
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <FeedbackPopup type={feedback === 'correct' ? 'correct' : 'wrong'} visible={feedback !== null} />
    </div>
  );
};

export default OperationsGame;
