
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UNITS_TENS_DATA } from '../constants';
import { GameState, Question } from '../types';
import { speakText } from '../services/geminiService';
import FeedbackPopup from './FeedbackPopup';
import { shuffleArray } from '../utils/gameUtils';

interface UnitsTensGameProps {
  onBack: () => void;
}

const UnitsTensGame: React.FC<UnitsTensGameProps> = ({ onBack }) => {
  const shuffledData = useMemo(() => {
    const subset = shuffleArray(UNITS_TENS_DATA).slice(0, 20);
    return subset.map(q => {
      const correctAnswer = q.options[q.correctIndex];
      const newOptions = shuffleArray([...q.options]);
      return {
        ...q,
        options: newOptions,
        correctIndex: newOptions.indexOf(correctAnswer)
      };
    });
  }, []);

  const [gameState, setGameState] = useState<GameState>({
    currentQuestionIndex: 0,
    score: 0,
    firstTryCorrect: 0,
    completed: false,
    failedIndices: [],
  });
  
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  const currentQuestion = shuffledData[gameState.currentQuestionIndex];

  const handleManualSpeak = async () => {
    if (currentQuestion) {
      setIsAudioLoading(true);
      await speakText(`Scomponi il numero ${currentQuestion.word}. Qual è la risposta corretta tra decine e unità?`);
      setIsAudioLoading(false);
    }
  };

  const handleSelection = useCallback((index: number) => {
    if (isProcessing || gameState.completed) return;
    if (gameState.failedIndices.includes(index)) return;

    if (index === currentQuestion.correctIndex) {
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
        failedIndices: [...prev.failedIndices, index]
      }));
      setTimeout(() => {
        setFeedback(null);
        setIsProcessing(false);
      }, 3000);
    }
  }, [currentQuestion, gameState, isProcessing, shuffledData.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const num = parseInt(e.key);
      if (num >= 1 && num <= 4) {
        handleSelection(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelection]);

  if (gameState.completed) {
    const totalQuestions = shuffledData.length;
    const percentage = Math.round((gameState.firstTryCorrect / totalQuestions) * 100);

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-blue-300 max-w-2xl mx-auto">
        <div className="text-8xl mb-6 animate-pulse">🔟</div>
        <h2 className="text-5xl text-blue-600 mb-2">OTTIMO LAVORO!</h2>
        <h3 className="text-2xl text-gray-500 mb-8 font-medium">Hai scomposto tutti i numeri!</h3>
        
        <div className="bg-blue-50 rounded-3xl p-8 mb-10 w-full border-2 border-blue-100 shadow-inner">
          <p className="text-3xl text-gray-700 mb-4">Indovinate al primo colpo:</p>
          <div className="text-7xl font-bold text-blue-500 mb-2">
            {gameState.firstTryCorrect} / {totalQuestions}
          </div>
          <div className="w-full bg-gray-200 h-6 rounded-full overflow-hidden mt-6 border-2 border-white shadow-sm">
            <div 
              className="h-full bg-blue-400 transition-all duration-1000 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className="mt-4 text-gray-500 font-bold italic">
            {percentage === 100 ? "Sei un genio delle decine!" : percentage > 70 ? "Bravissimo, un vero matematico!" : "Ottimo impegno, continua così!"}
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-blue-400 hover:bg-blue-500 text-white font-bold py-5 px-12 rounded-[2rem] text-3xl transition-all hover:scale-110 active:scale-95 shadow-xl border-b-8 border-blue-600"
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
          <div className="bg-blue-100 px-4 py-2 rounded-full text-blue-700 font-bold border-2 border-blue-200 shadow-sm">
            Numero {gameState.currentQuestionIndex + 1} di 20
          </div>
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Al primo colpo: {gameState.firstTryCorrect}
          </div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] shadow-xl border-8 border-blue-200 text-center relative overflow-hidden">
        <div className="absolute top-4 left-4">
          <button 
            onClick={() => !isAudioLoading && handleManualSpeak()}
            className={`p-4 rounded-full transition-all group shadow-md ${isAudioLoading ? 'bg-blue-300 animate-pulse' : 'bg-blue-100 hover:bg-blue-200'}`}
            title={isAudioLoading ? "Caricamento voce..." : "Ascolta la domanda"}
          >
            {isAudioLoading ? (
              <svg className="animate-spin h-10 w-10 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-blue-600 group-active:scale-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>
        </div>

        <h3 className="text-3xl text-gray-400 mb-6 mt-4 font-medium italic">Scomponi il numero:</h3>
        
        <div className="text-9xl font-bold text-blue-600 mb-12 drop-shadow-md">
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
                  relative py-8 px-6 text-3xl font-bold rounded-[2rem] border-4 transition-all
                  ${isFailed 
                    ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-20 cursor-not-allowed scale-95 blur-[1px]' 
                    : 'bg-white border-blue-400 text-blue-700 hover:bg-blue-50 hover:scale-[1.03] shadow-lg active:scale-95'}
                `}
              >
                <span className={`absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-xl flex items-center justify-center font-bold transition-colors shadow-sm
                  ${isFailed ? 'bg-gray-200 text-gray-400' : 'bg-blue-400 text-white'}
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

export default UnitsTensGame;
