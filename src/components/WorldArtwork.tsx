import React from 'react';
import {
  AnimalProductId,
  AscensionMaterialId,
  BuildItemKind,
  MaterialId,
  NpcPersona,
} from '../types/game';

export const AscensionMaterialIcon: React.FC<{
  id: AscensionMaterialId;
  size?: number;
  className?: string;
}> = ({ id, size = 32, className = '' }) => {
  if (id === 'godEssence') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="27" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
        <path
          d="M32 10L46 28L32 54L18 28Z"
          fill="#FACC15"
          stroke="#92400E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <polygon points="33,19 26,32 32,32 29,43 39,29 33,29" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === 'chronoCrystal') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="27" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.5" />
        <polygon
          points="32,9 48,22 44,48 32,56 20,48 16,22"
          fill="#A855F7"
          stroke="#4C1D95"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="9" fill="#F5F3FF" stroke="#4C1D95" strokeWidth="2" />
        <path d="M32 27V32L36 34" stroke="#6D28D9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  // cosmicHeart
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="#FDF2F8" stroke="#EC4899" strokeWidth="2.5" />
      <ellipse cx="32" cy="33" rx="22" ry="9" transform="rotate(-22 32 33)" stroke="#38BDF8" strokeWidth="2.4" />
      <path
        d="M32 51C32 51 14 39 14 25C14 19 19 15 24 15C28 15 31 18 32 21C33 18 36 15 40 15C45 15 50 19 50 25C50 39 32 51 32 51Z"
        fill="#F43F5E"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <polygon points="32,26 35,31 40,32 35,34 32,39 29,34 24,32 29,31" fill="#FEF08A" />
    </svg>
  );
};

export const AnimalProductIcon: React.FC<{
  id: AnimalProductId;
  size?: number;
  className?: string;
}> = ({ id, size = 28, className = '' }) => {
  if (id === 'egg') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M32 10C21 10 14 25 14 38C14 49 22 55 32 55C42 55 50 49 50 38C50 25 43 10 32 10Z"
          fill="#FEF3C7"
          stroke="#B45309"
          strokeWidth="2.6"
        />
        <ellipse cx="25" cy="27" rx="3.5" ry="6" transform="rotate(-18 25 27)" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }
  if (id === 'milk') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="23" y="10" width="18" height="7" rx="2.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.2" />
        <path
          d="M24 17H40L45 27V51C45 53.5 43 55 40.5 55H23.5C21 55 19 53.5 19 51V27L24 17Z"
          fill="#F8FAFC"
          stroke="#334155"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect x="21" y="32" width="22" height="14" fill="#E0F2FE" />
        <circle cx="32" cy="39" r="4" fill="#38BDF8" />
      </svg>
    );
  }
  if (id === 'wool') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="24" cy="34" r="11" fill="#FFFDF7" stroke="#64748B" strokeWidth="2.3" />
        <circle cx="40" cy="34" r="11" fill="#FFFDF7" stroke="#64748B" strokeWidth="2.3" />
        <circle cx="32" cy="24" r="11" fill="#FFFDF7" stroke="#64748B" strokeWidth="2.3" />
        <circle cx="32" cy="40" r="11" fill="#FFFDF7" stroke="#64748B" strokeWidth="2.3" />
        <circle cx="32" cy="32" r="10" fill="#FFFDF7" />
        <path d="M26 30Q32 26 38 30" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'truffle') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M32 14C19 14 13 24 14 36C15 47 23 52 32 52C41 52 49 47 50 36C51 24 45 14 32 14Z"
          fill="#78350F"
          stroke="#451A03"
          strokeWidth="2.5"
        />
        <circle cx="25" cy="28" r="2.5" fill="#B45309" />
        <circle cx="38" cy="34" r="3" fill="#B45309" />
        <circle cx="29" cy="42" r="2" fill="#B45309" />
      </svg>
    );
  }
  if (id === 'dragon_scale') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M32 8L50 24L44 48L32 56L20 48L14 24L32 8Z"
          fill="#F97316"
          stroke="#7C2D12"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M32 14L44 26L39 45L32 50L25 45L20 26L32 14Z"
          fill="#FACC15"
          opacity="0.85"
        />
        <path d="M32 14V50M22 28L32 34L42 28" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'god_dust') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="34" r="22" fill="#FEF08A" opacity="0.45" />
        <path
          d="M23 18H41L46 30V48C46 51.5 43 54 39.5 54H24.5C21 54 18 51.5 18 48V30L23 18Z"
          fill="#7C3AED"
          stroke="#3B0764"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="24" y="10" width="16" height="8" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
        <polygon points="32,26 35,33 42,34 36,38 38,45 32,41 26,45 28,38 22,34 29,33" fill="#FEF08A" />
      </svg>
    );
  }
  // fluff
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="16" fill="#F3E8FF" stroke="#7E22CE" strokeWidth="2.5" />
      <circle cx="24" cy="26" r="8" fill="#FAF5FF" stroke="#7E22CE" strokeWidth="2" />
      <circle cx="40" cy="26" r="8" fill="#FAF5FF" stroke="#7E22CE" strokeWidth="2" />
      <path d="M27 36L32 30L37 36" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const FruitIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path d="M32 14C32 10 35 7 39 8" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
    <path d="M33 13C38 9 45 11 45 16C42 19 36 17 33 13Z" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
    <path
      d="M32 18C20 18 13 26 13 37C13 48 21 55 30 55C32 55 32 53 34 55C43 55 51 48 51 37C51 26 44 18 32 18Z"
      fill="#F97316"
      stroke="#9A3412"
      strokeWidth="2.5"
    />
    <ellipse cx="23" cy="29" rx="4" ry="6.5" transform="rotate(-22 23 29)" fill="#FED7AA" opacity="0.75" />
  </svg>
);

