import { useContext, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { MotionContext, preferLowerFrameRate } from './motion';
import type { createRave } from './rave/raveScene';

export default function Artwork({ onToggle }: { onToggle: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const input = useRef({ x: 0, y: 0, turn: 0, tap: -1000, side: 0 });
  const nod = useRef<Animation | undefined>(undefined);
  const drag = useRef<{ pointer: number; start: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const playing = useContext(MotionContext);

  useEffect(() => {
    const poster = posterRef.current;
    return () => {
      nod.current?.cancel();
      poster?.style.removeProperty('rotate');
      input.current = { x: 0, y: 0, turn: 0, tap: -1000, side: 0 };
      drag.current = null;
    };
  }, [playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !playing) return;
    let scene: ReturnType<typeof createRave> | undefined;
    let visible = false;
    let disposed = false;
    let loading = false;
    const frame = { width: 0, height: 0, time: 0, x: 0, y: 0, scroll: 0, turn: 0, reaction: 0 };
    let lastTime = 0;
    let request = 0;
    const limitIdleFrames = preferLowerFrameRate();
    let nextFrame = 0;
    function draw(now: number) {
      if (!canvas || !scene || !visible || disposed) return;
      const { x, y, turn, tap, side } = input.current;
      const idle = !drag.current && now - tap > 560;
      if (limitIdleFrames && idle) {
        if (now < nextFrame - 1) {
          request = requestAnimationFrame(draw);
          return;
        }
        nextFrame = Math.max(now, nextFrame) + 1000 / 30;
      } else {
        nextFrame = now;
      }
      const { width, height, top } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      if (width !== frame.width || height !== frame.height) {
        frame.width = width;
        frame.height = height;
        scene.resize(width, height);
      }
      frame.scroll = Math.min(1, Math.max(0, -top / height));
      const delta = Math.min((now - lastTime) / 1000, .06);
      frame.time += delta;
      lastTime = now;
      const follow = 1 - .92 ** (delta * 60);
      frame.x += (x - frame.x) * follow;
      frame.y += (y - frame.y) * follow;
      frame.reaction = Math.max(0, Math.min(1, (now - tap) / 560));
      const glance = side * Math.sin(frame.reaction * Math.PI);
      frame.turn += (turn + glance - frame.turn) * (1 - .84 ** (delta * 60));
      scene.render(frame);
      canvas.classList.add('live');
      request = requestAnimationFrame(draw);
    }
    function stop() {
      cancelAnimationFrame(request);
      canvas?.classList.remove('live');
    }
    async function start() {
      if (!canvas || !visible || loading || disposed) return;
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context || context.isContextLost()) return;
      if (!scene) {
        loading = true;
        try {
          const { createRave } = await import('./rave/raveScene');
          if (!visible || disposed || context.isContextLost()) return;
          scene = createRave(canvas, context);
        } catch (error) {
          console.warn('Cannot start WebGL. Using the animated preview.', error);
          return;
        } finally {
          loading = false;
        }
      }
      request = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(request);
      if (visible) void start();
    });
    observer.observe(canvas);
    canvas.addEventListener('webglcontextlost', stop);
    canvas.addEventListener('webglcontextrestored', start);
    return () => {
      disposed = true;
      stop();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', stop);
      canvas.removeEventListener('webglcontextrestored', start);
      scene?.dispose();
    };
  }, [playing]);

  function turnHead(value: number) {
    const turn = Math.max(-1, Math.min(1, value));
    input.current.turn = turn;
    if (posterRef.current) posterRef.current.style.rotate = `${turn * 9}deg`;
  }

  function point(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) * 2 / bounds.width - 1));
    input.current.y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) * 2 / bounds.height - 1));
    if (drag.current?.pointer === event.pointerId) {
      const distance = event.clientX - drag.current.start;
      if (Math.abs(distance) > 5) drag.current.moved = true;
      if (drag.current.moved) turnHead(distance / (bounds.width * .45));
    }
  }

  function release() {
    suppressClick.current = drag.current?.moved ?? false;
    drag.current = null;
    turnHead(0);
    input.current.x = 0;
    input.current.y = 0;
  }

  function reactToTap(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail > 0 && suppressClick.current) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const offset = event.detail === 0 ? 0 : (event.clientX - left) / width - .5;
    const side = Math.abs(offset) < .23 ? 0 : Math.sign(offset) * .8;
    input.current.side = side;
    input.current.tap = performance.now();
    if (!canvasRef.current?.classList.contains('live')) {
      nod.current?.cancel();
      nod.current = posterRef.current?.animate([{ rotate: '0deg' }, { rotate: `${side ? side * 12 : -6}deg`, translate: '0 3%' }, { rotate: '0deg' }],
        { duration: 450, easing: 'ease-in-out' });
    }
  }

  return (
    <div className="artwork" data-playing={playing}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <img ref={posterRef} src="/rave.webp" alt="" fetchPriority="high" />
      {playing && (
        <button
          type="button"
          className="art-handle"
          aria-label="Tap to nod / Drag to turn"
          aria-describedby="turn-hint"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            nod.current?.cancel();
            input.current.side = 0;
            suppressClick.current = false;
            drag.current = { pointer: event.pointerId, start: event.clientX, moved: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={point}
          onLostPointerCapture={event => {
            if (drag.current?.pointer === event.pointerId) release();
          }}
          onPointerLeave={() => {
            if (!drag.current) {
              input.current.x = 0;
              input.current.y = 0;
            }
          }}
          onClick={reactToTap}
          onKeyDown={event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            turnHead(event.key === 'ArrowLeft' ? -.75 : .75);
          }}
          onKeyUp={event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') turnHead(0);
          }}
          onBlur={release}
        >
          <span className="rv-label" aria-hidden="true">Tap to nod / Drag to turn</span>
        </button>
      )}
      <span id="turn-hint" hidden>Tap either earcup or use the left and right arrow keys to turn the character.</span>
      <button type="button" className="art-motion" onClick={onToggle}
        aria-label={playing ? 'Pause animation' : 'Play animation'}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={playing ? 'M3 2h4v12H3zM10 2h4v12h-4z' : 'M3 1l12 7-12 7z'} />
        </svg>
      </button>
    </div>
  );
}
