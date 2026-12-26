import React, { useEffect, useRef } from 'react';
import { themeColor } from '../../../lib/themeColor';
import type { MousePathPoint } from '../types';

interface NaturalPathCanvasProps {
  points: MousePathPoint[];
  width?: number;
  height?: number;
  lang: 'en' | 'qc';
}

export const NaturalPathCanvas: React.FC<NaturalPathCanvasProps> = ({
  points,
  width = 380,
  height = 180,
  lang,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !points || points.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Coordinate normalization (assumes screen 1920x1080 approx, or bounding box)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const rangeX = Math.max(100, maxX - minX);
    const rangeY = Math.max(100, maxY - minY);
    const padding = 20;

    const scaleX = (width - padding * 2) / rangeX;
    const scaleY = (height - padding * 2) / rangeY;

    // Draw background subtle grid
    ctx.strokeStyle = themeColor('console-border');
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw trajectory line
    ctx.strokeStyle = themeColor('chart-1');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = themeColor('iris-glow');
    ctx.shadowBlur = 8;

    ctx.beginPath();
    points.forEach((p, idx) => {
      const px = padding + (p.x - minX) * scaleX;
      const py = padding + (p.y - minY) * scaleY;
      if (idx === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw start and end dots
    if (points.length > 0) {
      // Start
      const startX = padding + (points[0].x - minX) * scaleX;
      const startY = padding + (points[0].y - minY) * scaleY;
      ctx.fillStyle = themeColor('signal-online');
      ctx.beginPath();
      ctx.arc(startX, startY, 4, 0, Math.PI * 2);
      ctx.fill();

      // End / Click target
      const endX = padding + (points[points.length - 1].x - minX) * scaleX;
      const endY = padding + (points[points.length - 1].y - minY) * scaleY;
      ctx.fillStyle = themeColor('chart-2');
      ctx.beginPath();
      ctx.arc(endX, endY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = themeColor('console-text-bright');
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [points, width, height]);

  return (
    <div className="relative rounded-lg bg-raised border border-line overflow-hidden">
      <canvas ref={canvasRef} width={width} height={height} className="w-full h-auto block" />
      <div className="absolute bottom-2 left-2 flex items-center gap-2 text-[9px] font-mono text-quiet bg-elevated px-2 py-0.5 rounded border border-line">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-online" />
          {lang === 'qc' ? 'Départ' : 'Start'}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-chart-2" />
          {lang === 'qc' ? 'Cible (Clic)' : 'Click Target'}
        </span>
        <span>· {points.length} {lang === 'qc' ? 'points 2D' : 'pts'}</span>
      </div>
    </div>
  );
};