export const MaterialIcon: React.FC<{ id: MaterialId; size?: number; className?: string }> = ({
  id,
  size = 32,
  className = '',
}) => {
  if (id === 'plank') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="8" y="18" width="48" height="14" rx="4" fill="#D99B66" stroke="#78350F" strokeWidth="2.5" />
        <rect x="8" y="34" width="48" height="14" rx="4" fill="#B77944" stroke="#78350F" strokeWidth="2.5" />
        <path d="M16 25H34M38 41H50" stroke="#78350F" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
        <circle cx="13" cy="25" r="1.8" fill="#5C4033" />
        <circle cx="51" cy="25" r="1.8" fill="#5C4033" />
      </svg>
    );
  }
  if (id === 'peg') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M24 16H40L37 46L32 56L27 46L24 16Z" fill="#C48B58" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="21" y="12" width="22" height="8" rx="3" fill="#EF4444" stroke="#991B1B" strokeWidth="2.3" />
        <path d="M26 28H38" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'nail') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M18 18L44 44" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M18 18L44 44" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <rect x="12" y="13" width="12" height="5" rx="2.5" transform="rotate(-45 12 13)" fill="#64748B" stroke="#334155" strokeWidth="1.8" />
        <path d="M28 14L50 36" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
        <path d="M28 14L50 36" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="22" y="9" width="12" height="5" rx="2.5" transform="rotate(-45 22 9)" fill="#94A3B8" stroke="#334155" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'stone') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M14 44L18 22L36 16L50 26L48 46L28 50L14 44Z"
          fill="#94A3B8"
          stroke="#334155"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M18 22L32 30L50 26M32 30L28 50" stroke="#475569" strokeWidth="2" />
        <path d="M22 25L34 21" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M18 48L42 24" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
      <rect x="30" y="12" width="22" height="14" rx="4" transform="rotate(45 30 12)" fill="#FACC15" stroke="#854D0E" strokeWidth="2.5" />
      <path d="M40 16L48 24" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
};

export const FruitTreeSprite: React.FC<{ isReady: boolean; progress: number }> = ({
  isReady,
  progress,
}) => {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="50" cy="84" rx="28" ry="9" fill="#234114" opacity="0.28" />
      {/* Trunk */}
      <path
        d="M42 82C43 68 44 58 43 50H57C56 58 57 68 58 82C54 85 46 85 42 82Z"
        fill="#8B5A33"
        stroke="#4A2C16"
        strokeWidth="2.6"
      />
      {/* Lush 2.5D canopy */}
      <g className="animate-sway">
        <circle cx="32" cy="48" r="18" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
        <circle cx="68" cy="48" r="18" fill="#16A34A" stroke="#15803D" strokeWidth="2.5" />
        <circle cx="50" cy="32" r="21" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
        <circle cx="50" cy="46" r="20" fill="#22C55E" />
        <circle cx="42" cy="27" r="7" fill="#86EFAC" opacity="0.6" />

        {/* Growing small buds or Ripe juicy fruits */}
        {isReady ? (
          <g className="animate-ripe">
            <circle cx="33" cy="46" r="6.5" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
            <circle cx="31" cy="44" r="1.8" fill="#FED7AA" />

            <circle cx="52" cy="30" r="7" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
            <circle cx="50" cy="28" r="2" fill="#FECACA" />

            <circle cx="66" cy="47" r="6.5" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
            <circle cx="64" cy="45" r="1.8" fill="#FED7AA" />

            <circle cx="48" cy="52" r="6" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
          </g>
        ) : progress > 0.45 ? (
          <g opacity="0.8">
            <circle cx="34" cy="46" r="3" fill="#BEF264" />
            <circle cx="52" cy="31" r="3.2" fill="#FEF08A" />
            <circle cx="66" cy="48" r="3" fill="#BEF264" />
          </g>
        ) : null}
      </g>
    </svg>
  );
};

