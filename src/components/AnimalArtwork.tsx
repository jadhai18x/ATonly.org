import React from 'react';
import { AnimalRarity, AnimalSpeciesId } from '../types/game';

interface AnimalSpriteProps {
  species: AnimalSpeciesId;
  size?: number;
  rarity?: AnimalRarity;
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
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Rarity soft glow */}
      {rarity === 'หายาก' && (
        <circle cx="48" cy="50" r="36" fill="#FDE047" opacity="0.28" />
      )}
      {rarity === 'ตำนาน' && (
        <circle cx="48" cy="50" r="38" fill="#C084FC" opacity="0.28" />
      )}

      {/* Ground shadow */}
      <ellipse cx="48" cy="81" rx="25" ry="7" fill="#3B2818" opacity="0.2" />

      {species === 'pig' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          {/* Ears */}
          <path d="M26 30L22 16L36 24Z" fill="#F9A8D4" stroke="#831843" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M70 30L74 16L60 24Z" fill="#F9A8D4" stroke="#831843" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="48" cy="54" rx="26" ry="23" fill="#FBCFE8" stroke="#831843" strokeWidth="2.6" />
          {/* Little hooves */}
          <rect x="33" y="70" width="9" height="9" rx="4" fill="#F472B6" stroke="#831843" strokeWidth="2.2" />
          <rect x="54" y="70" width="9" height="9" rx="4" fill="#F472B6" stroke="#831843" strokeWidth="2.2" />
          {/* Eyes */}
          <circle cx="38" cy="45" r="3.2" fill="#2B2118" />
          <circle cx="58" cy="45" r="3.2" fill="#2B2118" />
          <circle cx="37" cy="43.8" r="1.1" fill="#FFFFFF" />
          <circle cx="57" cy="43.8" r="1.1" fill="#FFFFFF" />
          {/* Snout */}
          <ellipse cx="48" cy="55" rx="11" ry="8" fill="#F472B6" stroke="#831843" strokeWidth="2.3" />
          <circle cx="44" cy="55" r="2" fill="#831843" />
          <circle cx="52" cy="55" r="2" fill="#831843" />
        </g>
      )}

      {species === 'sheep' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          {/* Fluffy wool body */}
          <circle cx="32" cy="46" r="14" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="64" cy="46" r="14" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="48" cy="34" r="15" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="36" cy="60" r="13" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="60" cy="60" r="13" fill="#FFFDF7" stroke="#475569" strokeWidth="2.4" />
          <circle cx="48" cy="52" r="20" fill="#FFFDF7" />
          {/* Hooves */}
          <rect x="35" y="70" width="8" height="9" rx="3.5" fill="#334155" />
          <rect x="53" y="70" width="8" height="9" rx="3.5" fill="#334155" />
          {/* Ears */}
          <ellipse cx="27" cy="45" rx="7" ry="4" transform="rotate(-20 27 45)" fill="#FDE2C8" stroke="#475569" strokeWidth="2.2" />
          <ellipse cx="69" cy="45" rx="7" ry="4" transform="rotate(20 69 45)" fill="#FDE2C8" stroke="#475569" strokeWidth="2.2" />
          {/* Face */}
          <ellipse cx="48" cy="49" rx="15" ry="13" fill="#FDE2C8" stroke="#475569" strokeWidth="2.4" />
          {/* Top wool puff */}
          <circle cx="48" cy="36" r="7" fill="#FFFDF7" stroke="#475569" strokeWidth="2" />
          {/* Eyes & Smile */}
          <circle cx="42" cy="48" r="2.8" fill="#1E293B" />
          <circle cx="54" cy="48" r="2.8" fill="#1E293B" />
          <path d="M45 55Q48 58 51 55" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {species === 'chick' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          {/* Legs */}
          <path d="M41 72V79M55 72V79" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          {/* Crest */}
          <path d="M45 24C43 16 49 14 51 21C54 16 58 19 54 25" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          {/* Round body */}
          <ellipse cx="48" cy="52" rx="23" ry="22" fill="#FDE047" stroke="#A16207" strokeWidth="2.6" />
          {/* Wings */}
          <ellipse cx="25" cy="54" rx="7" ry="10" transform="rotate(14 25 54)" fill="#FACC15" stroke="#A16207" strokeWidth="2.2" />
          <ellipse cx="71" cy="54" rx="7" ry="10" transform="rotate(-14 71 54)" fill="#FACC15" stroke="#A16207" strokeWidth="2.2" />
          {/* Eyes */}
          <circle cx="39" cy="46" r="3" fill="#2B2118" />
          <circle cx="57" cy="46" r="3" fill="#2B2118" />
          <circle cx="38" cy="44.8" r="1" fill="#FFFFFF" />
          <circle cx="56" cy="44.8" r="1" fill="#FFFFFF" />
          {/* Beak */}
          <path d="M43 51L48 57L53 51Z" fill="#FB923C" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {species === 'cow' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          {/* Horns */}
          <path d="M31 28C27 20 31 16 36 22" fill="#FEF3C7" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M65 28C69 20 65 16 60 22" fill="#FEF3C7" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          {/* Ears */}
          <ellipse cx="23" cy="36" rx="8" ry="4.5" transform="rotate(-18 23 36)" fill="#FFFDF7" stroke="#334155" strokeWidth="2.2" />
          <ellipse cx="73" cy="36" rx="8" ry="4.5" transform="rotate(18 73 36)" fill="#FFFDF7" stroke="#334155" strokeWidth="2.2" />
          {/* Body */}
          <ellipse cx="48" cy="53" rx="25" ry="23" fill="#FFFDF7" stroke="#334155" strokeWidth="2.6" />
          {/* Cow patches */}
          <circle cx="33" cy="40" r="6.5" fill="#334155" opacity="0.85" />
          <circle cx="62" cy="58" r="7" fill="#334155" opacity="0.85" />
          {/* Hooves */}
          <rect x="34" y="70" width="9" height="9" rx="3.5" fill="#334155" />
          <rect x="53" y="70" width="9" height="9" rx="3.5" fill="#334155" />
          {/* Eyes */}
          <circle cx="39" cy="44" r="3" fill="#1E293B" />
          <circle cx="57" cy="44" r="3" fill="#1E293B" />
          {/* Muzzle */}
          <ellipse cx="48" cy="57" rx="14" ry="9" fill="#FECDD3" stroke="#881337" strokeWidth="2.2" />
          <circle cx="43" cy="56" r="2" fill="#881337" />
          <circle cx="53" cy="56" r="2" fill="#881337" />
        </g>
      )}

      {species === 'bunny' && (
        <g transform={isBaby ? 'translate(8, 10) scale(0.84)' : undefined}>
          {/* Long Ears */}
          <ellipse cx="38" cy="24" rx="6.5" ry="16" transform="rotate(-10 38 24)" fill="#F3E8FF" stroke="#6B21A8" strokeWidth="2.4" />
          <ellipse cx="58" cy="24" rx="6.5" ry="16" transform="rotate(10 58 24)" fill="#F3E8FF" stroke="#6B21A8" strokeWidth="2.4" />
          <ellipse cx="38" cy="25" rx="3" ry="10" transform="rotate(-10 38 25)" fill="#F9A8D4" />
          <ellipse cx="58" cy="25" rx="3" ry="10" transform="rotate(10 58 25)" fill="#F9A8D4" />
          {/* Body */}
          <ellipse cx="48" cy="56" rx="22" ry="20" fill="#FAF5FF" stroke="#6B21A8" strokeWidth="2.5" />
          {/* Paws */}
          <ellipse cx="36" cy="74" rx="6" ry="4" fill="#E9D5FF" stroke="#6B21A8" strokeWidth="2" />
          <ellipse cx="60" cy="74" rx="6" ry="4" fill="#E9D5FF" stroke="#6B21A8" strokeWidth="2" />
          {/* Eyes & Nose */}
          <circle cx="40" cy="52" r="3" fill="#3B0764" />
          <circle cx="56" cy="52" r="3" fill="#3B0764" />
          <circle cx="39" cy="50.8" r="1" fill="#FFFFFF" />
          <circle cx="55" cy="50.8" r="1" fill="#FFFFFF" />
          <ellipse cx="48" cy="57" rx="3" ry="2" fill="#F472B6" />
          <path d="M44 61Q48 64 52 61" stroke="#6B21A8" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Legendary golden crown */}
      {rarity === 'ตำนาน' && (
        <path
          d="M36 22L40 11L48 18L56 11L60 22H36Z"
          fill="#FACC15"
          stroke="#854D0E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

export const BossSprite: React.FC<{ bossId: string; size?: number; className?: string }> = ({
  bossId,
  size = 132,
  className = '',
}) => {
  if (bossId === 'slime_king') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="102" rx="42" ry="10" fill="#14532D" opacity="0.3" />
        {/* Crown */}
        <path d="M42 32L46 16L60 26L74 16L78 32H42Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2.6" strokeLinejoin="round" />
        {/* Giant Slime Body */}
        <path
          d="M20 74C20 44 38 30 60 30C82 30 100 44 100 74C100 94 84 98 60 98C36 98 20 94 20 74Z"
          fill="#22C55E"
          stroke="#14532D"
          strokeWidth="3"
        />
        <ellipse cx="42" cy="50" rx="9" ry="5" transform="rotate(-24 42 50)" fill="#86EFAC" opacity="0.65" />
        {/* Fierce cute eyes */}
        <path d="M38 56L50 61" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M82 56L70 61" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="44" cy="64" r="4.5" fill="#14532D" />
        <circle cx="76" cy="64" r="4.5" fill="#14532D" />
        <path d="M49 77Q60 71 71 77" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (bossId === 'boar_knight') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
        <ellipse cx="60" cy="102" rx="40" ry="10" fill="#27272A" opacity="0.35" />
        {/* Spiked armor back */}
        <path d="M28 48L20 32L36 38L44 20L56 34L66 18L76 34L90 24L86 44" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.6" strokeLinejoin="round" />
        {/* Boar Body */}
        <ellipse cx="60" cy="64" rx="35" ry="30" fill="#78350F" stroke="#271306" strokeWidth="3" />
        {/* Armor plate */}
        <path d="M30 62C36 46 84 46 90 62" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
        {/* Tusks */}
        <path d="M36 74C28 70 28 58 35 60" fill="#FEF3C7" stroke="#451A03" strokeWidth="2.4" />
        <path d="M84 74C92 70 92 58 85 60" fill="#FEF3C7" stroke="#451A03" strokeWidth="2.4" />
        {/* Snout */}
        <ellipse cx="60" cy="70" rx="15" ry="10" fill="#F472B6" stroke="#831843" strokeWidth="2.5" />
        <circle cx="54" cy="70" r="2.5" fill="#831843" />
        <circle cx="66" cy="70" r="2.5" fill="#831843" />
        {/* Glowing angry eyes */}
        <circle cx="44" cy="54" r="4" fill="#FACC15" stroke="#271306" strokeWidth="2" />
        <circle cx="76" cy="54" r="4" fill="#FACC15" stroke="#271306" strokeWidth="2" />
      </svg>
    );
  }

  // Ancient Harvest Dragon
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="60" cy="104" rx="42" ry="10" fill="#4C1D95" opacity="0.3" />
      {/* Dragon Wings */}
      <path d="M30 56L10 30L28 36L20 20L44 44Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M90 56L110 30L92 36L100 20L76 44Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Horns */}
      <path d="M40 32L30 14L48 26Z" fill="#FDE047" stroke="#78350F" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M80 32L90 14L72 26Z" fill="#FDE047" stroke="#78350F" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Body */}
      <ellipse cx="60" cy="64" rx="30" ry="30" fill="#EF4444" stroke="#7F1D1D" strokeWidth="3" />
      <ellipse cx="60" cy="74" rx="18" ry="15" fill="#FDE047" />
      {/* Eyes */}
      <path d="M41 48L52 53" stroke="#450A0A" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M79 48L68 53" stroke="#450A0A" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="47" cy="56" r="4" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
      <circle cx="73" cy="56" r="4" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
      {/* Dragon fangs */}
      <path d="M48 70H72" stroke="#450A0A" strokeWidth="3" strokeLinecap="round" />
      <path d="M51 70L54 76L57 70M63 70L66 76L69 70" fill="#FFFFFF" />
    </svg>
  );
};
