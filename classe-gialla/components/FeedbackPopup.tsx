
import React from 'react';

interface FeedbackPopupProps {
  type: 'correct' | 'wrong';
  visible: boolean;
}

const FeedbackPopup: React.FC<FeedbackPopupProps> = ({ type, visible }) => {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
      <div className={`
        transform transition-all duration-300 scale-110
        px-12 py-8 rounded-3xl shadow-2xl border-4
        ${type === 'correct' 
          ? 'bg-green-500 border-green-700 text-white' 
          : 'bg-red-500 border-red-700 text-white'}
      `}>
        <h2 className="text-6xl font-bold tracking-widest animate-bounce">
          {type === 'correct' ? 'GIUSTO!' : 'SBAGLIATO!'}
        </h2>
      </div>
    </div>
  );
};

export default FeedbackPopup;