export const AnimalPenSprite: React.FC<{ index: number }> = ({ index }) => {
  return (
    <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
      {/* Ground pad */}
      <rect x="6" y="10" width="168" height="160" rx="18" fill="#D9B98A" stroke="#78350F" strokeWidth="3.5" />
      <rect x="14" y="18" width="152" height="144" rx="12" fill={index % 2 === 0 ? '#C9A26D' : '#C39B64'} opacity="0.65" />

      {/* Top fence rail */}
      <path d="M10 20H170" stroke="#92400E" strokeWidth="7" strokeLinecap="round" />
      <path d="M10 14H170" stroke="#B45309" strokeWidth="4" strokeLinecap="round" />

      {/* Fence posts */}
      {[14, 58, 122, 166].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="4" width="10" height="22" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
          <rect x={x - 5} y="154" width="10" height="22" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
        </g>
      ))}

      {/* Hay bale */}
      <rect x="22" y="30" width="36" height="22" rx="5" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" />
      <path d="M32 30V52M48 30V52" stroke="#A16207" strokeWidth="2" />

      {/* Water trough */}
      <rect x="118" y="32" width="40" height="18" rx="6" fill="#78350F" stroke="#451A03" strokeWidth="2" />
      <rect x="123" y="36" width="30" height="10" rx="4" fill="#38BDF8" />

      {/* Bottom fence rail */}
      <path d="M10 164H170" stroke="#92400E" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
};

const HOUSE_PALETTES = [
  {
    roofFill: '#1D4ED8',
    roofStroke: '#1E3A8A',
    trimStroke: '#FACC15',
    wallFill: '#EFF6FF',
    wallStroke: '#1E3A8A',
    auraOuter: '#60A5FA',
    auraInner: '#FDE047',
    gemFill: '#38BDF8',
  },
  {
    roofFill: '#7C3AED',
    roofStroke: '#4C1D95',
    trimStroke: '#FDE047',
    wallFill: '#FAF5FF',
    wallStroke: '#581C87',
    auraOuter: '#A855F7',
    auraInner: '#FACC15',
    gemFill: '#E879F9',
  },
  {
    roofFill: '#BE123C',
    roofStroke: '#881337',
    trimStroke: '#FBBF24',
    wallFill: '#FFF1F2',
    wallStroke: '#881337',
    auraOuter: '#FB7185',
    auraInner: '#FBBF24',
    gemFill: '#FACC15',
  },
  {
    roofFill: '#D97706',
    roofStroke: '#78350F',
    trimStroke: '#FEF08A',
    wallFill: '#FFFBEB',
    wallStroke: '#92400E',
    auraOuter: '#F59E0B',
    auraInner: '#FEF08A',
    gemFill: '#FFFFFF',
  },
  {
    roofFill: '#0D9488',
    roofStroke: '#134E4A',
    trimStroke: '#F472B6',
    wallFill: '#F0FDFA',
    wallStroke: '#115E59',
    auraOuter: '#EC4899',
    auraInner: '#22D3EE',
    gemFill: '#F472B6',
  },
];

