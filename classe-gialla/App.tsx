
import React, { useState } from 'react';
import { GameType } from './types';
import DoubleWordsGame from './components/DoubleWordsGame';
import GreaterSmallerGame from './components/GreaterSmallerGame';
import UnitsTensGame from './components/UnitsTensGame';
import TimesTablesGame from './components/TimesTablesGame';
import OperationsGame from './components/OperationsGame';

const App: React.FC = () => {
  const [activeGame, setActiveGame] = useState<GameType | null>(null);

  // Added 'disabled' property to each button object to resolve property access errors in the JSX on lines 40, 41, and 46
  const menuButtons = [
    { type: GameType.DOPPIE, icon: '🔤', color: 'bg-yellow-400 hover:bg-yellow-500', disabled: false },
    { type: GameType.MAGGIORE_MINORE, icon: '⚖️', color: 'bg-orange-400 hover:bg-orange-500', disabled: false },
    { type: GameType.UNITA_DECINE, icon: '🔟', color: 'bg-blue-400 hover:bg-blue-500', disabled: false },
    { type: GameType.OPERAZIONI, icon: '➕', color: 'bg-green-400 hover:bg-green-500', disabled: false },
    { type: GameType.TABELLINE, icon: '✖️', color: 'bg-red-400 hover:bg-red-500', disabled: false },
  ];

  const handleGameSelect = (type: GameType) => {
    setActiveGame(type);
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-10 px-4">
      <header className="mb-12 text-center">
        <h1 className="text-6xl text-yellow-600 drop-shadow-sm flex items-center justify-center gap-4 mb-2">
          <span className="text-7xl">📒</span> Classe Gialla
        </h1>
        <p className="text-xl text-yellow-800 font-medium">Impara giocando con noi!</p>
      </header>

      <main className="w-full max-w-6xl">
        {!activeGame ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {menuButtons.map((btn) => (
              <button
                key={btn.type}
                // Check if the button is disabled before triggering game selection to avoid unexpected behavior
                onClick={() => !btn.disabled && handleGameSelect(btn.type)}
                disabled={btn.disabled}
                className={`${btn.color} text-white p-8 rounded-[2.5rem] shadow-xl transform transition-all hover:scale-105 active:scale-95 flex flex-col items-center justify-center border-b-8 border-black/10`}
              >
                <span className="text-6xl mb-4">{btn.icon}</span>
                <span className="text-2xl font-bold">{btn.type}</span>
                {/* Conditionally render 'Coming Soon' badge if disabled property is true */}
                {btn.disabled && (
                  <span className="mt-2 text-sm bg-black/10 px-3 py-1 rounded-full">Prossimamente</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="w-full">
            {activeGame === GameType.DOPPIE && (
              <DoubleWordsGame onBack={() => setActiveGame(null)} />
            )}
            {activeGame === GameType.MAGGIORE_MINORE && (
              <GreaterSmallerGame onBack={() => setActiveGame(null)} />
            )}
            {activeGame === GameType.UNITA_DECINE && (
              <UnitsTensGame onBack={() => setActiveGame(null)} />
            )}
            {activeGame === GameType.TABELLINE && (
              <TimesTablesGame onBack={() => setActiveGame(null)} />
            )}
            {activeGame === GameType.OPERAZIONI && (
              <OperationsGame onBack={() => setActiveGame(null)} />
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto pt-10 text-yellow-600/50 text-sm font-medium">
        © 2024 Classe Gialla - Per i piccoli campioni di 8 anni
      </footer>
    </div>
  );
};

export default App;
