export type FruitType = 'watermelon' | 'apple' | 'banana' | 'orange' | 'strawberry' | 'bomb';

export type GameMode = 'classic' | 'zen' | 'arcade';

export type GameState = 'menu' | 'playing' | 'paused' | 'gameover';

export interface Fruit {
  id: string;
  type: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  innerColor: string;
  sliced: boolean;
  points: number;
}

export interface FruitHalf {
  id: string;
  type: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  isLeft: boolean;
  color: string;
  innerColor: string;
  opacity: number;
  radius: number;
}

export interface SlicePoint {
  x: number;
  y: number;
  time: number;
}

export interface JuiceParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
}

export interface Splatter {
  id: string;
  x: number;
  y: number;
  color: string;
  radius: number;
  alpha: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  opacity: number;
  vy: number;
}
