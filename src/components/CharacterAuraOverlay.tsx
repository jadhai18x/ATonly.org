import React from 'react';
import {
  COSMIC_TITLES,
  CharacterAuraId,
  CharacterConfig,
  CosmicTitleId,
} from '../types/game';
import { CharacterAvatar } from './CharacterArtwork';

interface CharacterWithCosmeticsProps {
  character: CharacterConfig;
  size?: number;
  equippedAura?: CharacterAuraId | null;
  equippedTitle?: CosmicTitleId | null;
  showNameplate?: boolean;
  className?: string;
}

export const CharacterNameplate: React.FC<{
  name: string;
  equippedTitle?: CosmicTitleId | null;
  compact?: boolean;
}> = ({ name, equippedTitle, compact = false }) => {
  const titleDef = equippedTitle ? COSMIC_TITLES[equippedTitle] ?? null : null;
  const displayName = (name || 'นักผจญภัย').trim() || 'นักผจญภัย';

  if (titleDef) {
    const isAdminTitle = titleDef.id === 'world_creator_admin';
    return (
      <div
        className={`pointer-events-none flex flex-col items-center whitespace-nowrap select-none ${
          compact ? 'gap-0' : 'gap-0.5'
        }`}
      >
        {isAdminTitle ? (
          <div className="rounded-lg bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-400 to-cyan-400 p-[1.5px] shadow-[0_0_20px_rgba(236,72,153,0.9)]">
            <div className="rounded-[6px] bg-[#0F172A]/95 px-2.5 py-0.5">
              <span
                className={`rainbow-cosmic-text block font-display font-extrabold tracking-wide ${
                  compact ? 'text-[9px] leading-tight' : 'text-[11px] leading-tight'
                }`}
              >
                {titleDef.tagTh}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-[#0F172A]/90 px-2 py-0.5 shadow-[0_0_14px_rgba(250,204,21,0.45)] border border-amber-300/60">
            <span
              className={`rainbow-cosmic-text block font-display font-extrabold tracking-wide ${
                compact ? 'text-[9px] leading-tight' : 'text-[11px] leading-tight'
              }`}
            >
              {titleDef.tagTh}
            </span>
          </div>
        )}
        <span
          className={`rainbow-cosmic-text font-display font-extrabold tracking-tight ${
            compact ? 'text-[10px] leading-tight' : 'text-xs leading-tight'
          }`}
          style={{
            WebkitTextStroke: '0.35px rgba(15, 23, 42, 0.55)',
          }}
        >
          {displayName}
        </span>
      </div>
    );
  }

  return (
    <div className="pointer-events-none flex flex-col items-center whitespace-nowrap select-none">
      <span
        className={`rounded-md bg-[#2B241D]/82 px-1.5 py-0.5 font-display font-bold text-[#FFFDF7] shadow-sm ${
          compact ? 'text-[9px] leading-tight' : 'text-[11px] leading-tight'
        }`}
      >
        {displayName}
      </span>
    </div>
  );
};

export const CharacterAuraBackLayer: React.FC<{
  auraId: CharacterAuraId;
  size: number;
}> = ({ auraId, size }) => {
  if (auraId === 'heavenly_wings') {
    const wingSpan = Math.round(size * 2.05);
    const wingHeight = Math.round(size * 1.42);
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[54%] flex items-center justify-center"
        style={{ width: wingSpan, height: wingHeight }}
      >
        <div
          className="absolute inset-2 rounded-full blur-md animate-aura-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.52) 0%, rgba(244,114,182,0.18) 55%, transparent 75%)',
          }}
        />
        <svg
          width={wingSpan}
          height={wingHeight}
          viewBox="0 0 200 140"
          fill="none"
          className="overflow-visible drop-shadow-[0_0_10px_rgba(253,224,71,0.85)]"
        >
          <defs>
            <linearGradient id="heavenWingGradL" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
            <linearGradient id="heavenWingGradR" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <g className="animate-wing-left">
            <path
              d="M92 74 C68 58 34 22 10 18 C16 38 26 48 44 56 C22 52 14 58 8 68 C26 74 42 74 58 76 C34 80 20 90 16 102 C38 102 64 94 92 84 Z"
              fill="url(#heavenWingGradL)"
              stroke="#FEF08A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M84 72 C62 60 40 38 24 32"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
          <g className="animate-wing-right">
            <path
              d="M108 74 C132 58 166 22 190 18 C184 38 174 48 156 56 C178 52 186 58 192 68 C174 74 158 74 142 76 C166 80 180 90 184 102 C162 102 136 94 108 84 Z"
              fill="url(#heavenWingGradR)"
              stroke="#FEF08A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M116 72 C138 60 160 38 176 32"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
        </svg>
      </div>
    );
  }

  if (auraId === 'solar_halo') {
    const haloSize = Math.round(size * 1.65);
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[52%] flex items-center justify-center"
        style={{ width: haloSize, height: haloSize }}
      >
        <div
          className="absolute inset-1 rounded-full blur-md animate-aura-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(251,146,60,0.48) 0%, rgba(250,204,21,0.22) 55%, transparent 74%)',
          }}
        />
        <svg
          width={haloSize}
          height={haloSize}
          viewBox="0 0 140 140"
          fill="none"
          className="animate-aura-spin drop-shadow-[0_0_10px_rgba(251,146,60,0.9)]"
        >
          <circle
            cx="70"
            cy="70"
            r="56"
            stroke="#FDE047"
            strokeWidth="3"
            strokeDasharray="10 6"
            opacity="0.9"
          />
          <circle
            cx="70"
            cy="70"
            r="46"
            stroke="#FB923C"
            strokeWidth="2"
            strokeDasharray="4 8"
          />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 70 70)`}>
              <path d="M70 4 L74 16 L66 16 Z" fill="#FDE047" />
              <circle cx="70" cy="14" r="2.6" fill="#FFFBEB" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // dark_lightning
  const vortexSize = Math.round(size * 1.72);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[50%] flex items-center justify-center"
      style={{ width: vortexSize, height: vortexSize }}
    >
      <div
        className="absolute inset-0 rounded-full blur-md animate-aura-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(147,51,234,0.55) 0%, rgba(15,23,42,0.48) 56%, transparent 78%)',
        }}
      />
      <svg
        width={vortexSize}
        height={vortexSize}
        viewBox="0 0 140 140"
        fill="none"
        className="animate-lightning-crack drop-shadow-[0_0_10px_rgba(192,132,252,0.95)]"
      >
        <path
          d="M36 18 L52 44 L40 50 L58 80"
          stroke="#E879F9"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M108 22 L90 48 L104 54 L84 86"
          stroke="#C084FC"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 86 L46 78 L42 94 L68 106"
          stroke="#A855F7"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M120 84 L96 76 L100 92 L74 106"
          stroke="#F43F5E"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const CharacterAuraFrontLayer: React.FC<{
  auraId: CharacterAuraId;
  size: number;
}> = ({ auraId, size }) => {
  const ringWidth = Math.round(size * 1.48);

  if (auraId === 'heavenly_wings') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2"
        style={{ transform: 'translateX(-50%) rotateX(68deg)' }}
      >
        <div
          className="rounded-full animate-aura-spin border-[3px] border-amber-200/90 shadow-[0_0_16px_rgba(253,224,71,0.9)]"
          style={{
            width: ringWidth,
            height: ringWidth,
            background:
              'conic-gradient(from 0deg, rgba(254,240,138,0.35), rgba(244,114,182,0.28), rgba(56,189,248,0.28), rgba(254,240,138,0.35))',
          }}
        />
      </div>
    );
  }

  if (auraId === 'solar_halo') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2"
          style={{ transform: 'translateX(-50%) rotateX(68deg)' }}
        >
          <div
            className="rounded-full animate-aura-spin border-[3px] border-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.95)]"
            style={{
              width: ringWidth,
              height: ringWidth,
              background:
                'conic-gradient(from 0deg, rgba(251,146,60,0.45), rgba(250,204,21,0.2), rgba(239,68,68,0.4), rgba(251,146,60,0.45))',
            }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-aura-spin"
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-yellow-200 shadow-[0_0_8px_#fde047]" />
          <span className="absolute bottom-2 right-0 h-2 w-2 rounded-full bg-orange-300 shadow-[0_0_8px_#fb923c]" />
          <span className="absolute bottom-2 left-0 h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_8px_#f59e0b]" />
        </div>
      </>
    );
  }

  // dark_lightning
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2"
        style={{ transform: 'translateX(-50%) rotateX(68deg)' }}
      >
        <div
          className="rounded-full animate-aura-spin border-[3px] border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.98)]"
          style={{
            width: ringWidth,
            height: ringWidth,
            background:
              'conic-gradient(from 0deg, rgba(168,85,247,0.55), rgba(15,23,42,0.55), rgba(244,63,94,0.42), rgba(168,85,247,0.55))',
          }}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 animate-aura-spin"
      >
        <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_9px_#e879f9]" />
        <span className="absolute top-3 right-0 h-2 w-2 rounded-full bg-purple-300 shadow-[0_0_9px_#c084fc]" />
        <span className="absolute bottom-3 left-1/2 h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_9px_#fb7185]" />
      </div>
    </>
  );
};

export const CharacterWithCosmetics: React.FC<CharacterWithCosmeticsProps> = ({
  character,
  size = 56,
  equippedAura = null,
  equippedTitle = null,
  showNameplate = true,
  className = '',
}) => {
  const isCompact = size <= 72;

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {showNameplate && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 ${
            isCompact ? '-top-8' : '-top-11'
          }`}
        >
          <CharacterNameplate
            name={character.name}
            equippedTitle={equippedTitle}
            compact={isCompact}
          />
        </div>
      )}

      {equippedAura && <CharacterAuraBackLayer auraId={equippedAura} size={size} />}

      <div className="relative z-10">
        <CharacterAvatar character={character} size={size} />
      </div>

      {equippedAura && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <CharacterAuraFrontLayer auraId={equippedAura} size={size} />
        </div>
      )}
    </div>
  );
};

