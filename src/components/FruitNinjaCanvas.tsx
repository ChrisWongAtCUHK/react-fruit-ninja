import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Heart,
  Trophy,
  Home,
  Zap,
  ShieldAlert,
  Gauge,
  FastForward,
} from 'lucide-react'
import {
  FloatingText,
  Fruit,
  FruitHalf,
  GameMode,
  GameState,
  JuiceParticle,
  SlicePoint,
  Splatter,
} from '../types'
import { soundManager } from '../utils/audio'
import {
  drawFruit,
  drawFruitHalf,
  drawJuiceParticle,
  drawSliceTrail,
  drawSplatter,
} from '../utils/canvasRenderer'
import { createRandomFruit } from '../utils/fruitFactory'

interface FruitNinjaCanvasProps {
  gameMode: GameMode
  onBackToMenu: () => void
}

export const FruitNinjaCanvas: React.FC<FruitNinjaCanvasProps> = ({
  gameMode,
  onBackToMenu,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Game state
  const [score, setScore] = useState<number>(0)
  const [highScore, setHighScore] = useState<number>(() => {
    return parseInt(localStorage.getItem(`fn_highscore_${gameMode}`) || '0', 10)
  })
  const [lives, setLives] = useState<number>(gameMode === 'classic' ? 3 : 0)
  const [timeLeft, setTimeLeft] = useState<number>(
    gameMode !== 'classic' ? 60 : 0,
  )
  const [gameState, setGameState] = useState<GameState>('playing')
  const [isMuted, setIsMuted] = useState<boolean>(soundManager.getMuted())
  const [comboDisplay, setComboDisplay] = useState<string | null>(null)

  // Game speed control (0.5x to 2.0x)
  const [gameSpeed, setGameSpeed] = useState<number>(1.0)
  const [showSpeedMenu, setShowSpeedMenu] = useState<boolean>(false)
  const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]

  // Mutable ref storage for game loop animation
  const fruitsRef = useRef<Fruit[]>([])
  const fruitHalvesRef = useRef<FruitHalf[]>([])
  const juiceParticlesRef = useRef<JuiceParticle[]>([])
  const splattersRef = useRef<Splatter[]>([])
  const floatingTextsRef = useRef<FloatingText[]>([])
  const sliceTrailRef = useRef<SlicePoint[]>([])
  const isMouseDownRef = useRef<boolean>(false)
  const spawnTimerRef = useRef<number>(0)
  const comboCounterRef = useRef<{ count: number; timer: number }>({
    count: 0,
    timer: 0,
  })
  const animFrameIdRef = useRef<number | null>(null)

  // Keep state sync in refs for loop
  const gameStateRef = useRef<GameState>(gameState)
  gameStateRef.current = gameState

  const scoreRef = useRef<number>(score)
  scoreRef.current = score

  const livesRef = useRef<number>(lives)
  livesRef.current = lives

  const gameSpeedRef = useRef<number>(gameSpeed)
  gameSpeedRef.current = gameSpeed

  // Sound toggle
  const toggleSound = () => {
    const next = !isMuted
    setIsMuted(next)
    soundManager.setMuted(next)
  }

  // RESTART OPERATION METHOD
  const restartGame = useCallback(() => {
    soundManager.playRestartSound()

    // Clear all game entities
    fruitsRef.current = []
    fruitHalvesRef.current = []
    juiceParticlesRef.current = []
    splattersRef.current = []
    floatingTextsRef.current = []
    sliceTrailRef.current = []
    isMouseDownRef.current = false
    spawnTimerRef.current = 0
    comboCounterRef.current = { count: 0, timer: 0 }

    // Reset scores & lives
    setScore(0)
    setLives(gameMode === 'classic' ? 3 : 0)
    setTimeLeft(gameMode !== 'classic' ? 60 : 0)
    setGameState('playing')
    setComboDisplay(null)
  }, [gameMode])

  // Pause toggle
  const togglePause = useCallback(() => {
    if (gameState === 'playing') {
      soundManager.playPauseSound(true)
      setGameState('paused')
    } else if (gameState === 'paused') {
      soundManager.playPauseSound(false)
      setGameState('playing')
    }
  }, [gameState])

  // Handle Space bar press to toggle pause/resume
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'Space' || e.key === ' ') {
        if (gameState === 'playing' || gameState === 'paused') {
          e.preventDefault()
          togglePause()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState, togglePause])

  // Handle game over logic
  const triggerGameOver = useCallback(
    (reason?: string) => {
      setGameState('gameover')
      if (scoreRef.current > highScore) {
        setHighScore(scoreRef.current)
        localStorage.setItem(
          `fn_highscore_${gameMode}`,
          scoreRef.current.toString(),
        )
      }
    },
    [gameMode, highScore],
  )

  // Timer countdown for Zen & Arcade mode
  useEffect(() => {
    if (gameMode === 'classic' || gameState !== 'playing') return

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          triggerGameOver('Time is up!')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [gameMode, gameState, triggerGameOver])

  // Collision detection helper: line segment to point/circle distance
  const isLineIntersectingCircle = (
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    circle: { x: number; y: number; radius: number },
  ) => {
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const len = Math.sqrt(dx * dx + dy * dy)
    if (len === 0) return false

    const u = ((circle.x - p1.x) * dx + (circle.y - p1.y) * dy) / (len * len)
    const clampedU = Math.max(0, Math.min(1, u))

    const nearestX = p1.x + clampedU * dx
    const nearestY = p1.y + clampedU * dy

    const distX = circle.x - nearestX
    const distY = circle.y - nearestY
    const dist = Math.sqrt(distX * distX + distY * distY)

    return dist <= circle.radius
  }

  // Slice fruit action
  const sliceFruit = (fruit: Fruit, sliceAngle: number) => {
    fruit.sliced = true

    if (fruit.type === 'bomb') {
      soundManager.playBombExplosion()

      // Bomb explosion particles
      for (let i = 0; i < 40; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = Math.random() * 12 + 4
        juiceParticlesRef.current.push({
          id: 'p_' + Math.random(),
          x: fruit.x,
          y: fruit.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: Math.random() > 0.5 ? '#ff3300' : '#ffcc00',
          size: Math.random() * 6 + 3,
          alpha: 1,
        })
      }

      if (gameMode === 'classic') {
        // Bomb ends classic mode immediately
        triggerGameOver('You sliced a bomb!')
      } else {
        // Bomb deducts 10 points in Zen/Arcade
        setScore((s) => Math.max(0, s - 10))
        floatingTextsRef.current.push({
          id: 'ft_' + Math.random(),
          x: fruit.x,
          y: fruit.y,
          text: '-10 BOMB!',
          color: '#ff3333',
          opacity: 1,
          vy: -2,
        })
      }
      return
    }

    // Normal fruit slice
    soundManager.playSliceSound()
    soundManager.playSquishSound()

    // Create 2 halves
    const perpAngle = sliceAngle + Math.PI / 2
    const speed = 4

    const half1: FruitHalf = {
      id: 'half_' + Math.random(),
      type: fruit.type,
      x: fruit.x,
      y: fruit.y,
      vx: fruit.vx + Math.cos(perpAngle) * speed,
      vy: fruit.vy - 3,
      rotation: fruit.rotation,
      rotationSpeed: -0.15,
      isLeft: true,
      color: fruit.color,
      innerColor: fruit.innerColor,
      opacity: 1,
      radius: fruit.radius,
    }

    const half2: FruitHalf = {
      id: 'half_' + Math.random(),
      type: fruit.type,
      x: fruit.x,
      y: fruit.y,
      vx: fruit.vx - Math.cos(perpAngle) * speed,
      vy: fruit.vy - 3,
      rotation: fruit.rotation,
      rotationSpeed: 0.15,
      isLeft: false,
      color: fruit.color,
      innerColor: fruit.innerColor,
      opacity: 1,
      radius: fruit.radius,
    }

    fruitHalvesRef.current.push(half1, half2)

    // Juice splash
    for (let i = 0; i < 18; i++) {
      const pAngle = Math.random() * Math.PI * 2
      const pSpeed = Math.random() * 8 + 2
      juiceParticlesRef.current.push({
        id: 'jp_' + Math.random(),
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(pAngle) * pSpeed,
        vy: Math.sin(pAngle) * pSpeed,
        color: fruit.innerColor,
        size: Math.random() * 4 + 2,
        alpha: 1,
      })
    }

    // Splatter on background
    if (Math.random() < 0.6) {
      splattersRef.current.push({
        id: 's_' + Math.random(),
        x: fruit.x,
        y: fruit.y,
        color: fruit.innerColor,
        radius: fruit.radius * (0.8 + Math.random() * 0.5),
        alpha: 0.8,
      })
      if (splattersRef.current.length > 12) {
        splattersRef.current.shift()
      }
    }

    // Score & Combo tracking
    const pointsGained = fruit.points
    setScore((s) => s + pointsGained)

    comboCounterRef.current.count += 1
    comboCounterRef.current.timer = 15 // frames window for combo

    if (comboCounterRef.current.count >= 3) {
      const bonus = comboCounterRef.current.count * 2
      setScore((s) => s + bonus)
      soundManager.playComboSound(comboCounterRef.current.count)
      setComboDisplay(`${comboCounterRef.current.count}x COMBO! +${bonus}`)
      setTimeout(() => setComboDisplay(null), 1200)
    }

    floatingTextsRef.current.push({
      id: 'ft_' + Math.random(),
      x: fruit.x,
      y: fruit.y,
      text: `+${pointsGained}`,
      color: fruit.color === '#276749' ? '#68d391' : '#f6ad55',
      opacity: 1,
      vy: -2.5,
    })
  }

  // Main Physics and Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Handle canvas resize
    const handleResize = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight
    }
    handleResize()
    window.addEventListener('resize', handleResize)

    const loop = () => {
      if (gameStateRef.current === 'playing') {
        const w = canvas.width
        const h = canvas.height

        // Clear canvas
        ctx.clearRect(0, 0, w, h)

        // 1. Draw Splatters
        splattersRef.current.forEach((splatter) => drawSplatter(ctx, splatter))

        const speed = gameSpeedRef.current

        // 2. Spawn Fruits
        spawnTimerRef.current += 1 * speed
        if (spawnTimerRef.current > 45) {
          spawnTimerRef.current = 0
          const numToSpawn = Math.floor(Math.random() * 2) + 1
          for (let i = 0; i < numToSpawn; i++) {
            fruitsRef.current.push(createRandomFruit(w, h, gameMode !== 'zen'))
          }
        }

        // 3. Update & Draw Fruits
        const gravity = 0.38
        for (let i = fruitsRef.current.length - 1; i >= 0; i--) {
          const fruit = fruitsRef.current[i]
          fruit.x += fruit.vx * speed
          fruit.y += fruit.vy * speed
          fruit.vy += gravity * speed
          fruit.rotation += fruit.rotationSpeed * speed

          drawFruit(ctx, fruit)

          // Check slice collision with slice trail
          if (!fruit.sliced && sliceTrailRef.current.length >= 2) {
            const p1 = sliceTrailRef.current[sliceTrailRef.current.length - 2]
            const p2 = sliceTrailRef.current[sliceTrailRef.current.length - 1]
            if (isLineIntersectingCircle(p1, p2, fruit)) {
              const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x)
              sliceFruit(fruit, angle)
            }
          }

          // Off screen bottom detection
          if (fruit.y > h + 100) {
            if (
              !fruit.sliced &&
              fruit.type !== 'bomb' &&
              gameMode === 'classic'
            ) {
              soundManager.playMissSound()
              setLives((l) => {
                const nextLives = l - 1
                if (nextLives <= 0) {
                  triggerGameOver('Missed too many fruits!')
                }
                return Math.max(0, nextLives)
              })
            }
            fruitsRef.current.splice(i, 1)
          }
        }

        // 4. Update & Draw Fruit Halves
        for (let i = fruitHalvesRef.current.length - 1; i >= 0; i--) {
          const half = fruitHalvesRef.current[i]
          half.x += half.vx * speed
          half.y += half.vy * speed
          half.vy += gravity * speed
          half.rotation += half.rotationSpeed * speed
          half.opacity -= 0.008 * speed

          drawFruitHalf(ctx, half)

          if (half.y > h + 100 || half.opacity <= 0) {
            fruitHalvesRef.current.splice(i, 1)
          }
        }

        // 5. Update & Draw Particles
        for (let i = juiceParticlesRef.current.length - 1; i >= 0; i--) {
          const p = juiceParticlesRef.current[i]
          p.x += p.vx * speed
          p.y += p.vy * speed
          p.vy += 0.2 * speed
          p.alpha -= 0.02 * speed

          drawJuiceParticle(ctx, p)

          if (p.alpha <= 0) {
            juiceParticlesRef.current.splice(i, 1)
          }
        }

        // 6. Combo timer decrement
        if (comboCounterRef.current.timer > 0) {
          comboCounterRef.current.timer -= 1
          if (comboCounterRef.current.timer === 0) {
            comboCounterRef.current.count = 0
          }
        }

        // 7. Update & Draw Floating Text
        for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
          const ft = floatingTextsRef.current[i]
          ft.y += ft.vy * speed
          ft.opacity -= 0.02 * speed

          ctx.save()
          ctx.globalAlpha = Math.max(0, ft.opacity)
          ctx.fillStyle = ft.color
          ctx.font = 'bold 24px sans-serif'
          ctx.shadowColor = '#000'
          ctx.shadowBlur = 4
          ctx.fillText(ft.text, ft.x, ft.y)
          ctx.restore()

          if (ft.opacity <= 0) {
            floatingTextsRef.current.splice(i, 1)
          }
        }

        // 8. Decay and Draw Slice Trail
        const now = Date.now()
        sliceTrailRef.current = sliceTrailRef.current.filter(
          (pt) => now - pt.time < 180,
        )
        drawSliceTrail(ctx, sliceTrailRef.current)
      }

      animFrameIdRef.current = requestAnimationFrame(loop)
    }

    loop()

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current)
      }
    }
  }, [gameMode, triggerGameOver])

  // Touch / Pointer Event Handlers for Blade Slicing
  const addPointerPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top

    sliceTrailRef.current.push({ x, y, time: Date.now() })
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== 'playing') return
    isMouseDownRef.current = true
    sliceTrailRef.current = []
    addPointerPoint(e.clientX, e.clientY)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (gameState !== 'playing' || !isMouseDownRef.current) return
    addPointerPoint(e.clientX, e.clientY)
  }

  const handlePointerUp = () => {
    isMouseDownRef.current = false
  }

  return (
    <div className="relative w-full h-screen bg-gradient-radial from-[#FFB75E] to-[#ED8F03] overflow-hidden select-none">
      {/* Canvas Layer */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
      />

      {/* Top HUD Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 md:p-6 flex items-center justify-between pointer-events-none z-10">
        {/* Left: Score & High Score */}
        <div className="flex items-center space-x-4 bg-black/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 text-white shadow-lg pointer-events-auto">
          <div>
            <p className="text-xs font-semibold text-amber-200 uppercase tracking-wider">
              Score
            </p>
            <p className="text-3xl font-extrabold text-white tracking-tight">
              {score}
            </p>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div className="flex items-center space-x-1">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <p className="text-[10px] text-amber-200/80 uppercase">Best</p>
              <p className="text-sm font-bold text-amber-300">{highScore}</p>
            </div>
          </div>
        </div>

        {/* Center: Combo Indicator / Timer */}
        {comboDisplay && (
          <div className="animate-bounce bg-amber-500 text-slate-900 font-extrabold px-6 py-2 rounded-full text-lg shadow-2xl border-2 border-white tracking-wider uppercase">
            {comboDisplay}
          </div>
        )}

        {gameMode !== 'classic' && (
          <div className="bg-black/40 backdrop-blur-md px-5 py-2 rounded-2xl border border-white/20 text-white flex items-center space-x-2">
            <Zap className="w-5 h-5 text-amber-400 animate-pulse" />
            <span className="text-2xl font-black text-amber-300">
              {timeLeft}s
            </span>
          </div>
        )}

        {/* Right: Lives (Classic Mode) & Quick Controls (Speed, Restart & Pause) */}
        <div className="flex items-center space-x-3 pointer-events-auto relative">
          {gameMode === 'classic' && (
            <div className="flex items-center space-x-1.5 bg-black/40 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/20">
              {[1, 2, 3].map((heartIndex) => (
                <Heart
                  key={heartIndex}
                  className={`w-6 h-6 transition-all duration-300 ${
                    heartIndex <= lives
                      ? 'text-red-500 fill-red-500 scale-100'
                      : 'text-gray-500/50 scale-75'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Speed Control HUD Button */}
          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu((prev) => !prev)}
              title="Game Speed"
              className="px-3 py-2.5 bg-black/40 hover:bg-black/60 text-amber-300 font-extrabold rounded-2xl backdrop-blur-md border border-white/20 transition-all active:scale-95 flex items-center space-x-1.5 cursor-pointer text-sm"
            >
              <Gauge className="w-4 h-4 text-amber-400" />
              <span>{gameSpeed}x</span>
            </button>

            {/* Speed Selector Dropdown */}
            {showSpeedMenu && (
              <div className="absolute top-14 right-0 bg-slate-900/95 border-2 border-amber-500/40 backdrop-blur-xl p-3 rounded-2xl shadow-2xl z-50 min-w-40 space-y-1.5 animate-in fade-in zoom-in-95">
                <p className="text-[10px] uppercase font-bold text-amber-300/80 px-2 pb-1 border-b border-white/10">
                  Game Speed
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SPEED_OPTIONS.map((spd) => (
                    <button
                      key={spd}
                      onClick={() => {
                        setGameSpeed(spd)
                        setShowSpeedMenu(false)
                      }}
                      className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        gameSpeed === spd
                          ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                          : 'bg-black/40 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Restart Button */}
          <button
            onClick={restartGame}
            title="Restart Game"
            className="p-3 bg-amber-500/90 hover:bg-amber-400 text-slate-950 rounded-2xl shadow-lg border border-amber-300/50 transition-all transform active:scale-95 flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            className="p-3 bg-black/40 hover:bg-black/60 text-white rounded-2xl backdrop-blur-md border border-white/20 transition-all active:scale-95 cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-5 h-5 text-red-400" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>

          {/* Pause Button */}
          <button
            onClick={togglePause}
            title="Pause / Resume (Space bar)"
            className="p-3 bg-black/40 hover:bg-black/60 text-white rounded-2xl backdrop-blur-md border border-white/20 transition-all active:scale-95 cursor-pointer flex items-center space-x-1.5"
          >
            <Pause className="w-5 h-5" />
            <span className="text-[10px] uppercase font-extrabold text-amber-300 hidden sm:inline tracking-wider">
              SPACE
            </span>
          </button>
        </div>
      </div>

      {/* Pause Overlay Modal */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="bg-slate-900/90 border-2 border-amber-500/40 p-8 md:p-10 rounded-3xl text-center max-w-sm w-full shadow-2xl space-y-6">
            <h2 className="text-4xl font-black text-amber-400 tracking-wider uppercase drop-shadow-md">
              Game Paused
            </h2>

            <div className="bg-black/40 p-4 rounded-2xl border border-white/10 text-slate-200 space-y-1">
              <p className="text-sm uppercase text-amber-200">Current Score</p>
              <p className="text-4xl font-extrabold text-white">{score}</p>
            </div>

            {/* Game Speed Control inside Pause Overlay */}
            <div className="bg-black/40 p-3.5 rounded-2xl border border-white/10 space-y-2 text-left">
              <div className="flex items-center justify-between text-xs uppercase font-extrabold text-amber-300">
                <span className="flex items-center space-x-1.5">
                  <Gauge className="w-4 h-4 text-amber-400" />
                  <span>Game Speed</span>
                </span>
                <span className="text-white text-sm font-black">
                  {gameSpeed}x
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setGameSpeed(spd)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      gameSpeed === spd
                        ? 'bg-amber-400 text-slate-950 font-black shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col space-y-3 pt-2">
              <button
                onClick={togglePause}
                title="Resume Game (Space bar)"
                className="w-full py-3.5 px-6 bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold rounded-2xl shadow-lg transition-all transform active:scale-95 flex items-center justify-center space-x-2 text-lg cursor-pointer"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                <span>Resume Game</span>
                <span className="ml-1.5 px-2 py-0.5 text-xs font-black bg-slate-950/20 text-slate-950 rounded-md uppercase tracking-wide">
                  Space
                </span>
              </button>

              <button
                onClick={restartGame}
                className="w-full py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 font-bold rounded-2xl shadow-md transition-all transform active:scale-95 flex items-center justify-center space-x-2 text-lg cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Restart Game</span>
              </button>

              <button
                onClick={onBackToMenu}
                className="w-full py-3 px-6 bg-slate-800/60 hover:bg-slate-800 text-slate-300 font-semibold rounded-2xl transition-all flex items-center justify-center space-x-2 text-base cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal Overlay */}
      {gameState === 'gameover' && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-lg flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="bg-slate-900 border-2 border-red-500/50 p-8 md:p-10 rounded-3xl text-center max-w-md w-full shadow-2xl space-y-6">
            <div className="space-y-2">
              <div className="inline-flex p-3 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-500 mb-2">
                <ShieldAlert className="w-10 h-10" />
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-red-500 tracking-wider uppercase drop-shadow-lg">
                Game Over
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-black/50 p-4 rounded-2xl border border-white/10">
              <div className="p-2">
                <p className="text-xs uppercase text-slate-400 font-medium">
                  Final Score
                </p>
                <p className="text-3xl font-black text-white">{score}</p>
              </div>
              <div className="p-2 border-l border-white/10">
                <p className="text-xs uppercase text-amber-400 font-medium">
                  High Score
                </p>
                <p className="text-3xl font-black text-amber-400">
                  {Math.max(score, highScore)}
                </p>
              </div>
            </div>

            {score >= highScore && score > 0 && (
              <p className="text-amber-400 font-bold animate-pulse text-sm">
                🎉 New Personal High Score Record!
              </p>
            )}

            <div className="flex flex-col space-y-3 pt-2">
              {/* PRIMARY RESTART BUTTON ON GAME OVER */}
              <button
                onClick={restartGame}
                className="w-full py-4 px-6 bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-2xl shadow-xl transition-all transform active:scale-95 flex items-center justify-center space-x-2 text-xl cursor-pointer"
              >
                <RotateCcw className="w-6 h-6" />
                <span>Restart Game</span>
              </button>

              <button
                onClick={onBackToMenu}
                className="w-full py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-2xl border border-white/10 transition-all flex items-center justify-center space-x-2 text-lg cursor-pointer"
              >
                <Home className="w-5 h-5" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
