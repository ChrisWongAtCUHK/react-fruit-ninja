import { Fruit, FruitHalf, JuiceParticle, SlicePoint, Splatter } from '../types';

export function drawSplatter(ctx: CanvasRenderingContext2D, splatter: Splatter) {
  ctx.save();
  ctx.globalAlpha = splatter.alpha * 0.4;
  ctx.fillStyle = splatter.color;
  ctx.beginPath();
  ctx.arc(splatter.x, splatter.y, splatter.radius, 0, Math.PI * 2);
  ctx.fill();

  // Add 3 small drip spots around main splatter
  ctx.beginPath();
  ctx.arc(splatter.x + splatter.radius * 0.7, splatter.y + splatter.radius * 0.5, splatter.radius * 0.35, 0, Math.PI * 2);
  ctx.arc(splatter.x - splatter.radius * 0.6, splatter.y - splatter.radius * 0.4, splatter.radius * 0.25, 0, Math.PI * 2);
  ctx.arc(splatter.x + splatter.radius * 0.2, splatter.y - splatter.radius * 0.8, splatter.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawJuiceParticle(ctx: CanvasRenderingContext2D, particle: JuiceParticle) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, particle.alpha);
  ctx.fillStyle = particle.color;
  ctx.beginPath();
  ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFruit(ctx: CanvasRenderingContext2D, fruit: Fruit) {
  if (fruit.sliced) return;

  ctx.save();
  ctx.translate(fruit.x, fruit.y);
  ctx.rotate(fruit.rotation);

  const r = fruit.radius;

  if (fruit.type === 'bomb') {
    // Draw bomb body
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#555555');
    grad.addColorStop(0.7, '#222222');
    grad.addColorStop(1, '#050505');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#111';
    ctx.stroke();

    // Fuse
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.3, -r * 1.3, r * 0.5, -r * 1.5);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#cba367';
    ctx.stroke();

    // Spark
    const sparkX = r * 0.5;
    const sparkY = -r * 1.5;
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, 5 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fillStyle = Math.random() > 0.5 ? '#ffcc00' : '#ff3300';
    ctx.fill();

    // Skull/Warning symbol or text
    ctx.fillStyle = '#ff3333';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💣', 0, 2);
  } else {
    // Outer Rind / Skin
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = fruit.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.stroke();

    // Inner Flesh
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = fruit.innerColor;
    ctx.fill();

    // Fruit specific details
    if (fruit.type === 'watermelon') {
      // Black seeds
      ctx.fillStyle = '#1c1c1c';
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        const dist = r * 0.45;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fruit.type === 'apple' || fruit.type === 'strawberry') {
      // Stem / Leaf
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(2, -r - 10);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#4a2f13';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(6, -r - 8, 8, 4, Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = '#48bb78';
      ctx.fill();
    } else if (fruit.type === 'orange') {
      // Citrus lines
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * (r * 0.75), Math.sin(angle) * (r * 0.75));
        ctx.stroke();
      }
    } else if (fruit.type === 'banana') {
      // Banana curve highlight
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.6, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = '#ecc94b';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawFruitHalf(ctx: CanvasRenderingContext2D, half: FruitHalf) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, half.opacity);
  ctx.translate(half.x, half.y);
  ctx.rotate(half.rotation);

  const r = half.radius;

  // Clip to half circle
  ctx.beginPath();
  if (half.isLeft) {
    ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
  } else {
    ctx.arc(0, 0, r, Math.PI * 1.5, Math.PI * 0.5, false);
  }
  ctx.closePath();

  // Draw outer skin
  ctx.fillStyle = half.color;
  ctx.fill();

  // Inner flesh cut surface
  ctx.beginPath();
  if (half.isLeft) {
    ctx.arc(0, 0, r * 0.82, Math.PI * 0.5, Math.PI * 1.5, false);
  } else {
    ctx.arc(0, 0, r * 1.5, Math.PI * 1.5, Math.PI * 0.5, false);
  }
  ctx.closePath();
  ctx.fillStyle = half.innerColor;
  ctx.fill();

  // White inner flesh line at cut edge
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

export function drawSliceTrail(ctx: CanvasRenderingContext2D, points: SlicePoint[]) {
  if (points.length < 2) return;

  ctx.save();

  // Outer blade glow
  ctx.shadowColor = '#00ffff';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < points.length; i++) {
    const p1 = points[i - 1];
    const p2 = points[i];
    const progress = i / points.length;
    const width = progress * 14;

    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.strokeStyle = `rgba(255, 255, 255, ${progress * 0.95})`;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  // Inner core bright white
  ctx.shadowBlur = 4;
  for (let i = 1; i < points.length; i++) {
    const p1 = points[i - 1];
    const p2 = points[i];
    const progress = i / points.length;
    const width = progress * 6;

    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.strokeStyle = '#ffffff';
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  ctx.restore();
}