export const FarmHouseSprite: React.FC<{ level: number }> = ({ level }) => {
  if (level >= 5) {
    const milestone = Math.floor(level / 5);
    const palette = HOUSE_PALETTES[(milestone - 1) % HOUSE_PALETTES.length];
    const hasTwinTurrets = milestone >= 2;
    const hasCrownHalo = milestone >= 3;

    return (
      <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
        {/* Luminous Evolution Ground Aura */}
        <ellipse cx="90" cy="158" rx="86" ry="20" fill={palette.auraOuter} opacity="0.28" />
        <ellipse
          cx="90"
          cy="158"
          rx="76"
          ry="16"
          fill="none"
          stroke={palette.auraInner}
          strokeWidth="3"
          strokeDasharray="8 5"
          opacity="0.9"
        />

        {/* Side Royal Turrets (from Lv.10+) */}
        {hasTwinTurrets && (
          <g>
            <rect x="6" y="84" width="22" height="68" rx="5" fill={palette.wallFill} stroke={palette.wallStroke} strokeWidth="2.4" />
            <path d="M2 86L17 58L32 86H2Z" fill={palette.roofFill} stroke={palette.roofStroke} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="17" cy="56" r="4" fill={palette.trimStroke} />

            <rect x="152" y="84" width="22" height="68" rx="5" fill={palette.wallFill} stroke={palette.wallStroke} strokeWidth="2.4" />
            <path d="M148 86L163 58L178 86H148Z" fill={palette.roofFill} stroke={palette.roofStroke} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="163" cy="56" r="4" fill={palette.trimStroke} />
          </g>
        )}

        {/* Grand Estate Body */}
        <rect x="16" y="72" width="148" height="84" rx="12" fill={palette.wallFill} stroke={palette.wallStroke} strokeWidth="3.2" />
        <rect x="22" y="138" width="136" height="18" rx="6" fill="#E2E8F0" stroke="#475569" strokeWidth="2.2" />

        {/* Tiered Palace Roof */}
        <path
          d="M4 80L90 8L176 80H4Z"
          fill={palette.roofFill}
          stroke={palette.roofStroke}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path
          d="M16 76L90 15L164 76"
          stroke={palette.trimStroke}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Floating Crown Crest / Halo (Lv.15+) */}
        {hasCrownHalo && (
          <ellipse cx="90" cy="10" rx="22" ry="6" fill="none" stroke={palette.auraInner} strokeWidth="2.6" opacity="0.9" />
        )}
        <polygon
          points="90,2 98,14 90,24 82,14"
          fill={palette.gemFill}
          stroke={palette.trimStroke}
          strokeWidth="2.4"
        />

        {/* Grand Double Arched Door */}
        <path d="M71 154V110C71 98 109 98 109 110V154H71Z" fill="#78350F" stroke="#451A03" strokeWidth="2.8" />
        <circle cx="84" cy="132" r="2.8" fill={palette.trimStroke} />
        <circle cx="96" cy="132" r="2.8" fill={palette.trimStroke} />

        {/* Illuminated Stained Windows & Flower Boxes */}
        <rect x="28" y="94" width="28" height="26" rx="5" fill="#FEF08A" stroke={palette.wallStroke} strokeWidth="2.4" />
        <rect x="124" y="94" width="28" height="26" rx="5" fill="#FEF08A" stroke={palette.wallStroke} strokeWidth="2.4" />
        <rect x="25" y="118" width="34" height="8" rx="3" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" />
        <rect x="121" y="118" width="34" height="8" rx="3" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" />
        <circle cx="34" cy="118" r="3" fill={palette.gemFill} />
        <circle cx="48" cy="118" r="3" fill={palette.trimStroke} />
        <circle cx="132" cy="118" r="3" fill={palette.gemFill} />
        <circle cx="144" cy="118" r="3" fill={palette.trimStroke} />

        {/* Sparkle Stars around evolved house */}
        <polygon points="24,34 27,40 33,42 27,44 24,50 21,44 15,42 21,40" fill={palette.auraInner} />
        <polygon points="156,34 159,40 165,42 159,44 156,50 153,44 147,42 153,40" fill={palette.auraInner} />
      </svg>
    );
  }

  if (level >= 3) {
    // Level 3-4: Grand Emerald & Gold Farm Manor
    return (
      <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
        <ellipse cx="90" cy="158" rx="76" ry="16" fill="#234114" opacity="0.3" />
        {/* Side wings + Manor body */}
        <rect x="16" y="74" width="148" height="82" rx="12" fill="#FFFBEB" stroke="#78350F" strokeWidth="3.2" />
        <rect x="22" y="138" width="136" height="18" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2.4" />
        {/* Grand Emerald Roof with Gold Trim */}
        <path
          d="M6 82L90 12L174 82H6Z"
          fill="#059669"
          stroke="#064E3B"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path d="M16 78L90 18L164 78" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {/* Golden Roof Crown / Spire */}
        <circle cx="90" cy="14" r="7" fill="#FACC15" stroke="#854D0E" strokeWidth="2.4" />
        {/* Double Arched Door */}
        <path d="M72 154V112C72 101 108 101 108 112V154H72Z" fill="#78350F" stroke="#451A03" strokeWidth="2.8" />
        <circle cx="84" cy="132" r="2.8" fill="#FACC15" />
        <circle cx="96" cy="132" r="2.8" fill="#FACC15" />
        {/* Windows & Flower boxes */}
        <rect x="28" y="96" width="28" height="26" rx="5" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.5" />
        <rect x="124" y="96" width="28" height="26" rx="5" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.5" />
        <rect x="25" y="120" width="34" height="8" rx="3" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" />
        <rect x="121" y="120" width="34" height="8" rx="3" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" />
        <circle cx="34" cy="120" r="3" fill="#FB7185" />
        <circle cx="48" cy="120" r="3" fill="#FACC15" />
        <circle cx="132" cy="120" r="3" fill="#FB7185" />
        <circle cx="144" cy="120" r="3" fill="#FACC15" />
      </svg>
    );
  }

  if (level === 2) {
    // Level 2: Larger Two-Story Blue & Terracotta Farmhouse
    return (
      <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
        <ellipse cx="90" cy="156" rx="70" ry="14" fill="#234114" opacity="0.28" />
        {/* Chimney */}
        <rect x="126" y="24" width="18" height="36" rx="3" fill="#9A3412" stroke="#431407" strokeWidth="2.5" />
        {/* Main 2-story walls */}
        <rect x="22" y="72" width="136" height="82" rx="10" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="3" />
        {/* Warm Terracotta Roof */}
        <path
          d="M12 78L90 22L168 78H12Z"
          fill="#EA580C"
          stroke="#7C2D12"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Attic window */}
        <circle cx="90" cy="54" r="10" fill="#BAE6FD" stroke="#7C2D12" strokeWidth="2.4" />
        {/* Door */}
        <rect x="75" y="110" width="30" height="44" rx="6" fill="#92400E" stroke="#451A03" strokeWidth="2.6" />
        <circle cx="99" cy="134" r="2.6" fill="#FACC15" />
        {/* Side windows */}
        <rect x="34" y="98" width="24" height="24" rx="4" fill="#BAE6FD" stroke="#1E3A8A" strokeWidth="2.4" />
        <rect x="122" y="98" width="24" height="24" rx="4" fill="#BAE6FD" stroke="#1E3A8A" strokeWidth="2.4" />
      </svg>
    );
  }

  // Level 1: Cozy Timber Starter Cottage
  return (
    <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
      <ellipse cx="90" cy="152" rx="58" ry="12" fill="#234114" opacity="0.26" />
      {/* Cottage wall */}
      <rect x="34" y="84" width="112" height="66" rx="10" fill="#FEF3C7" stroke="#78350F" strokeWidth="3" />
      {/* Warm wooden roof */}
      <path
        d="M24 90L90 38L156 90H24Z"
        fill="#D97706"
        stroke="#78350F"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Door */}
      <rect x="77" y="110" width="26" height="40" rx="5" fill="#92400E" stroke="#451A03" strokeWidth="2.6" />
      <circle cx="97" cy="132" r="2.2" fill="#FACC15" />
      {/* Window */}
      <rect x="46" y="106" width="20" height="20" rx="4" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.4" />
      <rect x="114" y="106" width="20" height="20" rx="4" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.4" />
    </svg>
  );
};

