'use client';

import React, { useEffect, useRef } from 'react';

interface MatrixRainProps {
  bright?: boolean;
  opacity?: number;
}

const MatrixRain: React.FC<MatrixRainProps> = ({ bright = false, opacity }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars =
      'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン' +
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>[]{}|/\\';

    const fontSize = 16;
    let drops: number[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.floor(canvas.width / fontSize);
      drops = Array(count).fill(1).map(() => Math.random() * -100);
    };

    resize();
    window.addEventListener('resize', resize);

    let animId: number;
    let lastTime = 0;
    const frameInterval = 50;

    const draw = (timestamp: number) => {
      if (timestamp - lastTime < frameInterval) {
        animId = requestAnimationFrame(draw);
        return;
      }
      lastTime = timestamp;

      // Fade trail
      ctx.fillStyle = bright
        ? 'rgba(248, 250, 252, 0.08)' // light wash for bright theme
        : 'rgba(0, 0, 0, 0.05)';       // dark wash for dark theme
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < drops.length; i++) {
        const char = chars[Math.floor(Math.random() * chars.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Leading char is bright white/dark
        if (drops[i] * fontSize > 0 && Math.random() > 0.95) {
          ctx.fillStyle = bright ? '#000000' : '#ffffff';
        } else if (bright) {
          const b = Math.floor(Math.random() * 55) + 180;
          ctx.fillStyle = `rgba(6, 38, ${b}, 0.8)`;
        } else {
          const blue = Math.floor(Math.random() * 80) + 175;
          ctx.fillStyle = `rgba(0, ${Math.floor(blue * 0.8)}, ${blue}, 0.9)`;
        }

        ctx.font = `${fontSize}px 'Courier New', monospace`;
        ctx.fillText(char, x, y);

        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 0.25;
      }

      animId = requestAnimationFrame(draw);
    };

    draw(0);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [bright]); // re-run when theme changes

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        opacity: opacity ?? (bright ? 0.35 : 0.85),
        transition: 'opacity 0.4s ease',
      }}
    />
  );
};

export default MatrixRain;
