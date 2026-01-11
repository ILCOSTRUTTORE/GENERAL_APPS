
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameState, Question } from '../types';
import { speakText } from '../services/geminiService';
import FeedbackPopup from './FeedbackPopup';
import { shuffleArray } from '../utils/gameUtils';

interface TimesTablesGameProps {
  onBack: () => void;
}

const TimesTablesGame: React.FC<TimesTablesGameProps> = ({ onBack }) => {
  const [maxTable, setMaxTable] = useState<number | null>(null);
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

  // Generatore di domande dinamico basato sulla tabellina massima scelta
  // Assicura che ogni operazione sia unica all'interno della sessione
  const generateQuestions = (max: number) => {
    // Crea un pool di tutte le possibili operazioni (es: se max è 5, avremo 50 operazioni)
    const pool: {a: number, b: number}[] = [];
    for (let i = 1; i <= max; i++) {
      for (let j = 1; j <= 10; j++) {
        pool.push({ a: i, b: j });
      }
    }

    // Mescola il pool e prendi le prime 20 (garantendo unicità)
    const selectedOps = shuffleArray(pool).slice(0, 20);
    
    const newQuestions: Question[] = selectedOps.map((op, i) => {
      const result = op.a * op.b;
      
      // Genera distrattori plausibili e unici
      const optionsSet = new Set<number>([result]);
      while (optionsSet.size < 4) {
        const offset = Math.floor(Math.random() * 10) - 5;
        const distractor = Math.max(1, result + offset);
        if (distractor !== result) optionsSet.add(distractor);
      }
      
      const optionsArray = Array.from(optionsSet).sort(() => Math.random() - 0.5);
      const correctIndex = optionsArray.indexOf(result);
      
      return {
        id: i + 1,
        word: `${op.a} x ${op.b} =`,
        options: optionsArray.map(n => n.toString()),
        correctIndex: correctIndex
      };
    });
    
    setQuestions(newQuestions);
  };

  const handleLevelSelect = (level: number) => {
    setMaxTable(level);
    generateQuestions(level);
  };

  const currentQuestion = questions[gameState.currentQuestionIndex];

  const handleManualSpeak = () => {
    if (currentQuestion) {
      speakText(`Quanto fa ${currentQuestion.word.replace('x', 'per').replace('=', '')}?`);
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
      if (maxTable === null) return;
      const num = parseInt(e.key);
      if (num >= 1 && num <= 4) {
        handleSelection(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelection, maxTable]);

  if (maxTable === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-red-300 max-w-4xl mx-auto">
        <h2 className="text-5xl text-red-600 mb-4">Scegli la difficoltà</h2>
        <p className="text-2xl text-gray-500 mb-10">Fino a quale tabellina vuoi arrivare?</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 w-full">
          {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
            <button
              key={num}
              onClick={() => handleLevelSelect(num)}
              className="bg-red-400 hover:bg-red-500 text-white text-4xl font-bold py-6 rounded-2xl shadow-lg transform transition-all hover:scale-110 active:scale-95 border-b-4 border-red-700"
            >
              {num}
            </button>
          ))}
        </div>
        <button 
          onClick={onBack}
          className="mt-12 text-red-400 font-bold hover:underline text-xl"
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
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-red-300 max-w-2xl mx-auto">
        <div className="text-8xl mb-6 animate-bounce">✖️</div>
        <h2 className="text-5xl text-red-600 mb-2">CAMPIONE DELLE TABELLINE!</h2>
        <h3 className="text-2xl text-gray-500 mb-8 font-medium">Hai risolto tutte le moltiplicazioni!</h3>
        
        <div className="bg-red-50 rounded-3xl p-8 mb-10 w-full border-2 border-red-100 shadow-inner">
          <p className="text-3xl text-gray-700 mb-4">Indovinate al primo colpo:</p>
          <div className="text-7xl font-bold text-red-500 mb-2">
            {gameState.firstTryCorrect} / {totalQuestions}
          </div>
          <div className="w-full bg-gray-200 h-6 rounded-full overflow-hidden mt-6 border-2 border-white shadow-sm">
            <div 
              className="h-full bg-red-400 transition-all duration-1000 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className="mt-4 text-gray-500 font-bold italic">
            {percentage === 100 ? "Infallibile come una calcolatrice!" : percentage > 70 ? "Sei un vero fulmine dei calcoli!" : "Bravo! Ripassa ancora per diventare un asso!"}
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-red-400 hover:bg-red-500 text-white font-bold py-5 px-12 rounded-[2rem] text-3xl transition-all hover:scale-110 active:scale-95 shadow-xl border-b-8 border-red-600"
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
          onClick={() => setMaxTable(null)}
          className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-full font-bold transition-colors shadow-sm"
        >
          ← Cambia Livello
        </button>
        <div className="flex gap-4">
          <div className="bg-red-100 px-4 py-2 rounded-full text-red-700 font-bold border-2 border-red-200 shadow-sm">
            Domanda {gameState.currentQuestionIndex + 1} di 20
          </div>
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Al primo colpo: {gameState.firstTryCorrect}
          </div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] shadow-xl border-8 border-red-200 text-center relative overflow-hidden">
        <div className="absolute top-4 left-4">
          <button 
            onClick={handleManualSpeak}
            className="p-4 bg-red-100 hover:bg-red-200 rounded-full transition-colors group shadow-md"
            title="Ascolta la domanda"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-600 group-active:scale-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
        </div>

        <h3 className="text-3xl text-gray-400 mb-6 mt-4 font-medium italic">Risolvi l'operazione:</h3>
        
        <div className="text-8xl md:text-9xl font-bold text-red-600 mb-12 drop-shadow-md tracking-tighter">
          {currentQuestion?.word}
        </div>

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
                    : 'bg-white border-red-400 text-red-700 hover:bg-red-50 hover:scale-[1.03] shadow-lg active:scale-95'}
                `}
              >
                <span className={`absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-xl flex items-center justify-center font-bold transition-colors shadow-sm
                  ${isFailed ? 'bg-gray-200 text-gray-400' : 'bg-red-400 text-white'}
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

export default TimesTablesGame;