export const FarmStallSprite: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="56" rx="22" ry="5" fill="#234114" opacity="0.25" />
    {/* Wooden legs */}
    <rect x="12" y="28" width="5" height="25" rx="2" fill="#78350F" />
    <rect x="47" y="28" width="5" height="25" rx="2" fill="#78350F" />
    {/* Counter */}
    <rect x="8" y="36" width="48" height="14" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
    <rect x="12" y="39" width="40" height="5" rx="2" fill="#FDE68A" opacity="0.55" />
    {/* Striped Canopy */}
    <path d="M6 26L12 12H52L58 26H6Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M18 12L15 26H26L28 12H18Z" fill="#FFFDF7" />
    <path d="M36 12L38 26H49L46 12H36Z" fill="#FFFDF7" />
    {/* Small crates on counter */}
    <circle cx="24" cy="34" r="4" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
    <circle cx="38" cy="34" r="4" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
  </svg>
);

export const NpcCustomerSprite: React.FC<{
  persona: NpcPersona;
  size?: number;
  className?: string;
}> = ({ persona, size = 46, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="58" rx="14" ry="4.5" fill="#1F3B12" opacity="0.28" />
    {/* Legs */}
    <rect x="24" y="46" width="6" height="10" rx="3" fill="#475569" />
    <rect x="34" y="46" width="6" height="10" rx="3" fill="#475569" />
    {/* Body / Apron */}
    <path
      d="M19 36C19 30 24 27 32 27C40 27 45 30 45 36L43 49H21L19 36Z"
      fill={persona.outfitColor}
      stroke="#3B2818"
      strokeWidth="2.2"
    />
    {/* Cute shopping basket */}
    <rect x="40" y="37" width="12" height="10" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.8" />
    <path d="M42 37C42 33 50 33 50 37" stroke="#78350F" strokeWidth="1.8" />

    {/* Head */}
    <circle cx="32" cy="21" r="11" fill="#FDE2C8" stroke="#4A321F" strokeWidth="2.2" />
    {/* Hair */}
    <path
      d="M21 20C21 12 26 9 32 9C38 9 43 12 43 20C40 16 36 15 32 15C28 15 24 16 21 20Z"
      fill={persona.hairColor}
    />
    {/* Eyes & blush */}
    <circle cx="28" cy="22" r="1.6" fill="#2B241D" />
    <circle cx="36" cy="22" r="1.6" fill="#2B241D" />
    <ellipse cx="24.5" cy="24.5" rx="2" ry="1.2" fill="#FB7185" opacity="0.6" />
    <ellipse cx="39.5" cy="24.5" rx="2" ry="1.2" fill="#FB7185" opacity="0.6" />
    <path d="M29.5 26Q32 28.5 34.5 26" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />

    {/* Hat */}
    {persona.hat === 'straw' && (
      <g>
        <ellipse cx="32" cy="12" rx="14" ry="3.5" fill="#FACC15" stroke="#854D0E" strokeWidth="1.8" />
        <path d="M24 11C24 6 40 6 40 11Z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.8" />
      </g>
    )}
    {persona.hat === 'flower' && (
      <g>
        <circle cx="40" cy="13" r="4" fill="#FB7185" stroke="#9F1239" strokeWidth="1.5" />
        <circle cx="40" cy="13" r="1.6" fill="#FACC15" />
      </g>
    )}
    {persona.hat === 'cat' && (
      <g>
        <path d="M22 14L20 6L28 11Z" fill="#F472B6" stroke="#831843" strokeWidth="1.6" />
        <path d="M42 14L44 6L36 11Z" fill="#F472B6" stroke="#831843" strokeWidth="1.6" />
      </g>
    )}
  </svg>
);

export const RanchPavilionSprite: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 180 180" className={`w-full h-full overflow-visible ${className}`} aria-hidden="true">
    <ellipse cx="90" cy="154" rx="72" ry="15" fill="#234114" opacity="0.28" />
    {/* Wooden Barn Body */}
    <rect x="26" y="74" width="128" height="76" rx="10" fill="#B45309" stroke="#5C2D0C" strokeWidth="3.2" />
    <rect x="34" y="82" width="112" height="62" rx="6" fill="#D97706" opacity="0.4" />
    {/* Gambrel Barn Roof */}
    <path
      d="M14 82L42 42L90 22L138 42L166 82H14Z"
      fill="#DC2626"
      stroke="#7F1D1D"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <path d="M24 78L48 46L90 28L132 46L156 78" stroke="#FEE2E2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    {/* Barn Double Doors */}
    <rect x="64" y="102" width="52" height="48" rx="6" fill="#78350F" stroke="#451A03" strokeWidth="2.8" />
    <path d="M90 102V150M64 102L90 126L116 102M64 150L90 126L116 150" stroke="#FDE68A" strokeWidth="2.4" opacity="0.7" />
    {/* Breeding Heart Sign */}
    <circle cx="90" cy="60" r="14" fill="#FFFDF7" stroke="#7F1D1D" strokeWidth="2.4" />
    <path
      d="M90 67C90 67 80 61 80 55C80 52 82.5 50 85.2 50C87.2 50 88.9 51.1 90 52.7C91.1 51.1 92.8 50 94.8 50C97.5 50 100 52 100 55C100 61 90 67 90 67Z"
      fill="#F43F5E"
    />
    {/* Hay bales beside barn */}
    <rect x="14" y="130" width="24" height="18" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" />
    <rect x="142" y="130" width="24" height="18" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" />
  </svg>
);

