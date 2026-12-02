import React, { useId } from 'react';
import { AnimalRarity, AnimalSpeciesId, normalizeRarity } from '../types/game';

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
