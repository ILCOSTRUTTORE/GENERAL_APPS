
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GREATER_SMALLER_DATA } from '../constants';
import { GameState } from '../types';
import { speakText } from '../services/geminiService';
import FeedbackPopup from './FeedbackPopup';
import { shuffleArray } from '../utils/gameUtils';

interface GreaterSmallerGameProps {
  onBack: () => void;
}

const GreaterSmallerGame: React.FC<GreaterSmallerGameProps> = ({ onBack }) => {
  const shuffledData = useMemo(() => shuffleArray(GREATER_SMALLER_DATA).slice(0, 20), []);

  const [gameState, setGameState] = useState<GameState>({
    currentQuestionIndex: 0,
    score: 0,
    firstTryCorrect: 0,
    completed: false,
    failedIndices: [],
  });
  
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const currentQuestion = shuffledData[gameState.currentQuestionIndex];

  const handleManualSpeak = () => {
    if (currentQuestion) {
      const speechText = currentQuestion.statement
        .replace('>', 'è maggiore di')
        .replace('<', 'è minore di');
      speakText(speechText);
    }
  };

  const handleSelection = useCallback((selectedIsTrue: boolean) => {
    if (isProcessing || gameState.completed) return;
    
    const selectedIndex = selectedIsTrue ? 0 : 1;
    if (gameState.failedIndices.includes(selectedIndex)) return;

    if (selectedIsTrue === currentQuestion.isTrue) {
      const wasFirstTry = gameState.failedIndices.length === 0;
      setFeedback('correct');
      setIsProcessing(true);
      
      setTimeout(() => {
        setFeedback(null);
        setIsProcessing(false);
        
        const nextIndex = gameState.currentQuestionIndex + 1;
        const isGameFinished = nextIndex >= shuffledData.length;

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
        failedIndices: [...prev.failedIndices, selectedIndex]
      }));
      setTimeout(() => {
        setFeedback(null);
        setIsProcessing(false);
      }, 3000);
    }
  }, [currentQuestion, gameState, isProcessing, shuffledData.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') {
        handleSelection(true);
      } else if (e.key === '5') {
        handleSelection(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelection]);

  if (gameState.completed) {
    const totalQuestions = shuffledData.length;
    const percentage = Math.round((gameState.firstTryCorrect / totalQuestions) * 100);

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-orange-300 max-w-2xl mx-auto">
        <div className="text-8xl mb-6 animate-pulse">🌟</div>
        <h2 className="text-5xl text-orange-600 mb-2">OTTIMO!</h2>
        <h3 className="text-2xl text-gray-500 mb-8 font-medium">Confronto numeri completato!</h3>
        
        <div className="bg-orange-50 rounded-3xl p-8 mb-10 w-full border-2 border-orange-100 shadow-inner">
          <p className="text-3xl text-gray-700 mb-4">
            Indovinate al primo colpo:
          </p>
          <div className="text-7xl font-bold text-orange-500 mb-2">
            {gameState.firstTryCorrect} / {totalQuestions}
          </div>
          <div className="w-full bg-gray-200 h-6 rounded-full overflow-hidden mt-6 border-2 border-white shadow-sm">
            <div 
              className="h-full bg-orange-400 transition-all duration-1000 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className="mt-4 text-gray-500 font-bold italic">
            {percentage === 100 ? "Matematico perfetto!" : percentage > 70 ? "Sei un asso dei numeri!" : "Bravo, continua a allenarti!"}
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-orange-400 hover:bg-orange-500 text-white font-bold py-5 px-12 rounded-[2rem] text-3xl transition-all hover:scale-110 active:scale-95 shadow-xl border-b-8 border-orange-600"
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
          onClick={onBack}
          className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-full font-bold transition-colors shadow-sm"
        >
          ← Menu
        </button>
        <div className="flex gap-4">
          <div className="bg-orange-100 px-4 py-2 rounded-full text-orange-700 font-bold border-2 border-orange-200 shadow-sm">
            Domanda {gameState.currentQuestionIndex + 1} di 20
          </div>
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Al primo colpo: {gameState.firstTryCorrect}
          </div>
        </div>
      </div>

      <div className="bg-white p-12 rounded-[3rem] shadow-xl border-8 border-orange-200 text-center relative overflow-hidden">
        <div className="absolute top-4 left-4">
          <button 
            onClick={handleManualSpeak}
            className="p-4 bg-orange-100 hover:bg-orange-200 rounded-full transition-colors group shadow-md"
            title="Clicca per ascoltare"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-orange-600 group-active:scale-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
        </div>

        <h3 className="text-3xl text-gray-400 mb-8 mt-4 font-medium italic">Vero o Falso?</h3>
        
        <div className="text-7xl md:text-9xl font-bold text-gray-800 mb-16 py-12 px-4 bg-orange-50 rounded-[3rem] border-2 border-orange-100 shadow-inner flex items-center justify-center gap-4">
          {currentQuestion?.statement}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <button
            disabled={gameState.failedIndices.includes(0) || isProcessing}
            onClick={() => handleSelection(true)}
            className={`
              relative py-12 px-8 text-5xl font-bold rounded-[2.5rem] border-4 transition-all
              ${gameState.failedIndices.includes(0)
                ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-20 cursor-not-allowed scale-90' 
                : 'bg-green-500 border-green-600 text-white hover:bg-green-600 hover:scale-[1.05] shadow-xl active:scale-95'}
            `}
          >
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white text-green-600 border-4 border-green-600 w-14 h-14 rounded-full text-2xl flex items-center justify-center font-bold">
              1
            </span>
            VERO
          </button>

          <button
            disabled={gameState.failedIndices.includes(1) || isProcessing}
            onClick={() => handleSelection(false)}
            className={`
              relative py-12 px-8 text-5xl font-bold rounded-[2.5rem] border-4 transition-all
              ${gameState.failedIndices.includes(1)
                ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-20 cursor-not-allowed scale-90' 
                : 'bg-red-500 border-red-600 text-white hover:bg-red-600 hover:scale-[1.05] shadow-xl active:scale-95'}
            `}
          >
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white text-red-600 border-4 border-red-600 w-14 h-14 rounded-full text-2xl flex items-center justify-center font-bold">
              5
            </span>
            FALSO
          </button>
        </div>
      </div>

      <FeedbackPopup type={feedback === 'correct' ? 'correct' : 'wrong'} visible={feedback !== null} />
    </div>
  );
};

export default GreaterSmallerGame;