export const DungeonPortalSprite: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 180 180" className={`w-full h-full overflow-visible ${className}`} aria-hidden="true">
    <ellipse cx="90" cy="156" rx="74" ry="15" fill="#1E1B4B" opacity="0.38" />
    {/* Stone Pedestal */}
    <rect x="20" y="136" width="140" height="22" rx="7" fill="#475569" stroke="#1E293B" strokeWidth="3" />
    {/* Ancient Archway */}
    <path
      d="M32 140V76C32 36 148 36 148 76V140H122V80C122 56 58 56 58 80V140H32Z"
      fill="#64748B"
      stroke="#1E293B"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Swirling Abyss Portal Core */}
    <path
      d="M58 140V80C58 56 122 56 122 80V140H58Z"
      fill="#312E81"
    />
    <ellipse cx="90" cy="100" rx="22" ry="30" fill="#6D28D9" opacity="0.7" />
    <ellipse cx="90" cy="102" rx="13" ry="20" fill="#A855F7" opacity="0.85" />
    <ellipse cx="90" cy="104" rx="6" ry="10" fill="#FDE047" opacity="0.9" />
    {/* Glowing Runes & Keystone */}
    <polygon points="90,26 102,42 90,56 78,42" fill="#F59E0B" stroke="#78350F" strokeWidth="2.4" />
    <circle cx="45" cy="94" r="4" fill="#F97316" />
    <circle cx="135" cy="94" r="4" fill="#F97316" />
    <circle cx="45" cy="116" r="3.5" fill="#38BDF8" />
    <circle cx="135" cy="116" r="3.5" fill="#38BDF8" />
    {/* Torch flames */}
    <path d="M26 78C26 70 34 70 34 78C34 83 30 86 26 78Z" fill="#FB923C" stroke="#9A3412" strokeWidth="1.5" />
    <path d="M146 78C146 70 154 70 154 78C154 83 150 86 146 78Z" fill="#FB923C" stroke="#9A3412" strokeWidth="1.5" />
  </svg>
);

