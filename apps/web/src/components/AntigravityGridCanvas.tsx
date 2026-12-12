"use client";

import { useEffect, useRef, useState } from "react";
import { useBlackstartTheme, type BlackstartTheme } from "@/lib/theme";

interface LatticeNode {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  isSubstation: boolean;
}

interface RipplePing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface NodeSprites {
  standard: HTMLCanvasElement;
  energized: HTMLCanvasElement;
  substation: HTMLCanvasElement;
  secondary: HTMLCanvasElement;
  size: number;
}

interface MeshPalette {
  ambientInner: string;
  ambientInnerBackdrop: string;
  ambientOuter: string;
  cursorAura: (alpha: number) => string;
  primaryStatic: string;
  primaryIdle: string;
  primaryActive: (alpha: number) => string;
  secondaryStatic: string;
  secondaryIdle: string;
  secondaryActive: (alpha: number) => string;
  diagonalIdle: string;
  diagonalActive: (alpha: number) => string;
  ripple: (alpha: number) => string;
  nodeStandard: string;
  nodeEnergizedStroke: string;
  nodeEnergizedFill: string;
  nodeSubstationStroke: string;
  nodeSubstationFill: string;
  nodeSecondaryStroke: string;
}

function getMeshPalette(theme: BlackstartTheme): MeshPalette {
  if (theme === "dark") {
    return {
      ambientInner: "rgba(44, 169, 225, 0.05)",
      ambientInnerBackdrop: "rgba(44, 169, 225, 0.032)",
      ambientOuter: "rgba(5, 5, 5, 0)",
      cursorAura: (alpha) => `rgba(44, 169, 225, ${alpha.toFixed(3)})`,
      primaryStatic: "rgba(44, 169, 225, 0.24)",
      primaryIdle: "rgba(148, 163, 184, 0.24)",
      primaryActive: (alpha) => `rgba(44, 169, 225, ${alpha.toFixed(3)})`,
      secondaryStatic: "rgba(122, 162, 212, 0.14)",
      secondaryIdle: "rgba(122, 162, 212, 0.16)",
      secondaryActive: (alpha) => `rgba(88, 196, 246, ${alpha.toFixed(3)})`,
      diagonalIdle: "rgba(122, 162, 212, 0.09)",
      diagonalActive: (alpha) => `rgba(88, 196, 246, ${alpha.toFixed(3)})`,
      ripple: (alpha) => `rgba(44, 169, 225, ${alpha.toFixed(3)})`,
      nodeStandard: "rgba(154, 166, 180, 0.42)",
      nodeEnergizedStroke: "rgba(44, 169, 225, 0.50)",
      nodeEnergizedFill: "#2CA9E1",
      nodeSubstationStroke: "rgba(35, 193, 132, 0.55)",
      nodeSubstationFill: "#23C184",
      nodeSecondaryStroke: "rgba(122, 162, 212, 0.34)",
    };
  }

  return {
    ambientInner: "rgba(0, 108, 168, 0.04)",
    ambientInnerBackdrop: "rgba(0, 108, 168, 0.025)",
    ambientOuter: "rgba(255, 255, 255, 0)",
    cursorAura: (alpha) => `rgba(0, 108, 168, ${alpha.toFixed(3)})`,
    primaryStatic: "rgba(0, 108, 168, 0.22)",
    primaryIdle: "rgba(148, 163, 184, 0.30)",
    primaryActive: (alpha) => `rgba(0, 108, 168, ${alpha.toFixed(3)})`,
    secondaryStatic: "rgba(59, 91, 138, 0.14)",
    secondaryIdle: "rgba(59, 91, 138, 0.15)",
    secondaryActive: (alpha) => `rgba(0, 108, 168, ${alpha.toFixed(3)})`,
    diagonalIdle: "rgba(59, 91, 138, 0.08)",
    diagonalActive: (alpha) => `rgba(0, 108, 168, ${alpha.toFixed(3)})`,
    ripple: (alpha) => `rgba(0, 108, 168, ${alpha.toFixed(3)})`,
    nodeStandard: "rgba(82, 96, 109, 0.38)",
    nodeEnergizedStroke: "rgba(0, 108, 168, 0.36)",
    nodeEnergizedFill: "#006CA8",
    nodeSubstationStroke: "rgba(15, 123, 79, 0.45)",
    nodeSubstationFill: "#0F7B4F",
    nodeSecondaryStroke: "rgba(59, 91, 138, 0.30)",
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makeNodeSprite(
  size: number,
  dpr: number,
  drawFn: (ctx: CanvasRenderingContext2D, center: number) => void,
): HTMLCanvasElement {
  const offscreen = document.createElement("canvas");
  offscreen.width = Math.round(size * dpr);
  offscreen.height = Math.round(size * dpr);
  const ctx = offscreen.getContext("2d");
  if (ctx === null) {
    return offscreen;
  }

  ctx.scale(dpr, dpr);
  drawFn(ctx, size / 2);

  return offscreen;
}

function buildSprites(dpr: number, palette: MeshPalette): NodeSprites {
  const size = 16;
  return {
    standard: makeNodeSprite(size, dpr, (ctx, center) => {
      ctx.fillStyle = palette.nodeStandard;
      ctx.fillRect(center - 1.25, center - 1.25, 2.5, 2.5);
    }),
    energized: makeNodeSprite(size, dpr, (ctx, center) => {
      ctx.strokeStyle = palette.nodeEnergizedStroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(center - 4, center - 4, 8, 8);
      ctx.fillStyle = palette.nodeEnergizedFill;
      ctx.fillRect(center - 1.75, center - 1.75, 3.5, 3.5);
    }),
    substation: makeNodeSprite(size, dpr, (ctx, center) => {
      ctx.strokeStyle = palette.nodeSubstationStroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(center - 4, center - 4, 8, 8);
      ctx.fillStyle = palette.nodeSubstationFill;
      ctx.fillRect(center - 1.75, center - 1.75, 3.5, 3.5);
    }),
    secondary: makeNodeSprite(size, dpr, (ctx, center) => {
      ctx.strokeStyle = palette.nodeSecondaryStroke;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(center - 3, center);
      ctx.lineTo(center + 3, center);
      ctx.moveTo(center, center - 3);
      ctx.lineTo(center, center + 3);
      ctx.stroke();
    }),
    size,
  };
}

function buildLattice(
  width: number,
  height: number,
  spacing: number,
  offsetX = 0,
  offsetY = 0,
  markSubstations = true,
): {
  nodes: LatticeNode[];
  cols: number;
  rows: number;
} {
  const cols = Math.max(4, Math.floor(width / spacing) + 3);
  const rows = Math.max(4, Math.floor(height / spacing) + 3);
  const startX = (width - (cols - 1) * spacing) / 2 + offsetX;
  const startY = (height - (rows - 1) * spacing) / 2 + offsetY;

  const nodes: LatticeNode[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const homeX = startX + c * spacing;
      const homeY = startY + r * spacing;
      nodes.push({
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        phase: (r * 0.55 + c * 0.33) % (Math.PI * 2),
        isSubstation: markSubstations && r % 3 === 1 && c % 4 === 2,
      });
    }
  }

  return { nodes, cols, rows };
}

export interface AntigravityGridCanvasProps {
  mode?: "hero" | "backdrop";
  showControls?: boolean;
}

export function AntigravityGridCanvas({
  mode = "backdrop",
  showControls = true,
}: AntigravityGridCanvasProps) {
  const { theme } = useBlackstartTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isUserPaused, setIsUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const userPausedRef = useRef(false);
  const themeRef = useRef<BlackstartTheme>(theme);
  const refreshThemePaintRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    userPausedRef.current = isUserPaused;
  }, [isUserPaused]);

  useEffect(() => {
    themeRef.current = theme;
    refreshThemePaintRef.current?.();
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (container === null || canvas === null) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isReduced = motionQuery.matches;

    let width = Math.max(320, container.clientWidth);
    let height = Math.max(240, container.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let primaryLattice = buildLattice(width, height, 54, 0, 0, true);
    let secondaryLattice = buildLattice(width, height, 88, 28, 22, false);
    let sprites = buildSprites(dpr, getMeshPalette(themeRef.current));
    const ripples: RipplePing[] = [];

    // Raw & exponentially smoothed pointer kinematics for silky 60/120/144fps feel
    let rawPointerX = width * 0.5;
    let rawPointerY = height * 0.45;
    let smoothPointerX = width * 0.5;
    let smoothPointerY = height * 0.45;
    let pointerVelX = 0;
    let pointerVelY = 0;
    let pointerEnergy = 0;
    let pointerInside = false;

    let isViewportVisible = true;
    let isTabVisible = document.visibilityState === "visible";
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      primaryLattice = buildLattice(width, height, 54, 0, 0, true);
      secondaryLattice = buildLattice(width, height, 88, 28, 22, false);
      sprites = buildSprites(dpr, getMeshPalette(themeRef.current));
    };

    const draw = (staticFallback: boolean) => {
      const palette = getMeshPalette(themeRef.current);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Ambient drafting tint
      const baseGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.35,
        30,
        width * 0.5,
        height * 0.45,
        Math.max(width, height) * 0.8,
      );
      baseGlow.addColorStop(
        0,
        mode === "hero" ? palette.ambientInner : palette.ambientInnerBackdrop,
      );
      baseGlow.addColorStop(1, palette.ambientOuter);
      ctx.fillStyle = baseGlow;
      ctx.fillRect(0, 0, width, height);

      // Cursor proximity field
      if (!staticFallback && pointerEnergy > 0.01) {
        const cursorAura = ctx.createRadialGradient(
          smoothPointerX,
          smoothPointerY,
          0,
          smoothPointerX,
          smoothPointerY,
          240,
        );
        cursorAura.addColorStop(0, palette.cursorAura(0.075 * pointerEnergy));
        cursorAura.addColorStop(1, palette.ambientOuter);
        ctx.fillStyle = cursorAura;
        ctx.fillRect(0, 0, width, height);
      }

      const drawSegment = (
        a: LatticeNode,
        b: LatticeNode,
        influenceRadius: number,
        idleStroke: string,
        staticStroke: string,
        baseAlpha: number,
        boostAlpha: number,
        activeColorFn: (alpha: number) => string,
      ) => {
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        const dist =
          pointerEnergy > 0.01 ? Math.hypot(midX - smoothPointerX, midY - smoothPointerY) : Infinity;

        let stroke = staticFallback ? staticStroke : idleStroke;
        if (!staticFallback && dist < influenceRadius) {
          const falloff = smoothstep(influenceRadius, 0, dist) * pointerEnergy;
          stroke = activeColorFn(baseAlpha + falloff * boostAlpha);
        }

        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      };

      // --- Layer 1: Secondary Deep Offset Mesh (orthogonal + alternating diagonal struts) ---
      ctx.lineWidth = 0.7;
      for (let r = 0; r < secondaryLattice.rows; r += 1) {
        for (let c = 0; c < secondaryLattice.cols; c += 1) {
          const idx = r * secondaryLattice.cols + c;
          const node = secondaryLattice.nodes[idx];
          if (node === undefined) {
            continue;
          }
          if (c + 1 < secondaryLattice.cols) {
            const right = secondaryLattice.nodes[idx + 1];
            if (right !== undefined) {
              drawSegment(
                node,
                right,
                280,
                palette.secondaryIdle,
                palette.secondaryStatic,
                0.15,
                0.24,
                palette.secondaryActive,
              );
            }
          }
          if (r + 1 < secondaryLattice.rows) {
            const down = secondaryLattice.nodes[idx + secondaryLattice.cols];
            if (down !== undefined) {
              drawSegment(
                node,
                down,
                280,
                palette.secondaryIdle,
                palette.secondaryStatic,
                0.15,
                0.24,
                palette.secondaryActive,
              );
            }
          }
          if ((r + c) % 2 === 0 && c + 1 < secondaryLattice.cols && r + 1 < secondaryLattice.rows) {
            const diag = secondaryLattice.nodes[idx + secondaryLattice.cols + 1];
            if (diag !== undefined) {
              drawSegment(
                node,
                diag,
                260,
                palette.diagonalIdle,
                palette.diagonalIdle,
                0.09,
                0.18,
                palette.diagonalActive,
              );
            }
          }
        }
      }

      const half = sprites.size / 2;
      for (let i = 0; i < secondaryLattice.nodes.length; i += 1) {
        const node = secondaryLattice.nodes[i];
        if (node === undefined) {
          continue;
        }
        ctx.drawImage(sprites.secondary, node.x - half, node.y - half, sprites.size, sprites.size);
      }

      // --- Layer 2: Primary Foreground Mesh ---
      const primaryInfluenceRadius = 230;
      ctx.lineWidth = 0.9;
      for (let r = 0; r < primaryLattice.rows; r += 1) {
        for (let c = 0; c < primaryLattice.cols; c += 1) {
          const idx = r * primaryLattice.cols + c;
          const node = primaryLattice.nodes[idx];
          if (node === undefined) {
            continue;
          }
          if (c + 1 < primaryLattice.cols) {
            const right = primaryLattice.nodes[idx + 1];
            if (right !== undefined) {
              drawSegment(
                node,
                right,
                primaryInfluenceRadius,
                palette.primaryIdle,
                palette.primaryStatic,
                0.26,
                0.52,
                palette.primaryActive,
              );
            }
          }
          if (r + 1 < primaryLattice.rows) {
            const down = primaryLattice.nodes[idx + primaryLattice.cols];
            if (down !== undefined) {
              drawSegment(
                node,
                down,
                primaryInfluenceRadius,
                palette.primaryIdle,
                palette.primaryStatic,
                0.26,
                0.52,
                palette.primaryActive,
              );
            }
          }
        }
      }

      for (let i = 0; i < ripples.length; i += 1) {
        const ping = ripples[i];
        if (ping === undefined) {
          continue;
        }
        ctx.strokeStyle = palette.ripple(ping.alpha * 0.65);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(ping.x, ping.y, ping.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < primaryLattice.nodes.length; i += 1) {
        const node = primaryLattice.nodes[i];
        if (node === undefined) {
          continue;
        }
        const dist =
          pointerEnergy > 0.01 ? Math.hypot(node.x - smoothPointerX, node.y - smoothPointerY) : Infinity;
        const energized = !staticFallback && dist < primaryInfluenceRadius * 0.85 && pointerEnergy > 0.2;
        const sprite = node.isSubstation
          ? sprites.substation
          : energized
            ? sprites.energized
            : sprites.standard;

        ctx.drawImage(sprite, node.x - half, node.y - half, sprites.size, sprites.size);
      }

      ctx.restore();
    };

    const stepLatticeLayer = (
      nodes: LatticeNode[],
      dt: number,
      config: {
        waveFreqX: number;
        waveFreqY: number;
        waveAmp: number;
        phaseScale: number;
        influenceRadius: number;
        radialPush: number;
        wakeScale: number;
        rippleScale: number;
        stiffness: number;
        dampingRate: number;
      },
    ) => {
      const damping = Math.exp(-config.dampingRate * dt);
      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        if (node === undefined) {
          continue;
        }

        const wave = Math.sin(elapsed * config.waveFreqX + node.phase * config.phaseScale);
        const waveOrtho = Math.cos(elapsed * config.waveFreqY + node.phase * 1.15);
        let targetX = node.homeX + wave * config.waveAmp;
        let targetY = node.homeY + waveOrtho * config.waveAmp;

        if (pointerEnergy > 0.005) {
          const dx = node.homeX - smoothPointerX;
          const dy = node.homeY - smoothPointerY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.001 && dist < config.influenceRadius) {
            const falloff = smoothstep(config.influenceRadius, 0, dist) * pointerEnergy;
            const push = falloff * config.radialPush;
            const wakeX = Math.max(-14, Math.min(14, pointerVelX * config.wakeScale)) * falloff;
            const wakeY = Math.max(-14, Math.min(14, pointerVelY * config.wakeScale)) * falloff;
            targetX += (dx / dist) * push + wakeX;
            targetY += (dy / dist) * push + wakeY;
          }
        }

        for (let r = 0; r < ripples.length; r += 1) {
          const ping = ripples[r];
          if (ping === undefined) {
            continue;
          }
          const dx = node.homeX - ping.x;
          const dy = node.homeY - ping.y;
          const dist = Math.hypot(dx, dy);
          const ringDelta = Math.abs(dist - ping.radius);
          if (dist > 0.001 && ringDelta < 48) {
            const impulse = smoothstep(48, 0, ringDelta) * config.rippleScale * ping.alpha;
            targetX += (dx / dist) * impulse;
            targetY += (dy / dist) * impulse;
          }
        }

        const accelX = (targetX - node.x) * config.stiffness;
        const accelY = (targetY - node.y) * config.stiffness;
        node.vx = (node.vx + accelX * dt) * damping;
        node.vy = (node.vy + accelY * dt) * damping;
        node.x += node.vx * dt * 60 * 0.16 + node.vx * dt;
        node.y += node.vy * dt * 60 * 0.16 + node.vy * dt;
      }
    };

    const step = (dt: number) => {
      elapsed += dt;

      const pointerFollow = 1 - Math.exp(-14 * dt);
      const prevSmoothX = smoothPointerX;
      const prevSmoothY = smoothPointerY;

      smoothPointerX += (rawPointerX - smoothPointerX) * pointerFollow;
      smoothPointerY += (rawPointerY - smoothPointerY) * pointerFollow;

      const instVelX = (smoothPointerX - prevSmoothX) / dt;
      const instVelY = (smoothPointerY - prevSmoothY) / dt;
      const velBlend = 1 - Math.exp(-10 * dt);
      pointerVelX += (instVelX - pointerVelX) * velBlend;
      pointerVelY += (instVelY - pointerVelY) * velBlend;

      const targetEnergy = pointerInside ? 1 : 0;
      const energyRate = pointerInside ? 12 : 4.5;
      pointerEnergy += (targetEnergy - pointerEnergy) * (1 - Math.exp(-energyRate * dt));

      stepLatticeLayer(secondaryLattice.nodes, dt, {
        waveFreqX: -0.42,
        waveFreqY: -0.38,
        waveAmp: 3.0,
        phaseScale: 1.35,
        influenceRadius: 280,
        radialPush: 14,
        wakeScale: 0.006,
        rippleScale: 9,
        stiffness: 16,
        dampingRate: 5.4,
      });

      stepLatticeLayer(primaryLattice.nodes, dt, {
        waveFreqX: 0.72,
        waveFreqY: 0.64,
        waveAmp: 2.2,
        phaseScale: 1.0,
        influenceRadius: 230,
        radialPush: 28,
        wakeScale: 0.012,
        rippleScale: 16,
        stiffness: 28,
        dampingRate: 6.8,
      });

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const ping = ripples[i];
        if (ping === undefined) {
          continue;
        }
        ping.radius += 240 * dt;
        ping.alpha = Math.max(0, 1 - ping.radius / ping.maxRadius);
        if (ping.radius >= ping.maxRadius) {
          ripples.splice(i, 1);
        }
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const resetLatticePositions = (nodes: LatticeNode[]) => {
      for (const node of nodes) {
        node.x = node.homeX;
        node.y = node.homeY;
        node.vx = 0;
        node.vy = 0;
      }
    };

    const syncLoopState = () => {
      if (isReduced) {
        stopLoop();
        resetLatticePositions(primaryLattice.nodes);
        resetLatticePositions(secondaryLattice.nodes);
        draw(true);
        return;
      }

      const active = isViewportVisible && isTabVisible && !userPausedRef.current;
      if (!active) {
        stopLoop();
        draw(false);
        return;
      }

      if (rafId === null) {
        lastTime = performance.now();
        const frame = (now: number) => {
          const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.033);
          lastTime = now;
          step(dt);
          draw(false);
          if (!isReduced && isViewportVisible && isTabVisible && !userPausedRef.current) {
            rafId = requestAnimationFrame(frame);
          } else {
            rafId = null;
          }
        };
        rafId = requestAnimationFrame(frame);
      }
    };

    refreshThemePaintRef.current = () => {
      sprites = buildSprites(dpr, getMeshPalette(themeRef.current));
      draw(isReduced);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const relX = event.clientX - rect.left;
      const relY = event.clientY - rect.top;
      if (relX >= -40 && relX <= rect.width + 40 && relY >= -40 && relY <= rect.height + 40) {
        rawPointerX = relX;
        rawPointerY = relY;
        pointerInside = true;
      } else {
        pointerInside = false;
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (isReduced || userPausedRef.current) {
        return;
      }
      const rect = container.getBoundingClientRect();
      const relX = event.clientX - rect.left;
      const relY = event.clientY - rect.top;
      if (relX >= 0 && relX <= rect.width && relY >= 0 && relY <= rect.height) {
        ripples.push({ x: relX, y: relY, radius: 4, maxRadius: 270, alpha: 0.7 });
      }
    };

    const onVisibility = () => {
      isTabVisible = document.visibilityState === "visible";
      syncLoopState();
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      isReduced = event.matches;
      setReducedMotion(isReduced);
      syncLoopState();
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry !== undefined) {
          isViewportVisible = entry.isIntersecting;
          syncLoopState();
        }
      },
      { threshold: 0.01 },
    );

    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw(isReduced);
    });

    const initReducedTimer = window.setTimeout(() => {
      setReducedMotion(isReduced);
    }, 0);

    resize();
    intersectionObserver.observe(container);
    resizeObserver.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);
    syncLoopState();

    return () => {
      refreshThemePaintRef.current = null;
      window.clearTimeout(initReducedTimer);
      stopLoop();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [isUserPaused, mode]);

  return (
    <>
      <div
        ref={containerRef}
        className={
          mode === "backdrop"
            ? "pointer-events-none fixed inset-0 z-0 overflow-hidden print:hidden"
            : "pointer-events-none absolute inset-0 z-0 overflow-hidden print:hidden"
        }
      >
        <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      </div>
      {showControls && !reducedMotion && (
        <div
          className={
            mode === "backdrop"
              ? "fixed right-4 bottom-4 z-40 print:hidden"
              : "pointer-events-auto absolute top-3 right-3 z-20 print:hidden"
          }
        >
          <button
            type="button"
            aria-pressed={isUserPaused}
            onClick={() => setIsUserPaused((prev) => !prev)}
            className="border border-border-strong bg-panel/95 px-3 py-1.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-cyan-live hover:text-cyan-live"
          >
            {isUserPaused ? "Resume mesh" : "Pause mesh"}
          </button>
        </div>
      )}
    </>
  );
}
