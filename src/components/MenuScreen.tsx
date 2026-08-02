import React, { useState } from 'react'
import {
  Play,
  Zap,
  Shield,
  Flame,
  Volume2,
  VolumeX,
  Trophy,
} from 'lucide-react'
import { GameMode } from '../types'
import { soundManager } from '../utils/audio'

interface MenuScreenProps {
  onStartGame: (mode: GameMode) => void
}

export const MenuScreen: React.FC<MenuScreenProps> = ({ onStartGame }) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic')
  const [isMuted, setIsMuted] = useState<boolean>(soundManager.getMuted())

  const toggleSound = () => {
    const next = !isMuted
    setIsMuted(next)
    soundManager.setMuted(next)
  }

  const modes: {
    id: GameMode
    name: string
    desc: string
    icon: React.ReactNode
    color: string
  }[] = [
    {
      id: 'classic',
      name: 'Classic Mode',
      desc: '3 Lives. Slicing bombs ends the game instantly!',
      icon: <Shield className="w-6 h-6 text-emerald-400" />,
      color: 'border-emerald-500/50 bg-emerald-500/10',
    },
    {
      id: 'zen',
      name: 'Zen Mode',
      desc: '60 Seconds. No bombs, no lives. Relaxing fruit slicing!',
      icon: <Zap className="w-6 h-6 text-amber-400" />,
      color: 'border-amber-500/50 bg-amber-500/10',
    },
    {
      id: 'arcade',
      name: 'Arcade Mode',
      desc: '60 Seconds with bombs & intense speed combos!',
      icon: <Flame className="w-6 h-6 text-rose-400" />,
      color: 'border-rose-500/50 bg-rose-500/10',
    },
  ]

  const getHighScore = (mode: GameMode) => {
    return localStorage.getItem(`fn_highscore_${mode}`) || '0'
  }

  return (
    <div className="relative w-full h-screen bg-gradient-radial from-[#FFB75E] to-[#ED8F03] flex items-center justify-center p-4 overflow-hidden select-none">
      {/* Decorative fruits background elements */}
      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
        <div className="absolute top-10 left-10 text-8xl animate-bounce">
          🍉
        </div>
        <div className="absolute bottom-16 left-20 text-7xl animate-pulse">
          🍎
        </div>
        <div className="absolute top-20 right-16 text-8xl animate-spin">🍌</div>
        <div className="absolute bottom-20 right-24 text-7xl animate-bounce">
          🍓
        </div>
      </div>

      {/* Top right mute button */}
      <button
        onClick={toggleSound}
        className="absolute top-6 right-6 p-3.5 bg-black/40 hover:bg-black/60 text-white rounded-2xl backdrop-blur-md border border-white/20 transition-all cursor-pointer z-20"
      >
        {isMuted ? (
          <VolumeX className="w-6 h-6 text-red-400" />
        ) : (
          <Volume2 className="w-6 h-6" />
        )}
      </button>

      {/* Main Menu Container */}
      <div className="relative z-10 max-w-lg w-full bg-slate-900/85 backdrop-blur-xl border-2 border-amber-500/40 p-8 md:p-10 rounded-3xl shadow-2xl text-center space-y-8">
        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] italic">
            FRUIT <span className="text-amber-400">NINJA</span>
          </h1>
          <p className="text-amber-200/80 font-medium text-sm md:text-base">
            Slice fruits, build combos, avoid bombs & press{' '}
            <span className="text-amber-300 font-bold">SPACE</span> to
            pause/resume!
          </p>
        </div>

        {/* Game Mode Selection */}
        <div className="space-y-3 text-left">
          <label className="text-xs uppercase font-extrabold text-amber-300 tracking-wider">
            Select Mode
          </label>
          <div className="space-y-2.5">
            {modes.map((mode) => {
              const isSelected = selectedMode === mode.id
              return (
                <div
                  key={mode.id}
                  onClick={() => setSelectedMode(mode.id)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-amber-400 bg-amber-400/20 shadow-lg scale-[1.02]'
                      : 'border-white/10 bg-black/30 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="p-2.5 rounded-xl bg-black/40">
                      {mode.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">
                        {mode.name}
                      </h3>
                      <p className="text-xs text-slate-300">{mode.desc}</p>
                    </div>
                  </div>
                  <div className="text-right pl-2">
                    <span className="text-[10px] uppercase text-amber-300/80 block">
                      Best
                    </span>
                    <span className="text-sm font-black text-amber-300 flex items-center space-x-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-400 inline" />
                      <span>{getHighScore(mode.id)}</span>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Start Game Button */}
        <button
          onClick={() => {
            soundManager.playSliceSound()
            onStartGame(selectedMode)
          }}
          className="w-full py-4 px-8 bg-linear-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-2xl shadow-xl transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center space-x-3 text-2xl uppercase tracking-wider cursor-pointer"
        >
          <Play className="w-7 h-7 fill-slate-950" />
          <span>Start Game</span>
        </button>
      </div>
    </div>
  )
}