export const WindmillSprite: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`w-full h-full overflow-visible ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="50" cy="88" rx="28" ry="8" fill="#234114" opacity="0.28" />
    {/* Stone & Timber Tower */}
    <path
      d="M32 86L38 36H62L68 86H32Z"
      fill="#FEF3C7"
      stroke="#78350F"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <path d="M35 66H65M36 52H64" stroke="#B45309" strokeWidth="2" opacity="0.55" />
    {/* Conical Red Roof */}
    <path
      d="M32 38L50 14L68 38H32Z"
      fill="#DC2626"
      stroke="#7F1D1D"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* Door */}
    <path d="M43 86V68C43 62 57 62 57 68V86H43Z" fill="#78350F" stroke="#451A03" strokeWidth="2.2" />
    {/* Spinning 4-Blade Sails */}
    <g transform="translate(50 38)" className="animate-aura-spin" style={{ animationDuration: '9s' }}>
      <rect x="-3" y="-34" width="6" height="68" rx="2" fill="#92400E" />
      <rect x="-34" y="-3" width="68" height="6" rx="2" fill="#92400E" />
      <rect x="2" y="-32" width="12" height="22" rx="2" fill="#FFFDF7" stroke="#B45309" strokeWidth="1.8" />
      <rect x="-14" y="10" width="12" height="22" rx="2" fill="#FFFDF7" stroke="#B45309" strokeWidth="1.8" />
      <rect x="10" y="2" width="22" height="12" rx="2" fill="#FFFDF7" stroke="#B45309" strokeWidth="1.8" />
      <rect x="-32" y="-14" width="22" height="12" rx="2" fill="#FFFDF7" stroke="#B45309" strokeWidth="1.8" />
      <circle cx="0" cy="0" r="6" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
    </g>
  </svg>
);

export const SacredFountainSprite: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`w-full h-full overflow-visible ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="50" cy="86" rx="34" ry="10" fill="#0369A1" opacity="0.24" />
    {/* Outer Marble Basin */}
    <ellipse cx="50" cy="72" rx="34" ry="14" fill="#E2E8F0" stroke="#334155" strokeWidth="2.6" />
    <ellipse cx="50" cy="69" rx="28" ry="10" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
    {/* Upper Pedestal & Bowl */}
    <rect x="44" y="42" width="12" height="28" rx="4" fill="#F8FAFC" stroke="#475569" strokeWidth="2.2" />
    <ellipse cx="50" cy="44" rx="16" ry="6.5" fill="#F8FAFC" stroke="#475569" strokeWidth="2.2" />
    <ellipse cx="50" cy="42" rx="12" ry="4" fill="#7DD3FC" />
    {/* Sacred Water Jet & Falling Arcs */}
    <path d="M50 42C50 24 42 18 34 30" stroke="#BAE6FD" strokeWidth="3.2" strokeLinecap="round" fill="none" />
    <path d="M50 42C50 24 58 18 66 30" stroke="#BAE6FD" strokeWidth="3.2" strokeLinecap="round" fill="none" />
    <circle cx="50" cy="20" r="4" fill="#E0F2FE" />
    {/* Golden Shrine Gems */}
    <circle cx="24" cy="72" r="3" fill="#FACC15" />
    <circle cx="76" cy="72" r="3" fill="#FACC15" />
    <circle cx="50" cy="82" r="3" fill="#FACC15" />
  </svg>
);

export const PetShrineSprite: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`w-full h-full overflow-visible ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="50" cy="87" rx="30" ry="9" fill="#B45309" opacity="0.28" />
    {/* Golden Pedestal */}
    <rect x="26" y="68" width="48" height="16" rx="5" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
    <rect x="34" y="56" width="32" height="14" rx="4" fill="#E2E8F0" stroke="#334155" strokeWidth="2.2" />
    {/* Radiant Halo behind Statue */}
    <circle cx="50" cy="34" r="21" fill="#FEF08A" opacity="0.45" />
    <circle cx="50" cy="34" r="17" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 3" />
    {/* Golden Guardian Animal Statue */}
    <path
      d="M36 28L32 14L44 22H56L68 14L64 28C66 34 65 48 58 55H42C35 48 34 34 36 28Z"
      fill="#FACC15"
      stroke="#92400E"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <circle cx="44" cy="34" r="2.2" fill="#78350F" />
    <circle cx="56" cy="34" r="2.2" fill="#78350F" />
    <polygon points="50,38 53,42 50,45 47,42" fill="#EF4444" />
    {/* Shrine Gem */}
    <polygon points="50,59 55,64 50,69 45,64" fill="#EC4899" stroke="#831843" strokeWidth="1.5" />
  </svg>
);

export const WarehouseSprite: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`w-full h-full overflow-visible ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="50" cy="87" rx="34" ry="9" fill="#234114" opacity="0.28" />
    {/* Timber Body */}
    <rect x="18" y="42" width="64" height="42" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="2.8" />
    {/* Pitched Slate Roof */}
    <path
      d="M12 46L50 18L88 46H12Z"
      fill="#475569"
      stroke="#1E293B"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* Cargo Double Doors */}
    <rect x="34" y="54" width="32" height="30" rx="4" fill="#92400E" stroke="#451A03" strokeWidth="2.2" />
    <path d="M50 54V84M34 54L50 69L66 54" stroke="#FDE68A" strokeWidth="2" />
    {/* Side Supply Crate */}
    <rect x="12" y="68" width="16" height="16" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
    <rect x="72" y="68" width="16" height="16" rx="3" fill="#F59E0B" stroke="#854D0E" strokeWidth="2" />
  </svg>
);

