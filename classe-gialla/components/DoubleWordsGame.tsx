
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DOUBLE_WORDS_DATA } from '../constants';
import { GameState, Question } from '../types';
import { speakText } from '../services/geminiService';
import FeedbackPopup from './FeedbackPopup';
import { shuffleArray } from '../utils/gameUtils';

interface DoubleWordsGameProps {
  onBack: () => void;
}

const DoubleWordsGame: React.FC<DoubleWordsGameProps> = ({ onBack }) => {
  // Prepariamo i dati mescolando sia l'ordine delle domande che la posizione delle opzioni
  const shuffledData = useMemo(() => {
    const subset = shuffleArray(DOUBLE_WORDS_DATA).slice(0, 20);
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

  const handleSpeak = async (text: string) => {
    setIsAudioLoading(true);
    // Parla solo la parola o una frase di aiuto se cliccato manualente
    await speakText(`La parola è: ${text}`);
    setIsAudioLoading(false);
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

  // Keyboard support (1-4)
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
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[3rem] shadow-2xl border-8 border-yellow-300 max-w-2xl mx-auto">
        <div className="text-8xl mb-6 animate-bounce">🏆</div>
        <h2 className="text-5xl text-yellow-600 mb-2">CAMPIONE!</h2>
        <h3 className="text-2xl text-gray-500 mb-8 font-medium">Hai completato tutte le parole!</h3>
        
        <div className="bg-yellow-50 rounded-3xl p-8 mb-10 w-full border-2 border-yellow-100 shadow-inner">
          <p className="text-3xl text-gray-700 mb-4">
            Hai indovinato al primo colpo:
          </p>
          <div className="text-7xl font-bold text-yellow-500 mb-2">
            {gameState.firstTryCorrect} / {totalQuestions}
          </div>
          <div className="w-full bg-gray-200 h-6 rounded-full overflow-hidden mt-6 border-2 border-white shadow-sm">
            <div 
              className="h-full bg-yellow-400 transition-all duration-1000 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <p className="mt-4 text-gray-500 font-bold italic">
            {percentage === 100 ? "Incredibile! Precisione perfetta!" : percentage > 70 ? "Ottimo lavoro! Sei quasi un esperto!" : "Bravo! Continua così per migliorare!"}
          </p>
        </div>

        <button 
          onClick={onBack}
          className="bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-5 px-12 rounded-[2rem] text-3xl transition-all hover:scale-110 active:scale-95 shadow-xl border-b-8 border-yellow-600"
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
          <div className="bg-yellow-100 px-4 py-2 rounded-full text-yellow-700 font-bold border-2 border-yellow-200 shadow-sm">
            Parola {gameState.currentQuestionIndex + 1} di 20
          </div>
          <div className="bg-green-100 px-4 py-2 rounded-full text-green-700 font-bold border-2 border-green-200 shadow-sm">
            Al primo colpo: {gameState.firstTryCorrect}
          </div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] shadow-xl border-8 border-yellow-200 text-center relative overflow-hidden">
        <div className="absolute top-4 left-4">
          <button 
            onClick={() => !isAudioLoading && handleSpeak(currentQuestion.word)}
            className={`p-4 rounded-full transition-all group shadow-md ${isAudioLoading ? 'bg-yellow-300 animate-pulse' : 'bg-yellow-100 hover:bg-yellow-200'}`}
            title={isAudioLoading ? "Caricamento voce..." : "Ascolta la parola"}
          >
            {isAudioLoading ? (
              <svg className="animate-spin h-10 w-10 text-yellow-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-yellow-600 group-active:scale-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>
        </div>

        <h3 className="text-3xl text-gray-400 mb-4 mt-4 font-medium italic">Indovinello:</h3>
        
        <div className="min-h-[120px] flex items-center justify-center mb-8 px-6">
          <p className="text-4xl md:text-5xl font-bold text-yellow-700 leading-tight">
            "{currentQuestion?.hint}"
          </p>
        </div>

        <div className="w-full h-px bg-yellow-100 mb-10"></div>

        <h3 className="text-2xl text-gray-400 mb-8 font-medium italic">Come si scrive correttamente?</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {currentQuestion?.options.map((option, index) => {
            const isFailed = gameState.failedIndices.includes(index);
            return (
              <button
                key={index}
                disabled={isFailed || isProcessing}
                onClick={() => handleSelection(index)}
                className={`
                  relative py-10 px-8 text-4xl font-bold rounded-[2rem] border-4 transition-all
                  ${isFailed 
                    ? 'bg-gray-100 border-gray-200 text-gray-300 opacity-20 cursor-not-allowed scale-90 blur-[1px]' 
                    : 'bg-white border-yellow-400 text-yellow-700 hover:bg-yellow-50 hover:scale-[1.03] shadow-lg active:scale-95'}
                `}
              >
                <span className={`absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full text-2xl flex items-center justify-center font-bold transition-colors shadow-sm
                  ${isFailed ? 'bg-gray-200 text-gray-400' : 'bg-yellow-400 text-white'}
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

export default DoubleWordsGame;
