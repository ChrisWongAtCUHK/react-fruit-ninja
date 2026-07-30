import { Fruit, FruitType } from '../types';

export const FRUIT_CONFIGS: Record<FruitType, { color: string; innerColor: string; points: number; radius: number }> = {
  watermelon: { color: '#276749', innerColor: '#e53e3e', points: 10, radius: 46 },
  apple: { color: '#c53030', innerColor: '#fff5f5', points: 10, radius: 36 },
  banana: { color: '#d69e2e', innerColor: '#fefcbf', points: 15, radius: 32 },
  orange: { color: '#dd6b20', innerColor: '#feebc8', points: 10, radius: 38 },
  strawberry: { color: '#9b2c2c', innerColor: '#fed7d7', points: 20, radius: 28 },
  bomb: { color: '#1a202c', innerColor: '#000000', points: 0, radius: 34 },
};

export function createRandomFruit(canvasWidth: number, canvasHeight: number, allowBombs: boolean = true): Fruit {
  const types: FruitType[] = ['watermelon', 'apple', 'banana', 'orange', 'strawberry'];
  if (allowBombs && Math.random() < 0.22) {
    types.push('bomb');
  }

  const type = types[Math.floor(Math.random() * types.length)];
  const config = FRUIT_CONFIGS[type];

  // Spawn position along the bottom margin
  const margin = 80;
  const x = margin + Math.random() * Math.max(100, canvasWidth - margin * 2);
  const y = canvasHeight + config.radius;

  // Arc towards the center/top
  const centerX = canvasWidth / 2;
  const targetX = centerX + (Math.random() * 200 - 100);
  const dx = targetX - x;
  
  // Velocity calculation
  const vx = dx * 0.015 + (Math.random() * 2 - 1);
  // Launch height scale
  const launchPower = 13 + Math.random() * 5 + (canvasHeight / 100);
  const vy = -launchPower;

  return {
    id: 'fruit_' + Math.random().toString(36).substr(2, 9),
    type,
    x,
    y,
    vx,
    vy,
    radius: config.radius,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.1,
    color: config.color,
    innerColor: config.innerColor,
    sliced: false,
    points: config.points,
  };
}
