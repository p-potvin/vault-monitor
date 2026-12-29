import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { DotEngine, LABEL_DELAY_MS } from './engine';
import type { ChapterId, StoryModel } from './model';
import type { Hit, Shape, StoryWords } from './shapes';

/** The dots, with the words of the chapter they are in. */
export function DotStage({ model, chapter, words, alt }: { model: StoryModel; chapter: ChapterId; words: StoryWords; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<DotEngine | null>(null);
  const shown = useRef<StoryWords | null>(null);
  const [scene, setScene] = useState<{ shape: Shape; moves: boolean; id: number } | null>(null);
  const [tip, setTip] = useState<{ hit: Hit; x: number; y: number } | null>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const dots = engine.current = new DotEngine(canvas.current!, model);
    shown.current = null;
    const measure = () => { if (dots.resize()) { shown.current = null; setSize((n) => n + 1); } };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas.current!);
    return () => { observer.disconnect(); dots.destroy(); engine.current = null; };
  }, [model]);

  useEffect(() => {
    const dots = engine.current;
    if (!dots?.width) return;
    // Only a change of chapter moves the dots: a new size or language puts them in place.
    const next = dots.show(chapter, words, shown.current !== words);
    shown.current = words;
    setTip(null);
    setScene((before) => ({ ...next, id: (before?.id ?? 0) + 1 }));
  }, [chapter, words, size]);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The shell is zoomed: a pointer comes in screen pixels, the drawing is in the canvas's own.
    const zoom = box.width / event.currentTarget.clientWidth || 1;
    const x = (event.clientX - box.left) / zoom, y = (event.clientY - box.top) / zoom;
    const hit = engine.current?.point(x, y) ?? null;
    setTip(hit && { hit, x, y });
  };
  const leave = () => { engine.current?.leave(); setTip(null); };

  const tipStyle = useMemo(() => {
    const dots = engine.current;
    if (!tip || !dots) return undefined;
    const right = tip.x > dots.width - 260, low = tip.y > dots.height - 120;
    return { left: tip.x, top: tip.y, transform: `translate(${right ? 'calc(-100% - 14px)' : '14px'}, ${low ? 'calc(-100% - 10px)' : '14px'})` };
  }, [tip]);

  return (
    <div className="story-stage" role="img" aria-label={alt}>
      <canvas ref={canvas} onPointerMove={point} onPointerDown={point} onPointerLeave={leave} />
      {scene ? (
        <svg key={scene.id} className={scene.moves ? 'story-words story-words-late' : 'story-words'} style={{ animationDelay: `${LABEL_DELAY_MS}ms` }} aria-hidden="true">
          {scene.shape.outlines.map((line) => <path key={line.tone} className={`story-${line.tone}`} d={line.d} transform={`translate(${line.x},${line.y})`} />)}
          {scene.shape.labels.map((label, i) => <text key={i} x={label.x} y={label.y} textAnchor={label.anchor ?? 'middle'} className={label.tone && `story-label-${label.tone}`}>{label.text}</text>)}
        </svg>
      ) : null}
      {tip ? <div className="story-tip" style={tipStyle}><strong>{tip.hit.title}</strong>{tip.hit.text}</div> : null}
    </div>
  );
}
