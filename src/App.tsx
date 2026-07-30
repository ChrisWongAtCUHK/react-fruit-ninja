import React, { useState } from 'react';
import { MenuScreen } from './components/MenuScreen';
import { FruitNinjaCanvas } from './components/FruitNinjaCanvas';
import { GameMode } from './types';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'game'>('menu');
  const [activeGameMode, setActiveGameMode] = useState<GameMode>('classic');

  const handleStartGame = (mode: GameMode) => {
    setActiveGameMode(mode);
    setCurrentScreen('game');
  };

  const handleBackToMenu = () => {
    setCurrentScreen('menu');
  };

  return (
    <div className="w-full h-screen overflow-hidden font-sans">
      {currentScreen === 'menu' ? (
        <MenuScreen onStartGame={handleStartGame} />
      ) : (
        <FruitNinjaCanvas gameMode={activeGameMode} onBackToMenu={handleBackToMenu} />
      )}
    </div>
  );
}
