import React, { useEffect, useRef } from 'react';

export type BattleVfxKind =
  | 'pet_normal'
  | 'pet_crit'
  | 'pet_special'
  | 'pet_aoe'
  | 'boss_hit'
  | 'boss_ult'
  | 'poison'
  | 'heal'
  | 'divine_rainbow_beam';

export interface BattleVfxBurst {
  id: string;
  kind: BattleVfxKind;
  createdAt: number;
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
  glow: string;
  shape: 'circle' | 'shard' | 'spark';
  rotation: number;
  spin: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  lineWidth: number;
  alpha: number;
  color: string;
  glow: string;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  alpha: number;
  decay: number;
  color: string;
  coreColor: string;
}

interface BattleVfxCanvasProps {
  bursts: BattleVfxBurst[];
}

export const BattleVfxCanvas: React.FC<BattleVfxCanvasProps> = ({ bursts }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const beamsRef = useRef<LaserBeam[]>([]);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number | null>(null);

  const ensureLoopRunning = () => {
    if (rafRef.current !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.globalCompositeOperation = 'lighter';

      // 1. Render & update laser beams
      const nextBeams: LaserBeam[] = [];
      for (const b of beamsRef.current) {
        b.alpha -= b.decay;
        if (b.alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, b.alpha);
        ctx.lineCap = 'round';
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.shadowBlur = 6;
        ctx.strokeStyle = b.coreColor;
        ctx.lineWidth = Math.max(1.5, b.width * 0.36);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();

        nextBeams.push(b);
      }
      beamsRef.current = nextBeams;

      // 2. Render & update shockwave rings
      const nextShockwaves: Shockwave[] = [];
      for (const sw of shockwavesRef.current) {
        sw.radius += (sw.maxRadius - sw.radius) * 0.16 + 2.5;
        sw.alpha *= 0.89;
        if (sw.alpha <= 0.02 || sw.radius >= sw.maxRadius) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.glow;
        ctx.shadowBlur = 16;
        ctx.lineWidth = Math.max(1, sw.lineWidth * sw.alpha);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        nextShockwaves.push(sw);
      }
      shockwavesRef.current = nextShockwaves;

      // 3. Render & update particle explosions & sparks
      const nextParticles: Particle[] = [];
      for (const p of particlesRef.current) {
        p.prevX = p.x;
        p.prevY = p.y;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.09;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.spin;
        p.alpha -= p.decay;
        if (p.alpha <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 10;

        if (p.shape === 'spark') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.radius);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.prevX - p.vx * 1.1, p.prevY - p.vy * 1.1);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.shape === 'shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.5);
          ctx.lineTo(p.radius * 0.9, 0);
          ctx.lineTo(0, p.radius * 1.5);
          ctx.lineTo(-p.radius * 0.9, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;
      ctx.restore();

      if (
        beamsRef.current.length > 0 ||
        shockwavesRef.current.length > 0 ||
        particlesRef.current.length > 0
      ) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 640;
    const h = rect.height || 300;
    const isNarrow = w < 640;

    const teamX = isNarrow ? w * 0.5 : w * 0.25;
    const teamY = isNarrow ? h * 0.34 : h * 0.52;
    const bossX = isNarrow ? w * 0.5 : w * 0.77;
    const bossY = isNarrow ? h * 0.74 : h * 0.56;
    const midX = (teamX + bossX) * 0.5;
    const midY = (teamY + bossY) * 0.5;

    let spawnedAny = false;
    const currentIds = new Set(bursts.map((b) => b.id));
    for (const seenId of processedIdsRef.current) {
      if (!currentIds.has(seenId)) {
        processedIdsRef.current.delete(seenId);
      }
    }

    for (const burst of bursts) {
      if (processedIdsRef.current.has(burst.id)) continue;
      processedIdsRef.current.add(burst.id);
      spawnedAny = true;

      const addParticles = (
        cx: number,
        cy: number,
        count: number,
        colors: string[],
        minSpeed: number,
        maxSpeed: number,
        shapes: Particle['shape'][] = ['spark', 'circle', 'shard']
      ) => {
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
          const color = colors[Math.floor(Math.random() * colors.length)];
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 18,
            y: cy + (Math.random() - 0.5) * 18,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            radius: 1.8 + Math.random() * 3.4,
            alpha: 0.95,
            decay: 0.02 + Math.random() * 0.024,
            color,
            glow: color,
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.25,
          });
        }
      };

      if (burst.kind === 'pet_normal') {
        beamsRef.current.push({
          x1: teamX,
          y1: teamY + (Math.random() - 0.5) * 26,
          x2: bossX,
          y2: bossY + (Math.random() - 0.5) * 20,
          width: 7,
          alpha: 0.95,
          decay: 0.085,
          color: '#38BDF8',
          coreColor: '#FFFFFF',
        });
        shockwavesRef.current.push({
          x: bossX,
          y: bossY,
          radius: 10,
          maxRadius: 85,
          lineWidth: 5,
          alpha: 0.95,
          color: '#7DD3FC',
          glow: '#38BDF8',
        });
        addParticles(bossX, bossY, 26, ['#FFFFFF', '#38BDF8', '#BAE6FD', '#FDE047'], 2.5, 9.5);
      } else if (burst.kind === 'pet_crit' || burst.kind === 'pet_special') {
        const beamCount = burst.kind === 'pet_special' ? 3 : 2;
        const beamColors = ['#FACC15', '#FB923C', '#E879F9'];
        for (let b = 0; b < beamCount; b++) {
          beamsRef.current.push({
            x1: teamX + (Math.random() - 0.5) * 20,
            y1: teamY + (b - 1) * 22,
            x2: bossX,
            y2: bossY + (b - 1) * 14,
            width: burst.kind === 'pet_special' ? 14 : 11,
            alpha: 1,
            decay: 0.065,
            color: beamColors[b % beamColors.length],
            coreColor: '#FFFBEB',
          });
        }
        shockwavesRef.current.push(
          {
            x: bossX,
            y: bossY,
            radius: 12,
            maxRadius: 155,
            lineWidth: 8,
            alpha: 1,
            color: '#FDE047',
            glow: '#F59E0B',
          },
          {
            x: midX,
            y: midY,
            radius: 8,
            maxRadius: 95,
            lineWidth: 5,
            alpha: 0.8,
            color: '#FB923C',
            glow: '#F59E0B',
          }
        );
        addParticles(
          bossX,
          bossY,
          52,
          ['#FDE047', '#F59E0B', '#FFFFFF', '#FB7185', '#F472B6'],
          3.2,
          13.5
        );
        addParticles(midX, midY, 18, ['#FEF08A', '#F97316', '#FFFFFF'], 2, 7.5, ['spark']);
      } else if (burst.kind === 'pet_aoe') {
        const waveColors = ['#FACC15', '#A855F7', '#38BDF8', '#FB7185'];
        for (let wIdx = 0; wIdx < 4; wIdx++) {
          const targetX = bossX + (Math.random() - 0.5) * 90;
          const targetY = h * (0.28 + wIdx * 0.16);
          beamsRef.current.push({
            x1: teamX,
            y1: teamY + (wIdx - 1.5) * 16,
            x2: targetX,
            y2: targetY,
            width: 11,
            alpha: 1,
            decay: 0.06,
            color: waveColors[wIdx % waveColors.length],
            coreColor: '#FFFFFF',
          });
          shockwavesRef.current.push({
            x: targetX,
            y: targetY,
            radius: 10,
            maxRadius: 110,
            lineWidth: 6,
            alpha: 0.95,
            color: waveColors[wIdx % waveColors.length],
            glow: '#F59E0B',
          });
          addParticles(
            targetX,
            targetY,
            22,
            ['#FDE047', '#C084FC', '#38BDF8', '#FFFFFF', '#FB7185'],
            2.6,
            11.5
          );
        }
      } else if (burst.kind === 'boss_hit') {
        beamsRef.current.push({
          x1: bossX,
          y1: bossY,
          x2: teamX,
          y2: teamY + (Math.random() - 0.5) * 24,
          width: 9,
          alpha: 0.95,
          decay: 0.08,
          color: '#EF4444',
          coreColor: '#FECACA',
        });
        shockwavesRef.current.push({
          x: teamX,
          y: teamY,
          radius: 10,
          maxRadius: 95,
          lineWidth: 6,
          alpha: 0.95,
          color: '#F87171',
          glow: '#DC2626',
        });
        addParticles(teamX, teamY, 30, ['#EF4444', '#FB923C', '#FCA5A5', '#FFFFFF'], 2.5, 9.5);
      } else if (burst.kind === 'boss_ult') {
        for (let b = 0; b < 3; b++) {
          beamsRef.current.push({
            x1: bossX,
            y1: bossY + (b - 1) * 18,
            x2: teamX,
            y2: teamY + (b - 1) * 28,
            width: 15,
            alpha: 1,
            decay: 0.055,
            color: b === 1 ? '#DC2626' : '#C026D3',
            coreColor: '#FEF08A',
          });
        }
        shockwavesRef.current.push(
          {
            x: teamX,
            y: teamY,
            radius: 14,
            maxRadius: 170,
            lineWidth: 9,
            alpha: 1,
            color: '#F43F5E',
            glow: '#DC2626',
          },
          {
            x: midX,
            y: midY,
            radius: 10,
            maxRadius: 130,
            lineWidth: 6,
            alpha: 0.9,
            color: '#D946EF',
            glow: '#9333EA',
          }
        );
        addParticles(
          teamX,
          teamY,
          56,
          ['#EF4444', '#F43F5E', '#D946EF', '#FACC15', '#FFFFFF'],
          3.2,
          13
        );
        addParticles(midX, midY, 24, ['#F43F5E', '#E879F9', '#FDE047'], 2.2, 8.5, ['spark', 'shard']);
      } else if (burst.kind === 'poison') {
        shockwavesRef.current.push({
          x: teamX,
          y: teamY,
          radius: 10,
          maxRadius: 110,
          lineWidth: 5,
          alpha: 0.9,
          color: '#C084FC',
          glow: '#9333EA',
        });
        addParticles(teamX, teamY, 26, ['#A855F7', '#C084FC', '#E879F9', '#4ADE80'], 1.8, 7.5);
      } else if (burst.kind === 'heal') {
        shockwavesRef.current.push({
          x: teamX,
          y: teamY,
          radius: 10,
          maxRadius: 100,
          lineWidth: 5,
          alpha: 0.9,
          color: '#34D399',
          glow: '#10B981',
        });
        addParticles(teamX, teamY, 24, ['#34D399', '#6EE7B7', '#FEF08A', '#FFFFFF'], 1.6, 6.5, [
          'circle',
          'shard',
        ]);
      } else if (burst.kind === 'divine_rainbow_beam') {
        const rainbowColors = [
          '#FDE047',
          '#FB7185',
          '#C084FC',
          '#38BDF8',
          '#34D399',
          '#F97316',
        ];
        for (let r = 0; r < rainbowColors.length; r++) {
          beamsRef.current.push({
            x1: Math.max(12, teamX - 40),
            y1: teamY + (r - 2.5) * 14,
            x2: bossX + 18,
            y2: bossY + (r - 2.5) * 10,
            width: r === 0 ? 24 : 15,
            alpha: 1,
            decay: 0.032,
            color: rainbowColors[r],
            coreColor: '#FFFFFF',
          });
        }
        shockwavesRef.current.push(
          {
            x: bossX,
            y: bossY,
            radius: 16,
            maxRadius: 230,
            lineWidth: 12,
            alpha: 1,
            color: '#FDE047',
            glow: '#F59E0B',
          },
          {
            x: bossX,
            y: bossY,
            radius: 10,
            maxRadius: 175,
            lineWidth: 8,
            alpha: 0.95,
            color: '#E879F9',
            glow: '#EC4899',
          },
          {
            x: midX,
            y: midY,
            radius: 10,
            maxRadius: 150,
            lineWidth: 7,
            alpha: 0.9,
            color: '#38BDF8',
            glow: '#38BDF8',
          }
        );
        addParticles(
          bossX,
          bossY,
          95,
          ['#FDE047', '#FFFFFF', '#FB7185', '#C084FC', '#38BDF8', '#34D399'],
          3.8,
          16.5,
          ['spark', 'shard', 'circle']
        );
        addParticles(
          midX,
          midY,
          36,
          ['#FEF08A', '#F472B6', '#38BDF8', '#FFFFFF'],
          2.4,
          10.5,
          ['spark', 'shard']
        );
      }
    }

    if (spawnedAny) {
      ensureLoopRunning();
    }
  }, [bursts]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
};
