import React, { useId } from 'react';
import {
  AnimalRarity,
  AnimalSpeciesId,
  TowerEnemySpriteId,
  normalizeRarity,
} from '../types/game';

interface AnimalSpriteProps {
  species: AnimalSpeciesId;
  size?: number;
  rarity?: AnimalRarity | string;
  isBaby?: boolean;
  className?: string;
}

export const AnimalSprite: React.FC<AnimalSpriteProps> = ({
  species,
  size = 76,
  rarity,
  isBaby = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const resolvedRarity = normalizeRarity(rarity);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`goldAura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.85" />
          <stop offset="58%" stopColor="#F59E0B" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`godAura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#EF4444" stopOpacity="0.58" />
          <stop offset="78%" stopColor="#D946EF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#991B1B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`godRainbow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="35%" stopColor="#F59E0B" />
          <stop offset="68%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <radialGradient id={`godSAura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.96" />
          <stop offset="50%" stopColor="#FACC15" stopOpacity="0.65" />
          <stop offset="82%" stopColor="#F59E0B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`godSSAura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#9333EA" stopOpacity="0.68" />
          <stop offset="78%" stopColor="#4338CA" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`godSSSAura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="35%" stopColor="#F472B6" stopOpacity="0.68" />
          <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="85%" stopColor="#A855F7" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`cosmicRainbow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="22%" stopColor="#FACC15" />
          <stop offset="48%" stopColor="#34D399" />
          <stop offset="74%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
      </defs>

      {/* Rare sky-blue aura */}
      {resolvedRarity === 'Rare' && (
        <g>
          <circle cx="48" cy="50" r="36" fill="#38BDF8" opacity="0.25" />
          <circle
            cx="48"
            cy="50"
            r="35"
            stroke="#0EA5E9"
            strokeWidth="1.6"
            strokeDasharray="4 4"
            opacity="0.55"
          />
        </g>
      )}

      {/* Legendary golden aura */}
      {resolvedRarity === 'Legendary' && (
        <g>
          <circle cx="48" cy="49" r="44" fill={`url(#goldAura-${uid})`} className="animate-aura-pulse" />
          <g className="animate-aura-spin" style={{ transformOrigin: '48px 49px' }}>
            <circle
              cx="48"
              cy="49"
              r="38"
              stroke="#F59E0B"
              strokeWidth="2"
              strokeDasharray="7 5"
              opacity="0.78"
            />
            <path d="M48 7L50 14L48 16L46 14Z" fill="#FDE047" />
            <path d="M48 91L50 84L48 82L46 84Z" fill="#FDE047" />
            <path d="M6 49L13 51L15 49L13 47Z" fill="#FDE047" />
            <path d="M90 49L83 51L81 49L83 47Z" fill="#FDE047" />
          </g>
        </g>
      )}

      {/* God massive crimson-gold & rainbow aura */}
      {resolvedRarity === 'God' && (
        <g>
          <circle cx="48" cy="49" r="47" fill={`url(#godAura-${uid})`} className="animate-aura-pulse" />
          <g className="animate-aura-spin" style={{ transformOrigin: '48px 49px' }}>
            <circle
              cx="48"
              cy="49"
              r="43"
              stroke={`url(#godRainbow-${uid})`}
              strokeWidth="2.8"
              strokeDasharray="9 4"
              opacity="0.92"
            />
            <circle
              cx="48"
              cy="49"
              r="36"
              stroke="#FACC15"
              strokeWidth="1.6"
              strokeDasharray="3 5"
              opacity="0.85"
            />
            <path d="M48 2L51 12L48 15L45 12Z" fill="#FACC15" />
            <path d="M48 96L51 86L48 83L45 86Z" fill="#FACC15" />
            <path d="M1 49L11 52L14 49L11 46Z" fill="#F87171" />
            <path d="M95 49L85 52L82 49L85 46Z" fill="#F87171" />
            <path d="M15 16L22 21L21 24L18 22Z" fill="#FDE047" />
            <path d="M81 16L74 21L75 24L78 22Z" fill="#FDE047" />
            <path d="M15 82L22 77L21 74L18 76Z" fill="#FDE047" />
            <path d="M81 82L74 77L75 74L78 76Z" fill="#FDE047" />
          </g>
        </g>
      )}

      {/* godS: Golden Lightning Aura */}
      {resolvedRarity === 'godS' && (
        <g>
          <circle cx="48" cy="49" r="47" fill={`url(#godSAura-${uid})`} className="animate-aura-pulse" />
          <g className="animate-aura-spin" style={{ transformOrigin: '48px 49px' }}>
            <circle
              cx="48"
              cy="49"
              r="43"
              stroke="#FACC15"
              strokeWidth="2.8"
              strokeDasharray="10 4"
            />
            <circle
              cx="48"
              cy="49"
              r="37"
              stroke="#FEF08A"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
            <polygon points="48,1 52,13 47,13 50,21 43,11 48,11" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.9" />
            <polygon points="48,95 44,83 49,83 46,75 53,85 48,85" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.9" />
            <polygon points="2,49 14,45 14,50 22,47 12,54 12,49" fill="#FACC15" stroke="#CA8A04" strokeWidth="0.9" />
            <polygon points="94,49 82,53 82,48 74,51 84,44 84,49" fill="#FACC15" stroke="#CA8A04" strokeWidth="0.9" />
          </g>
        </g>
      )}

      {/* godSS: Cosmic Void Purple Nebula Aura */}
      {resolvedRarity === 'godSS' && (
        <g>
          <circle cx="48" cy="49" r="47" fill={`url(#godSSAura-${uid})`} className="animate-aura-pulse" />
          <g className="animate-aura-spin" style={{ transformOrigin: '48px 49px' }}>
            <circle
              cx="48"
              cy="49"
              r="44"
              stroke="#A855F7"
              strokeWidth="3"
              strokeDasharray="12 4"
            />
            <circle
              cx="48"
              cy="49"
              r="37"
              stroke="#C4B5FD"
              strokeWidth="1.8"
              strokeDasharray="3 5"
            />
            <circle cx="48" cy="5" r="3" fill="#E9D5FF" />
            <circle cx="48" cy="93" r="3" fill="#E9D5FF" />
            <circle cx="4" cy="49" r="3" fill="#A855F7" />
            <circle cx="92" cy="49" r="3" fill="#A855F7" />
            <polygon points="16,17 20,21 16,25 12,21" fill="#FDE047" />
            <polygon points="80,17 84,21 80,25 76,21" fill="#FDE047" />
            <polygon points="16,81 20,77 16,73 12,77" fill="#38BDF8" />
            <polygon points="80,81 84,77 80,73 76,77" fill="#38BDF8" />
          </g>
        </g>
      )}

      {/* godSSS: Massive Rainbow Cosmic Celestial Aura */}
      {resolvedRarity === 'godSSS' && (
        <g>
          <circle cx="48" cy="49" r="48" fill={`url(#godSSSAura-${uid})`} className="animate-aura-pulse" />
          <g className="animate-aura-spin" style={{ transformOrigin: '48px 49px' }}>
            <circle
              cx="48"
              cy="49"
              r="45"
              stroke={`url(#cosmicRainbow-${uid})`}
              strokeWidth="3.6"
              strokeDasharray="11 3"
            />
            <circle
              cx="48"
              cy="49"
              r="38"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeDasharray="5 4"
              opacity="0.9"
            />
            <polygon points="48,1 51,10 60,10 53,15 55,24 48,19 41,24 43,15 36,10 45,10" fill="#FEF08A" stroke="#F43F5E" strokeWidth="1" />
            <polygon points="48,95 50,88 57,88 51,84 53,77 48,81 43,77 45,84 39,88 46,88" fill="#38BDF8" />
            <circle cx="6" cy="49" r="3.5" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx="90" cy="49" r="3.5" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.2" />
            <polygon points="15,15 19,21 15,27 11,21" fill="#FACC15" />
            <polygon points="81,15 85,21 81,27 77,21" fill="#38BDF8" />
            <polygon points="15,83 19,77 15,71 11,77" fill="#C084FC" />
            <polygon points="81,83 85,77 81,71 77,77" fill="#34D399" />
          </g>
        </g>
      )}

      {/* Ground shadow */}
      <ellipse cx="48" cy="81" rx="25" ry="7" fill="#3B2818" opacity="0.2" />

      {species === 'pig' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          <path d="M26 30L22 16L36 24Z" fill="#F9A8D4" stroke="#831843" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M70 30L74 16L60 24Z" fill="#F9A8D4" stroke="#831843" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="48" cy="54" rx="26" ry="23" fill="#FBCFE8" stroke="#831843" strokeWidth="2.6" />
          <rect x="33" y="70" width="9" height="9" rx="4" fill="#F472B6" stroke="#831843" strokeWidth="2.2" />
          <rect x="54" y="70" width="9" height="9" rx="4" fill="#F472B6" stroke="#831843" strokeWidth="2.2" />
          <circle cx="38" cy="45" r="3.2" fill="#2B2118" />
          <circle cx="58" cy="45" r="3.2" fill="#2B2118" />
          <circle cx="37" cy="43.8" r="1.1" fill="#FFFFFF" />
          <circle cx="57" cy="43.8" r="1.1" fill="#FFFFFF" />
          <ellipse cx="48" cy="55" rx="11" ry="8" fill="#F472B6" stroke="#831843" strokeWidth="2.3" />
          <circle cx="44" cy="55" r="2" fill="#831843" />
          <circle cx="52" cy="55" r="2" fill="#831843" />
        </g>
      )}

      {species === 'sheep' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          <circle cx="32" cy="46" r="14" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="64" cy="46" r="14" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="48" cy="34" r="15" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="36" cy="60" r="13" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="60" cy="60" r="13" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="48" cy="52" r="20" fill="#FFFDF7" />
          <rect x="35" y="70" width="8" height="9" rx="3.5" fill="#334155" />
          <rect x="53" y="70" width="8" height="9" rx="3.5" fill="#334155" />
          <ellipse cx="27" cy="45" rx="7" ry="4" transform="rotate(-20 27 45)" fill="#FDE2C8" stroke="#475569" strokeWidth="2.2" />
          <ellipse cx="69" cy="45" rx="7" ry="4" transform="rotate(20 69 45)" fill="#FDE2C8" stroke="#475569" strokeWidth="2.2" />
          <ellipse cx="48" cy="49" rx="15" ry="13" fill="#FDE2C8" stroke="#475569" strokeWidth="2.4" />
          <circle cx="48" cy="36" r="7" fill="#FFFDF7" stroke="#475569" strokeWidth="2" />
          <circle cx="42" cy="48" r="2.8" fill="#1E293B" />
          <circle cx="54" cy="48" r="2.8" fill="#1E293B" />
          <path d="M45 55Q48 58 51 55" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {species === 'chick' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          <path d="M41 72V79M55 72V79" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          <path d="M45 24C43 16 49 14 51 21C54 16 58 19 54 25" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="48" cy="52" rx="23" ry="22" fill="#FDE047" stroke="#A16207" strokeWidth="2.6" />
          <ellipse cx="25" cy="54" rx="7" ry="10" transform="rotate(14 25 54)" fill="#FACC15" stroke="#A16207" strokeWidth="2.2" />
          <ellipse cx="71" cy="54" rx="7" ry="10" transform="rotate(-14 71 54)" fill="#FACC15" stroke="#A16207" strokeWidth="2.2" />
          <circle cx="39" cy="46" r="3" fill="#2B2118" />
          <circle cx="57" cy="46" r="3" fill="#2B2118" />
          <circle cx="38" cy="44.8" r="1" fill="#FFFFFF" />
          <circle cx="56" cy="44.8" r="1" fill="#FFFFFF" />
          <path d="M43 51L48 57L53 51Z" fill="#FB923C" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {species === 'cow' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          <path d="M31 28C27 20 31 16 36 22" fill="#FEF3C7" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M65 28C69 20 65 16 60 22" fill="#FEF3C7" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="23" cy="36" rx="8" ry="4.5" transform="rotate(-18 23 36)" fill="#FFFDF7" stroke="#334155" strokeWidth="2.2" />
          <ellipse cx="73" cy="36" rx="8" ry="4.5" transform="rotate(18 73 36)" fill="#FFFDF7" stroke="#334155" strokeWidth="2.2" />
          <ellipse cx="48" cy="53" rx="25" ry="23" fill="#FFFDF7" stroke="#334155" strokeWidth="2.6" />
          <circle cx="33" cy="40" r="6.5" fill="#334155" opacity="0.85" />
          <circle cx="62" cy="58" r="7" fill="#334155" opacity="0.85" />
          <rect x="34" y="70" width="9" height="9" rx="3.5" fill="#334155" />
          <rect x="53" y="70" width="9" height="9" rx="3.5" fill="#334155" />
          <circle cx="39" cy="44" r="3" fill="#1E293B" />
          <circle cx="57" cy="44" r="3" fill="#1E293B" />
          <ellipse cx="48" cy="57" rx="14" ry="9" fill="#FECDD3" stroke="#881337" strokeWidth="2.2" />
          <circle cx="43" cy="56" r="2" fill="#881337" />
          <circle cx="53" cy="56" r="2" fill="#881337" />
        </g>
      )}

      {species === 'bunny' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          <ellipse cx="38" cy="24" rx="6.5" ry="16" transform="rotate(-10 38 24)" fill="#F3E8FF" stroke="#6B21A8" strokeWidth="2.4" />
          <ellipse cx="58" cy="24" rx="6.5" ry="16" transform="rotate(10 58 24)" fill="#F3E8FF" stroke="#6B21A8" strokeWidth="2.4" />
          <ellipse cx="38" cy="25" rx="3" ry="10" transform="rotate(-10 38 25)" fill="#F9A8D4" />
          <ellipse cx="58" cy="25" rx="3" ry="10" transform="rotate(10 58 25)" fill="#F9A8D4" />
          <ellipse cx="48" cy="56" rx="22" ry="20" fill="#FAF5FF" stroke="#6B21A8" strokeWidth="2.5" />
          <ellipse cx="36" cy="74" rx="6" ry="4" fill="#E9D5FF" stroke="#6B21A8" strokeWidth="2" />
          <ellipse cx="60" cy="74" rx="6" ry="4" fill="#E9D5FF" stroke="#6B21A8" strokeWidth="2" />
          <circle cx="40" cy="52" r="3" fill="#3B0764" />
          <circle cx="56" cy="52" r="3" fill="#3B0764" />
          <circle cx="39" cy="50.8" r="1" fill="#FFFFFF" />
          <circle cx="55" cy="50.8" r="1" fill="#FFFFFF" />
          <ellipse cx="48" cy="57" rx="3" ry="2" fill="#F472B6" />
          <path d="M44 61Q48 64 52 61" stroke="#6B21A8" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Legendary: Fire Dragon (มังกรเพลิง) */}
      {species === 'fire_dragon' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Flame Wings */}
          <path d="M28 50L10 26L25 32L18 18L36 38Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M68 50L86 26L71 32L78 18L60 38Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Golden Horns */}
          <path d="M36 30L28 14L44 25Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M60 30L68 14L52 25Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="48" cy="55" rx="23" ry="22" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.6" />
          <ellipse cx="48" cy="63" rx="13" ry="12" fill="#FDE047" />
          {/* Eyes */}
          <circle cx="39" cy="46" r="3.4" fill="#FEF08A" stroke="#450A0A" strokeWidth="1.8" />
          <circle cx="57" cy="46" r="3.4" fill="#FEF08A" stroke="#450A0A" strokeWidth="1.8" />
          <circle cx="39" cy="46" r="1.4" fill="#991B1B" />
          <circle cx="57" cy="46" r="1.4" fill="#991B1B" />
          {/* Flame snout & fangs */}
          <path d="M39 56H57" stroke="#450A0A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M41 56L43.5 61L46 56M50 56L52.5 61L55 56" fill="#FFFFFF" />
        </g>
      )}

      {/* Legendary: Phoenix (ฟีนิกซ์) */}
      {species === 'phoenix' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Radiant Tail Feathers */}
          <path d="M38 66L26 84L42 75L48 86L54 75L70 84L58 66Z" fill="#F59E0B" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
          {/* Sweeping Fire Wings */}
          <path d="M28 48C14 38 14 22 28 24C26 32 30 38 35 42Z" fill="#EF4444" stroke="#9A3412" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M68 48C82 38 82 22 68 24C70 32 66 38 61 42Z" fill="#EF4444" stroke="#9A3412" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Crown Plume */}
          <path d="M48 13L42 26L48 22L54 26Z" fill="#FDE047" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="48" cy="52" rx="20" ry="21" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" />
          <ellipse cx="48" cy="59" rx="12" ry="12" fill="#FEF08A" />
          {/* Eyes & Golden Beak */}
          <circle cx="40" cy="45" r="3" fill="#2B2118" />
          <circle cx="56" cy="45" r="3" fill="#2B2118" />
          <circle cx="39" cy="43.8" r="1" fill="#FFFFFF" />
          <circle cx="55" cy="43.8" r="1" fill="#FFFFFF" />
          <path d="M43 49L48 56L53 49Z" fill="#FACC15" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {/* Legendary: Qilin (กิเลน) */}
      {species === 'qilin' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Jade Antlers */}
          <path d="M36 28L28 13M32 21L24 19" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <path d="M60 28L68 13M64 21L72 19" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          {/* Auspicious Golden Mane */}
          <circle cx="31" cy="42" r="9" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
          <circle cx="65" cy="42" r="9" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
          {/* Emerald Body */}
          <ellipse cx="48" cy="54" rx="23" ry="21" fill="#10B981" stroke="#064E3B" strokeWidth="2.6" />
          {/* Golden Scales */}
          <ellipse cx="48" cy="62" rx="13" ry="10" fill="#A7F3D0" />
          <rect x="35" y="70" width="8" height="9" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1.8" />
          <rect x="53" y="70" width="8" height="9" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1.8" />
          {/* Noble Eyes & Whiskers */}
          <circle cx="40" cy="46" r="3.2" fill="#FEF08A" stroke="#064E3B" strokeWidth="1.8" />
          <circle cx="56" cy="46" r="3.2" fill="#FEF08A" stroke="#064E3B" strokeWidth="1.8" />
          <path d="M36 56Q48 61 60 56" stroke="#064E3B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* God: Sun God (เทพเจ้าสุริยัน) */}
      {species === 'sun_god' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Blazing Solar Halo */}
          <circle cx="48" cy="48" r="31" stroke="#FACC15" strokeWidth="3" strokeDasharray="5 4" opacity="0.9" />
          {/* Solar Mane */}
          <path
            d="M48 16L54 27L66 22L63 35L76 38L67 48L76 58L63 61L66 74L54 69L48 80L42 69L30 74L33 61L20 58L29 48L20 38L33 35L30 22L42 27Z"
            fill="#F59E0B"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Radiant Core */}
          <circle cx="48" cy="50" r="19" fill="#FEF08A" stroke="#B91C1C" strokeWidth="2.4" />
          {/* Forehead Sun Gem */}
          <polygon points="48,34 52,40 48,45 44,40" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.5" />
          {/* Divine Eyes */}
          <circle cx="40" cy="49" r="3.2" fill="#7F1D1D" />
          <circle cx="56" cy="49" r="3.2" fill="#7F1D1D" />
          <circle cx="39" cy="47.8" r="1.2" fill="#FEF08A" />
          <circle cx="55" cy="47.8" r="1.2" fill="#FEF08A" />
          <path d="M42 58Q48 62 54 58" stroke="#991B1B" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* God: Primal Beast (อสูรบรรพกาล) */}
      {species === 'primal_beast' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Massive Cosmic Horns */}
          <path d="M31 36C18 24 18 10 30 14C28 22 33 26 38 30Z" fill="#FACC15" stroke="#7F1D1D" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M65 36C78 24 78 10 66 14C68 22 63 26 58 30Z" fill="#FACC15" stroke="#7F1D1D" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Ancient Obsidian-Crimson Body */}
          <ellipse cx="48" cy="54" rx="25" ry="23" fill="#7F1D1D" stroke="#450A0A" strokeWidth="2.8" />
          {/* Glowing Runes */}
          <path d="M48 34L54 42L48 48L42 42Z" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.5" />
          <ellipse cx="48" cy="64" rx="14" ry="10" fill="#991B1B" stroke="#F59E0B" strokeWidth="1.5" />
          {/* Glowing Golden Eyes */}
          <path d="M34 45L43 49" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M62 45L53 49" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="39" cy="51" r="3.4" fill="#FDE047" />
          <circle cx="57" cy="51" r="3.4" fill="#FDE047" />
          {/* Fangs */}
          <path d="M38 60H58" stroke="#450A0A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M41 60L44 66L47 60M49 60L52 66L55 60" fill="#FEF08A" />
        </g>
      )}

      {/* godS: Lightning Sovereign (ราชันย์สายฟ้าทองคำ) */}
      {species === 'lightning_sovereign' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Electric Golden Wings */}
          <path d="M26 52L8 24L22 32L14 14L34 36Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M70 52L88 24L74 32L82 14L62 36Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Thunder Armor Body */}
          <ellipse cx="48" cy="54" rx="23" ry="22" fill="#F59E0B" stroke="#78350F" strokeWidth="2.8" />
          <ellipse cx="48" cy="60" rx="14" ry="12" fill="#FEF08A" />
          {/* Lightning Chest Crest */}
          <polygon points="49,47 43,57 48,57 45,67 54,55 49,55" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Glowing Electric Eyes */}
          <circle cx="38" cy="45" r="3.6" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.8" />
          <circle cx="58" cy="45" r="3.6" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.8" />
          <circle cx="38" cy="45" r="1.5" fill="#0284C7" />
          <circle cx="58" cy="45" r="1.5" fill="#0284C7" />
          {/* Lightning Horns */}
          <polygon points="33,31 24,12 37,22 33,10 42,27" fill="#FEF08A" stroke="#854D0E" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="63,31 72,12 59,22 63,10 54,27" fill="#FEF08A" stroke="#854D0E" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}

      {/* godSS: Cosmic Emperor (จักรพรรดิจักรวาล) */}
      {species === 'cosmic_emperor' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Orbiting Nebula Rings */}
          <ellipse cx="48" cy="54" rx="34" ry="11" transform="rotate(-18 48 54)" stroke="#C084FC" strokeWidth="2.8" opacity="0.85" />
          <ellipse cx="48" cy="54" rx="34" ry="11" transform="rotate(18 48 54)" stroke="#38BDF8" strokeWidth="2.2" opacity="0.75" />
          {/* Cosmic Void Cloak & Body */}
          <path d="M24 68C22 44 33 30 48 30C63 30 74 44 72 68L60 76H36Z" fill="#4C1D95" stroke="#1E1B4B" strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="48" cy="50" r="18" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="2.2" />
          {/* Third Eye Cosmic Core */}
          <polygon points="48,34 53,41 48,47 43,41" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
          {/* Glowing Nebula Eyes */}
          <circle cx="40" cy="49" r="3.4" fill="#FDE047" />
          <circle cx="56" cy="49" r="3.4" fill="#FDE047" />
          <circle cx="39" cy="48" r="1.2" fill="#FFFFFF" />
          <circle cx="55" cy="48" r="1.2" fill="#FFFFFF" />
          {/* Star Crest */}
          <path d="M41 59Q48 64 55 59" stroke="#E9D5FF" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* godSSS: Astral Deity (มหาเทพคอสมิกรุ้ง) */}
      {species === 'astral_deity' && (
        <g transform={isBaby ? 'translate(5, 6) scale(0.9)' : undefined}>
          {/* Six-Winged Celestial Rainbow Halo */}
          <path d="M26 42L6 20L18 38L8 46L28 52Z" fill="#F472B6" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <path d="M70 42L90 20L78 38L88 46L68 52Z" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 58L10 64L20 74L34 64Z" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M68 58L86 64L76 74L62 64Z" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Radiant Astral Body */}
          <circle cx="48" cy="52" r="22" fill={`url(#cosmicRainbow-${uid})`} stroke="#FFFFFF" strokeWidth="2.8" />
          <circle cx="48" cy="52" r="14" fill="#FFFDF7" opacity="0.92" />
          {/* Astral Star Gem */}
          <polygon points="48,37 51,44 58,44 52,48 54,55 48,51 42,55 44,48 38,44 45,44" fill="#F43F5E" stroke="#FACC15" strokeWidth="1.4" />
          {/* Celestial Eyes */}
          <circle cx="41" cy="54" r="3" fill="#312E81" />
          <circle cx="55" cy="54" r="3" fill="#312E81" />
          <circle cx="40" cy="53" r="1.1" fill="#FFFFFF" />
          <circle cx="54" cy="53" r="1.1" fill="#FFFFFF" />
          <path d="M43 61Q48 65 53 61" stroke="#6D28D9" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* Legendary golden crown */}
      {resolvedRarity === 'Legendary' && (
        <path
          d="M36 20L40 9L48 16L56 9L60 20H36Z"
          fill="#FACC15"
          stroke="#854D0E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* God divine crimson-gold crown */}
      {resolvedRarity === 'God' && (
        <g>
          <path
            d="M32 19L37 6L44 14L48 4L52 14L59 6L64 19H32Z"
            fill="#FACC15"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="14" r="2.6" fill="#EF4444" />
        </g>
      )}

      {/* godS Thunder Crown */}
      {resolvedRarity === 'godS' && (
        <g>
          <path
            d="M30 19L36 5L44 13L48 2L52 13L60 5L66 19H30Z"
            fill="#FEF08A"
            stroke="#B45309"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="13" r="3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      )}

      {/* godSS Cosmic Crown */}
      {resolvedRarity === 'godSS' && (
        <g>
          <path
            d="M29 19L35 5L43 13L48 2L53 13L61 5L67 19H29Z"
            fill="#A855F7"
            stroke="#E9D5FF"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="13" r="3.2" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      )}

      {/* godSSS Rainbow Celestial Crown */}
      {resolvedRarity === 'godSSS' && (
        <g>
          <path
            d="M27 20L33 4L42 13L48 1L54 13L63 4L69 20H27Z"
            fill={`url(#cosmicRainbow-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="13" r="3.4" fill="#FFFFFF" stroke="#F43F5E" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
};

export const BossSprite: React.FC<{ bossId: string; size?: number; className?: string }> = ({
  bossId,
  size = 132,
  className = '',
}) => {
  if (bossId === 'deadly_forest' || bossId === 'slime_king') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="102" rx="42" ry="10" fill="#14532D" opacity="0.35" />
        <path d="M42 32L46 16L60 26L74 16L78 32H42Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.6" strokeLinejoin="round" />
        <path
          d="M20 74C20 44 38 30 60 30C82 30 100 44 100 74C100 94 84 98 60 98C36 98 20 94 20 74Z"
          fill="#16A34A"
          stroke="#14532D"
          strokeWidth="3"
        />
        <ellipse cx="42" cy="50" rx="9" ry="5" transform="rotate(-24 42 50)" fill="#86EFAC" opacity="0.65" />
        <path d="M38 56L50 61" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M82 56L70 61" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="44" cy="64" r="4.5" fill="#FEF08A" stroke="#14532D" strokeWidth="2" />
        <circle cx="76" cy="64" r="4.5" fill="#FEF08A" stroke="#14532D" strokeWidth="2" />
        <path d="M47 77Q60 71 73 77" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'dragon_nest' || bossId === 'inferno_wyrm') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="#F59E0B" opacity="0.18" />
        <ellipse cx="60" cy="104" rx="42" ry="10" fill="#7C2D12" opacity="0.35" />
        <path d="M30 56L8 24L28 32L18 14L44 42Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M90 56L112 24L92 32L102 14L76 42Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M40 30L28 10L48 24Z" fill="#FACC15" stroke="#78350F" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M80 30L92 10L72 24Z" fill="#FACC15" stroke="#78350F" strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="60" cy="64" rx="31" ry="30" fill="#DC2626" stroke="#450A0A" strokeWidth="3" />
        <ellipse cx="60" cy="74" rx="18" ry="15" fill="#FDE047" />
        <circle cx="47" cy="55" r="4.5" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
        <circle cx="73" cy="55" r="4.5" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
        <path d="M46 70H74" stroke="#450A0A" strokeWidth="3" strokeLinecap="round" />
        <path d="M49 70L53 78L57 70M63 70L67 78L71 70" fill="#FFFFFF" />
      </svg>
    );
  }

  if (bossId === 'fat_hound_chase') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="104" rx="44" ry="10" fill="#78350F" opacity="0.26" />
        {/* Chubby Hound Body */}
        <ellipse cx="60" cy="70" rx="38" ry="29" fill="#D97706" stroke="#78350F" strokeWidth="3" />
        <ellipse cx="60" cy="77" rx="25" ry="19" fill="#FDE68A" />
        {/* Floppy Ears */}
        <ellipse cx="26" cy="48" rx="9" ry="16" transform="rotate(-18 26 48)" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
        <ellipse cx="94" cy="48" rx="9" ry="16" transform="rotate(18 94 48)" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
        {/* Big Round Head */}
        <circle cx="60" cy="52" r="26" fill="#F59E0B" stroke="#78350F" strokeWidth="3" />
        {/* Spiked Collar */}
        <path d="M35 72Q60 80 85 72" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
        <polygon points="46,75 49,81 43,81" fill="#E2E8F0" />
        <polygon points="60,77 63,83 57,83" fill="#E2E8F0" />
        <polygon points="74,75 77,81 71,81" fill="#E2E8F0" />
        {/* Angry Brows & Eyes */}
        <path d="M40 42L53 47" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 42L67 47" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
        <circle cx="48" cy="49" r="3.6" fill="#1C1917" />
        <circle cx="72" cy="49" r="3.6" fill="#1C1917" />
        {/* Snout & Fangs */}
        <ellipse cx="60" cy="60" rx="13" ry="9" fill="#FEF3C7" stroke="#78350F" strokeWidth="2" />
        <ellipse cx="60" cy="56" rx="5.5" ry="3.8" fill="#1C1917" />
        <polygon points="52,66 55,61 58,66" fill="#FFFFFF" />
        <polygon points="62,66 65,61 68,66" fill="#FFFFFF" />
      </svg>
    );
  }

  if (bossId === 'skinny_flying_dog') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="108" rx="30" ry="6" fill="#0369A1" opacity="0.22" />
        {/* Bat/Sky Wings */}
        <path d="M40 56L8 30L16 54L6 66L36 66Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M80 56L112 30L104 54L114 66L84 66Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Lean Agile Body */}
        <ellipse cx="60" cy="66" rx="16" ry="26" fill="#0284C7" stroke="#0C4A6E" strokeWidth="2.8" />
        <ellipse cx="60" cy="69" rx="9" ry="17" fill="#BAE6FD" />
        {/* Pointed Ears & Narrow Snout */}
        <polygon points="44,35 38,14 55,28" fill="#0369A1" stroke="#0C4A6E" strokeWidth="2.3" strokeLinejoin="round" />
        <polygon points="76,35 82,14 65,28" fill="#0369A1" stroke="#0C4A6E" strokeWidth="2.3" strokeLinejoin="round" />
        <ellipse cx="60" cy="42" rx="18" ry="15" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="2.8" />
        <circle cx="52" cy="40" r="3.4" fill="#FEF08A" stroke="#0C4A6E" strokeWidth="1.4" />
        <circle cx="68" cy="40" r="3.4" fill="#FEF08A" stroke="#0C4A6E" strokeWidth="1.4" />
        <ellipse cx="60" cy="49" rx="7" ry="4.5" fill="#E0F2FE" />
        <circle cx="60" cy="47" r="2.8" fill="#0F172A" />
        {/* Wind Swirls */}
        <path d="M18 82Q34 76 44 84" stroke="#7DD3FC" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M76 84Q88 76 102 82" stroke="#7DD3FC" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'chubby_housekeeper') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="105" rx="42" ry="9" fill="#78350F" opacity="0.28" />
        {/* Giant Broom */}
        <line x1="20" y1="22" x2="98" y2="94" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
        <path d="M84 78L108 92L94 106L74 90Z" fill="#FBBF24" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Round Apron Dress */}
        <path d="M26 96C24 66 36 52 60 52C84 52 96 66 94 96Z" fill="#7C3AED" stroke="#4C1D95" strokeWidth="3" />
        <path d="M38 96C38 74 46 60 60 60C74 60 82 74 82 96Z" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="2" />
        {/* Hair Bun & Head */}
        <circle cx="60" cy="20" r="10" fill="#451A03" stroke="#292524" strokeWidth="2" />
        <circle cx="60" cy="42" r="21" fill="#FED7AA" stroke="#7C2D12" strokeWidth="2.8" />
        {/* Kerchief Headband */}
        <path d="M39 36Q60 22 81 36" fill="#EC4899" stroke="#9D174D" strokeWidth="2.2" />
        {/* Fierce Brows & Eyes */}
        <path d="M46 39L56 42" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M74 39L64 42" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="51" cy="44" r="3" fill="#1C1917" />
        <circle cx="69" cy="44" r="3" fill="#1C1917" />
        <path d="M52 53Q60 49 68 53" stroke="#9A3412" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'hell_ex_wife') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="55" fill="#DC2626" opacity="0.22" />
        <circle cx="60" cy="60" r="48" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="6 4" opacity="0.8" />
        <ellipse cx="60" cy="105" rx="40" ry="8" fill="#450A0A" opacity="0.45" />
        {/* Devil Horns & Flame Hair */}
        <path d="M38 34L22 10L48 24Z" fill="#991B1B" stroke="#FDE047" strokeWidth="2" strokeLinejoin="round" />
        <path d="M82 34L98 10L72 24Z" fill="#991B1B" stroke="#FDE047" strokeWidth="2" strokeLinejoin="round" />
        <path d="M28 60C22 34 38 22 60 22C82 22 98 34 92 60Z" fill="#450A0A" stroke="#EF4444" strokeWidth="2.5" />
        {/* Crimson Gown */}
        <path d="M34 98L42 62H78L86 98Z" fill="#7F1D1D" stroke="#FDE047" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Face */}
        <circle cx="60" cy="47" r="19" fill="#FEE2E2" stroke="#7F1D1D" strokeWidth="2.8" />
        {/* Glowing Crimson Eyes */}
        <path d="M45 41L56 45" stroke="#7F1D1D" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M75 41L64 45" stroke="#7F1D1D" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="51" cy="47" r="3.5" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.2" />
        <circle cx="69" cy="47" r="3.5" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.2" />
        {/* Wicked Grin */}
        <path d="M51 55Q60 61 69 55" stroke="#991B1B" strokeWidth="2.6" strokeLinecap="round" />
        {/* Aura Sparks */}
        <polygon points="20,48 24,54 20,60 16,54" fill="#FDE047" />
        <polygon points="100,48 104,54 100,60 96,54" fill="#FDE047" />
      </svg>
    );
  }

  if (bossId === 'abyss_hell') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="54" fill="#9333EA" opacity="0.22" />
        <circle cx="60" cy="60" r="46" stroke="#EF4444" strokeWidth="2" strokeDasharray="6 4" opacity="0.7" />
        <ellipse cx="60" cy="105" rx="42" ry="9" fill="#1E1B4B" opacity="0.45" />
        <path d="M34 40C18 24 16 12 28 8C28 20 38 28 46 34Z" fill="#1E1B4B" stroke="#F43F5E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M86 40C102 24 104 12 92 8C92 20 82 28 74 34Z" fill="#1E1B4B" stroke="#F43F5E" strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="60" cy="64" rx="33" ry="31" fill="#311042" stroke="#F43F5E" strokeWidth="3" />
        <path d="M36 52L50 58" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" />
        <path d="M84 52L70 58" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" />
        <circle cx="46" cy="62" r="4.5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="74" cy="62" r="4.5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
        <polygon points="60,42 66,50 60,56 54,50" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.5" />
        <path d="M46 78L52 73L60 78L68 73L74 78" stroke="#FCA5A5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (bossId === 'god_temple' || bossId === 'eclipse_titan') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill="#EF4444" opacity="0.24" />
        <circle cx="60" cy="60" r="48" stroke="#FACC15" strokeWidth="3" strokeDasharray="7 5" />
        <ellipse cx="60" cy="105" rx="42" ry="9" fill="#3B0764" opacity="0.4" />
        <path d="M34 32L18 8L44 22L60 6L76 22L102 8L86 32Z" fill="#FACC15" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="60" cy="65" rx="34" ry="31" fill="#4C0519" stroke="#FACC15" strokeWidth="3.2" />
        <polygon points="60,39 68,49 60,58 52,49" fill="#EF4444" stroke="#FEF08A" strokeWidth="2" />
        <circle cx="45" cy="60" r="5" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.5" />
        <circle cx="75" cy="60" r="5" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.5" />
        <path d="M43 76Q60 70 77 76" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'extreme_abyss_1' || bossId === 'extreme_abyss_2') {
    const isStage2 = bossId === 'extreme_abyss_2';
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill={isStage2 ? '#DC2626' : '#991B1B'} opacity="0.24" />
        <circle cx="60" cy="60" r="47" stroke={isStage2 ? '#F97316' : '#F43F5E'} strokeWidth="2.5" strokeDasharray="6 4" />
        <ellipse cx="60" cy="106" rx="42" ry="8" fill="#18080A" opacity="0.55" />
        <path d="M28 42L10 14L38 26Z" fill="#1F1215" stroke="#F97316" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M92 42L110 14L82 26Z" fill="#1F1215" stroke="#F97316" strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="60" cy="64" rx="34" ry="30" fill={isStage2 ? '#450A0A' : '#29151A'} stroke="#FB7185" strokeWidth="3" />
        <path d="M36 50L52 57" stroke="#FDBA74" strokeWidth="3" strokeLinecap="round" />
        <path d="M84 50L68 57" stroke="#FDBA74" strokeWidth="3" strokeLinecap="round" />
        <circle cx="46" cy="61" r="4.8" fill="#F97316" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="74" cy="61" r="4.8" fill="#F97316" stroke="#FEF08A" strokeWidth="1.5" />
        <polygon points="60,36 67,46 60,55 53,46" fill="#EF4444" stroke="#FDE047" strokeWidth="1.6" />
        <path d="M44 79L52 74L60 79L68 74L76 79" stroke="#FDBA74" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (bossId === 'extreme_abyss_3' || bossId === 'extreme_abyss_4') {
    const isStage4 = bossId === 'extreme_abyss_4';
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill={isStage4 ? '#7E22CE' : '#BE123C'} opacity="0.28" />
        <circle cx="60" cy="60" r="49" stroke="#C084FC" strokeWidth="2.8" strokeDasharray="8 4" />
        <ellipse cx="60" cy="106" rx="44" ry="8" fill="#0F0720" opacity="0.6" />
        <path d="M24 62L6 34L32 42L24 18L48 36Z" fill={isStage4 ? '#3B0764' : '#4C0519'} stroke="#E879F9" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M96 62L114 34L88 42L96 18L72 36Z" fill={isStage4 ? '#3B0764' : '#4C0519'} stroke="#E879F9" strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="60" cy="64" rx="33" ry="32" fill="#180929" stroke={isStage4 ? '#C084FC' : '#F43F5E'} strokeWidth="3.2" />
        <polygon points="60,24 68,38 60,48 52,38" fill="#FDE047" stroke="#7E22CE" strokeWidth="1.8" />
        <circle cx="45" cy="59" r="5" fill="#E879F9" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="75" cy="59" r="5" fill="#E879F9" stroke="#FEF08A" strokeWidth="1.5" />
        <path d="M44 77Q60 71 76 77" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'extreme_abyss_5') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="58" fill="#F43F5E" opacity="0.26" />
        <circle cx="60" cy="60" r="52" stroke="#FDE047" strokeWidth="3" strokeDasharray="7 4" />
        <circle cx="60" cy="60" r="44" stroke="#E879F9" strokeWidth="2" opacity="0.85" />
        <ellipse cx="60" cy="107" rx="45" ry="8" fill="#090314" opacity="0.7" />
        <path d="M18 58L4 24L34 38L26 10L50 32Z" fill="#2E1065" stroke="#FDE047" strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M102 58L116 24L86 38L94 10L70 32Z" fill="#2E1065" stroke="#FDE047" strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M36 30L22 6L46 20L60 4L74 20L98 6L84 30Z" fill="#FACC15" stroke="#7F1D1D" strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="60" cy="65" rx="34" ry="31" fill="#1A0629" stroke="#FDE047" strokeWidth="3.2" />
        <polygon points="60,39 69,49 60,58 51,49" fill="#F43F5E" stroke="#FEF08A" strokeWidth="2" />
        <circle cx="44" cy="61" r="5.2" fill="#FEF08A" stroke="#EF4444" strokeWidth="1.6" />
        <circle cx="76" cy="61" r="5.2" fill="#FEF08A" stroke="#EF4444" strokeWidth="1.6" />
        <path d="M42 78Q60 71 78 78" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  // Fallback Boss Sprite
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="60" cy="104" rx="42" ry="10" fill="#4C1D95" opacity="0.3" />
      <path d="M30 56L10 30L28 36L20 20L44 44Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M90 56L110 30L92 36L100 20L76 44Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="60" cy="64" rx="30" ry="30" fill="#EF4444" stroke="#7F1D1D" strokeWidth="3" />
      <ellipse cx="60" cy="74" rx="18" ry="15" fill="#FDE047" />
      <circle cx="47" cy="56" r="4" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
      <circle cx="73" cy="56" r="4" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
      <path d="M48 70H72" stroke="#450A0A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};

interface GearSpriteProps {
  defId: string;
  size?: number;
  enhanceLevel?: number;
  className?: string;
}

export const GearSprite: React.FC<GearSpriteProps> = ({
  defId,
  size = 44,
  enhanceLevel = 0,
  className = '',
}) => {
  const isWeapon = defId.includes('weapon');
  const tier = defId.endsWith('_5')
    ? 5
    : defId.endsWith('_4')
    ? 4
    : defId.endsWith('_3')
    ? 3
    : defId.endsWith('_2')
    ? 2
    : 1;

  const palette =
    tier === 5
      ? { primary: '#9333EA', secondary: '#FDE047', stroke: '#4A044E', aura: '#FDF4FF' }
      : tier === 4
      ? { primary: '#EF4444', secondary: '#FACC15', stroke: '#7F1D1D', aura: '#FEE2E2' }
      : tier === 3
      ? { primary: '#F59E0B', secondary: '#FEF08A', stroke: '#78350F', aura: '#FEF3C7' }
      : tier === 2
      ? { primary: '#0EA5E9', secondary: '#BAE6FD', stroke: '#0C4A6E', aura: '#E0F2FE' }
      : { primary: '#94A3B8', secondary: '#E2E8F0', stroke: '#334155', aura: '#F1F5F9' };

  const auraRingColor =
    enhanceLevel >= 18
      ? '#EC4899'
      : enhanceLevel >= 13
      ? '#F59E0B'
      : enhanceLevel >= 8
      ? '#38BDF8'
      : tier === 5
      ? '#C026D3'
      : null;

  if (isWeapon) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill={palette.aura} />
        {auraRingColor && (
          <circle
            cx="32"
            cy="32"
            r="27"
            stroke={auraRingColor}
            strokeWidth="2.2"
            strokeDasharray={tier === 5 ? '5 3' : undefined}
          />
        )}
        {/* Diagonal Sword / Spear */}
        <path
          d="M46 12L52 18L28 42L22 36Z"
          fill={palette.primary}
          stroke={palette.stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M46 12L52 12L52 18L30 40L24 34Z"
          fill={palette.secondary}
          opacity="0.78"
        />
        {/* Crossguard */}
        <path d="M18 32L32 46" stroke={palette.stroke} strokeWidth="5" strokeLinecap="round" />
        <path d="M18 32L32 46" stroke={palette.secondary} strokeWidth="2.5" strokeLinecap="round" />
        {/* Hilt */}
        <line x1="23" y1="41" x2="14" y2="50" stroke={palette.stroke} strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="13" cy="51" r="3.5" fill={palette.secondary} stroke={palette.stroke} strokeWidth="1.8" />
        {tier >= 3 && (
          <polygon points="18,16 20,21 25,23 20,25 18,30 16,25 11,23 16,21" fill={palette.secondary} />
        )}
        {tier === 5 && (
          <polygon points="48,42 50,46 54,48 50,50 48,54 46,50 42,48 46,46" fill="#F43F5E" />
        )}
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill={palette.aura} />
      {auraRingColor && (
        <circle
          cx="32"
          cy="32"
          r="27"
          stroke={auraRingColor}
          strokeWidth="2.2"
          strokeDasharray={tier === 5 ? '5 3' : undefined}
        />
      )}
      {/* Armor / Shield */}
      <path
        d="M18 16H46V31C46 43 32 51 32 51C32 51 18 43 18 31V16Z"
        fill={palette.primary}
        stroke={palette.stroke}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M23 21H41V31C41 39 32 45 32 45C32 45 23 39 23 31V21Z"
        fill={palette.secondary}
        opacity="0.88"
      />
      <polygon
        points="32,24 37,31 32,38 27,31"
        fill={palette.primary}
        stroke={palette.stroke}
        strokeWidth="1.6"
      />
      {tier >= 3 && (
        <circle cx="48" cy="18" r="3.5" fill={palette.secondary} stroke={palette.stroke} strokeWidth="1.2" />
      )}
      {tier === 5 && (
        <circle cx="16" cy="18" r="3.2" fill="#F43F5E" stroke="#4A044E" strokeWidth="1.2" />
      )}
    </svg>
  );
};

export const TowerMonsterSprite: React.FC<{
  spriteId: TowerEnemySpriteId;
  size?: number;
  isBoss?: boolean;
  className?: string;
}> = ({ spriteId, size = 76, isBoss = false, className = '' }) => {
  if (spriteId === 'guardian' || isBoss) {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill="#09090B" opacity="0.55" />
        <circle cx="60" cy="60" r="52" stroke="#DC2626" strokeWidth="3.5" strokeDasharray="8 4" />
        <circle cx="60" cy="60" r="44" stroke="#7F1D1D" strokeWidth="2" />
        <ellipse cx="60" cy="106" rx="44" ry="9" fill="#000000" opacity="0.6" />
        {/* Obsidian Giant Wings */}
        <path d="M28 58L6 20L24 30L14 10L42 40Z" fill="#18181B" stroke="#EF4444" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M92 58L114 20L96 30L106 10L78 40Z" fill="#18181B" stroke="#EF4444" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Demonic Crimson Crown Horns */}
        <path d="M36 32L20 6L46 24L60 8L74 24L100 6L84 32Z" fill="#991B1B" stroke="#FCA5A5" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Armored Obsidian Torso */}
        <ellipse cx="60" cy="68" rx="34" ry="30" fill="#18181B" stroke="#DC2626" strokeWidth="3.2" />
        <path d="M40 72L60 88L80 72L60 56Z" fill="#7F1D1D" stroke="#EF4444" strokeWidth="2" />
        {/* Glowing Crimson Eyes */}
        <path d="M38 52L52 57" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" />
        <path d="M82 52L68 57" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" />
        <circle cx="46" cy="60" r="4.5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="74" cy="60" r="4.5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
        {/* Jagged Crimson Mouth */}
        <path d="M44 77L51 73L60 78L69 73L76 77" stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (spriteId === 'slime') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="82" rx="30" ry="7" fill="#0F172A" opacity="0.35" />
        <path d="M18 62C18 36 30 26 48 26C66 26 78 36 78 62C78 76 66 80 48 80C30 80 18 76 18 62Z" fill="#22C55E" stroke="#14532D" strokeWidth="3" />
        <ellipse cx="35" cy="40" rx="7" ry="4" transform="rotate(-20 35 40)" fill="#BBF7D0" opacity="0.7" />
        <circle cx="38" cy="52" r="4" fill="#FEF08A" stroke="#14532D" strokeWidth="1.8" />
        <circle cx="58" cy="52" r="4" fill="#FEF08A" stroke="#14532D" strokeWidth="1.8" />
        <path d="M40 63Q48 58 56 63" stroke="#14532D" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (spriteId === 'goblin') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="84" rx="26" ry="6" fill="#0F172A" opacity="0.35" />
        <polygon points="22,42 8,32 24,52" fill="#84CC16" stroke="#365314" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="74,42 88,32 72,52" fill="#84CC16" stroke="#365314" strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="48" cy="68" rx="18" ry="15" fill="#78350F" stroke="#451A03" strokeWidth="2.4" />
        <circle cx="48" cy="44" r="20" fill="#84CC16" stroke="#365314" strokeWidth="2.8" />
        <path d="M35 38L44 42" stroke="#365314" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M61 38L52 42" stroke="#365314" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="40" cy="44" r="3.4" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.2" />
        <circle cx="56" cy="44" r="3.4" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.2" />
        <path d="M40 53H56" stroke="#365314" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="42,53 44,48 46,53" fill="#FFFFFF" />
        <polygon points="50,53 52,48 54,53" fill="#FFFFFF" />
      </svg>
    );
  }

  if (spriteId === 'bat') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="84" rx="22" ry="5" fill="#0F172A" opacity="0.3" />
        <path d="M34 46L8 24L16 44L6 54L30 56Z" fill="#6D28D9" stroke="#2E1065" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M62 46L88 24L80 44L90 54L66 56Z" fill="#6D28D9" stroke="#2E1065" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="36,30 32,14 44,26" fill="#4C1D95" stroke="#2E1065" strokeWidth="2" />
        <polygon points="60,30 64,14 52,26" fill="#4C1D95" stroke="#2E1065" strokeWidth="2" />
        <circle cx="48" cy="48" r="18" fill="#5B21B6" stroke="#1E1B4B" strokeWidth="2.6" />
        <circle cx="41" cy="46" r="3.4" fill="#F43F5E" />
        <circle cx="55" cy="46" r="3.4" fill="#F43F5E" />
        <polygon points="43,54 45,60 47,54" fill="#FFFFFF" />
        <polygon points="49,54 51,60 53,54" fill="#FFFFFF" />
      </svg>
    );
  }

  if (spriteId === 'golem') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="84" rx="30" ry="7" fill="#0F172A" opacity="0.4" />
        <rect x="24" y="24" width="48" height="54" rx="12" fill="#57534E" stroke="#1C1917" strokeWidth="3" />
        <rect x="12" y="38" width="12" height="28" rx="5" fill="#78716C" stroke="#1C1917" strokeWidth="2.4" />
        <rect x="72" y="38" width="12" height="28" rx="5" fill="#78716C" stroke="#1C1917" strokeWidth="2.4" />
        <polygon points="48,30 56,38 48,46 40,38" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.4" />
        <rect x="34" y="48" width="10" height="5" rx="2" fill="#FDE047" />
        <rect x="52" y="48" width="10" height="5" rx="2" fill="#FDE047" />
        <path d="M36 64H60" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (spriteId === 'drake') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
        <ellipse cx="48" cy="84" rx="28" ry="6" fill="#0F172A" opacity="0.4" />
        <path d="M26 46L8 20L24 28L18 14L38 36Z" fill="#DC2626" stroke="#450A0A" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M70 46L88 20L72 28L78 14L58 36Z" fill="#DC2626" stroke="#450A0A" strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="48" cy="54" rx="22" ry="23" fill="#B91C1C" stroke="#450A0A" strokeWidth="2.8" />
        <ellipse cx="48" cy="62" rx="13" ry="12" fill="#FB923C" />
        <circle cx="39" cy="46" r="3.6" fill="#FEF08A" stroke="#450A0A" strokeWidth="1.4" />
        <circle cx="57" cy="46" r="3.6" fill="#FEF08A" stroke="#450A0A" strokeWidth="1.4" />
        <path d="M38 56H58" stroke="#450A0A" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Dark Knight
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <ellipse cx="48" cy="84" rx="28" ry="6" fill="#0F172A" opacity="0.45" />
      <path d="M26 78L32 42H64L70 78Z" fill="#312E81" stroke="#0F172A" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M34 26L22 10L38 20L48 10L58 20L74 10L62 26Z" fill="#A855F7" stroke="#1E1B4B" strokeWidth="2" strokeLinejoin="round" />
      <rect x="31" y="24" width="34" height="28" rx="9" fill="#1E1B4B" stroke="#A855F7" strokeWidth="2.6" />
      <rect x="37" y="36" width="22" height="6" rx="3" fill="#09090B" />
      <circle cx="42" cy="39" r="2.2" fill="#F43F5E" />
      <circle cx="54" cy="39" r="2.2" fill="#F43F5E" />
    </svg>
  );
};