export const FenceSprite: React.FC<{
  variant: 'wood' | 'gold';
  size?: number;
  className?: string;
}> = ({ variant, size, className = '' }) => {
  const isGold = variant === 'gold';
  const postFill = isGold ? '#FACC15' : '#B45309';
  const railFill = isGold ? '#FEF08A' : '#D97706';
  const stroke = isGold ? '#854D0E' : '#451A03';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`w-full h-full overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="50" cy="84" rx="36" ry="7" fill="#234114" opacity="0.22" />
      {/* Horizontal Rails */}
      <rect x="4" y="42" width="92" height="10" rx="3" fill={railFill} stroke={stroke} strokeWidth="2.2" />
      <rect x="4" y="62" width="92" height="10" rx="3" fill={railFill} stroke={stroke} strokeWidth="2.2" />
      {/* 3 Vertical Posts */}
      {[18, 50, 82].map((cx) => (
        <g key={cx}>
          <path
            d={`M${cx - 8} 82V30L${cx} 20L${cx + 8} 30V82H${cx - 8}Z`}
            fill={postFill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {isGold && <circle cx={cx} cy="25" r="3" fill="#FFFFFF" opacity="0.85" />}
        </g>
      ))}
    </svg>
  );
};

export const GardenLampSprite: React.FC<{ size?: number; className?: string }> = ({
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`w-full h-full overflow-visible ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="50" cy="86" rx="18" ry="6" fill="#1E293B" opacity="0.28" />
    {/* Soft Warm Light Halo */}
    <circle cx="50" cy="30" r="26" fill="#FEF08A" opacity="0.35" />
    <circle cx="50" cy="30" r="16" fill="#FDE047" opacity="0.45" />
    {/* Cast-iron Base & Pole */}
    <rect x="41" y="76" width="18" height="10" rx="3" fill="#334155" stroke="#0F172A" strokeWidth="2" />
    <rect x="46" y="40" width="8" height="38" rx="3" fill="#475569" stroke="#0F172A" strokeWidth="2" />
    {/* Lantern Housing */}
    <path d="M36 40L40 22H60L64 40H36Z" fill="#FEF08A" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M32 22L50 10L68 22H32Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="50" cy="31" r="5" fill="#FFFFFF" opacity="0.9" />
  </svg>
);

export const BuildingPreviewIcon: React.FC<{ kind: BuildItemKind; size?: number }> = ({
  kind,
  size = 28,
}) => {
  if (kind === 'windmill') return <WindmillSprite size={size} className="!w-auto !h-auto" />;
  if (kind === 'fountain') return <SacredFountainSprite size={size} className="!w-auto !h-auto" />;
  if (kind === 'shrine') return <PetShrineSprite size={size} className="!w-auto !h-auto" />;
  if (kind === 'warehouse') return <WarehouseSprite size={size} className="!w-auto !h-auto" />;
  if (kind === 'fence_wood') return <FenceSprite variant="wood" size={size} className="!w-auto !h-auto" />;
  if (kind === 'fence_gold') return <FenceSprite variant="gold" size={size} className="!w-auto !h-auto" />;
  if (kind === 'lamp') return <GardenLampSprite size={size} className="!w-auto !h-auto" />;
  if (kind === 'tree') {
    return (
      <div style={{ width: size, height: size }}>
        <FruitTreeSprite isReady progress={1} />
      </div>
    );
  }
  if (kind === 'pen') {
    return (
      <div style={{ width: size, height: size }}>
        <AnimalPenSprite index={0} />
      </div>
    );
  }
  if (kind === 'house') {
    return (
      <div style={{ width: size, height: size }}>
        <FarmHouseSprite level={3} />
      </div>
    );
  }
  return (
    <div
      style={{ width: size * 0.8, height: size * 0.8 }}
      className="rounded border-2 border-[#6B4123] bg-[#9E6E49]"
    />
  );
};

export const EnhanceStoneIcon: React.FC<{
  kind: 'enhance' | 'adv_enhance';
  size?: number;
  className?: string;
}> = ({ kind, size = 28, className = '' }) => {
  const isAdv = kind === 'adv_enhance';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={isAdv ? '#FDF2F8' : '#ECFEFF'}
        stroke={isAdv ? '#EC4899' : '#06B6D4'}
        strokeWidth="2"
      />
      <polygon
        points="24,6 37,16 33,38 15,38 11,16"
        fill={isAdv ? '#9333EA' : '#0284C7'}
        stroke={isAdv ? '#4A044E' : '#0C4A6E'}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="24,10 32,17 29,34 19,34 16,17"
        fill={isAdv ? '#F43F5E' : '#38BDF8'}
        opacity="0.88"
      />
      <polygon points="24,12 28,22 24,31 20,22" fill={isAdv ? '#FDE047' : '#E0F2FE'} />
      {isAdv && (
        <polygon points="37,9 38.5,12 41.5,13.5 38.5,15 37,18 35.5,15 32.5,13.5 35.5,12" fill="#FACC15" />
      )}
    </svg>
  );
};