export const CosmeticPreviewIcon: React.FC<{
  kind: 'aura' | 'title' | 'box';
  auraId?: CharacterAuraId;
  titleId?: CosmicTitleId;
  size?: number;
}> = ({ kind, auraId, titleId, size = 36 }) => {
  if (kind === 'box') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="divineBoxBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7E22CE" />
            <stop offset="50%" stopColor="#DB2777" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect
          x="7"
          y="16"
          width="34"
          height="25"
          rx="5"
          fill="url(#divineBoxBody)"
          stroke="#FDE047"
          strokeWidth="2.4"
        />
        <path
          d="M5 13 C5 9.8 7.6 8 10.5 8 H37.5 C40.4 8 43 9.8 43 13 V18 H5 V13 Z"
          fill="#FACC15"
          stroke="#78350F"
          strokeWidth="2.2"
        />
        <rect x="21" y="8" width="6" height="33" fill="#FFFBEB" opacity="0.92" />
        <circle cx="24" cy="24" r="5" fill="#FDE047" stroke="#78350F" strokeWidth="2" />
        <path d="M24 2 L25.6 6 L30 7.2 L25.6 8.6 L24 12.5 L22.4 8.6 L18 7.2 L22.4 6 Z" fill="#FFFBEB" />
      </svg>
    );
  }

  if (kind === 'title') {
    const c1 = titleId ? COSMIC_TITLES[titleId].themeColors[0] : '#FDE047';
    const c2 = titleId ? COSMIC_TITLES[titleId].themeColors[2] : '#F472B6';
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="4" y="12" width="40" height="24" rx="8" fill="#1E1B4B" stroke={c1} strokeWidth="2.4" />
        <path d="M12 24 L17 17 L24 22 L31 17 L36 24 L33 30 H15 Z" fill={c1} stroke={c2} strokeWidth="1.6" />
        <circle cx="24" cy="14" r="2.6" fill={c2} />
      </svg>
    );
  }

  if (auraId === 'heavenly_wings') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path
          d="M22 27 C15 22 7 12 4 10 C6 17 9 20 14 22 C8 22 5 24 4 28 C10 29 16 29 22 29 Z"
          fill="#FDE047"
          stroke="#B45309"
          strokeWidth="1.8"
        />
        <path
          d="M26 27 C33 22 41 12 44 10 C42 17 39 20 34 22 C40 22 43 24 44 28 C38 29 32 29 26 29 Z"
          fill="#FEF08A"
          stroke="#B45309"
          strokeWidth="1.8"
        />
        <circle cx="24" cy="25" r="5" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="2" />
      </svg>
    );
  }

  if (auraId === 'solar_halo') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="15" stroke="#FB923C" strokeWidth="3.2" strokeDasharray="6 3" />
        <circle cx="24" cy="24" r="10" stroke="#FDE047" strokeWidth="2.4" />
        <circle cx="24" cy="24" r="5" fill="#FEF08A" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="16" fill="#1E1B4B" stroke="#A855F7" strokeWidth="2.5" />
      <path
        d="M26 9 L16 25 H24 L21 39 L33 22 H24.5 Z"
        fill="#E879F9"
        stroke="#FDF4FF"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};
