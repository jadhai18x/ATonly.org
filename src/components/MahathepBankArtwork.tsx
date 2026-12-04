import React from 'react';

interface MahathepBankSpriteProps {
  size?: number;
  firingBeam?: boolean;
  className?: string;
}

/**
 * Secret Rescue Hero artwork ("มหาเทพแบงค์สุดหล่อ") with giant golden-rainbow aura,
 * radiant celestial wings, golden crown halo, heroic sunglasses, and divine beam stance.
 */
export const MahathepBankSprite: React.FC<MahathepBankSpriteProps> = ({
  size = 160,
  firingBeam = false,
  className = '',
}) => {
  const auraSize = Math.round(size * 1.65);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Giant Golden-Rainbow Cosmic Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full animate-aura-pulse"
        style={{
          width: auraSize,
          height: auraSize,
          background:
            'radial-gradient(circle, rgba(254,240,138,0.72) 0%, rgba(251,146,60,0.42) 34%, rgba(236,72,153,0.34) 56%, rgba(56,189,248,0.24) 72%, transparent 82%)',
        }}
      />

      {/* Spinning Rainbow-Gold Sacred Halo Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-amber-200/90 animate-aura-spin shadow-[0_0_32px_rgba(253,224,71,0.95)]"
        style={{
          width: Math.round(size * 1.38),
          height: Math.round(size * 1.38),
          background:
            'conic-gradient(from 0deg, rgba(253,224,71,0.35), rgba(244,63,94,0.28), rgba(168,85,247,0.32), rgba(56,189,248,0.3), rgba(52,211,153,0.28), rgba(253,224,71,0.35))',
        }}
      />

      {/* Crackling Golden Lightning Overlay */}
      <svg
        aria-hidden="true"
        width={auraSize}
        height={auraSize}
        viewBox="0 0 180 180"
        fill="none"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-lightning-crack"
      >
        <path
          d="M28 42 L48 64 L36 72 L56 96"
          stroke="#FEF08A"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M152 38 L132 62 L144 70 L124 96"
          stroke="#FDE047"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M34 134 L56 120 L48 136 L70 144"
          stroke="#38BDF8"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M148 134 L124 118 L132 134 L110 144"
          stroke="#F472B6"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Hero SVG Model */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        className="relative z-10 overflow-visible drop-shadow-[0_6px_22px_rgba(250,204,21,0.85)]"
      >
        <defs>
          <linearGradient id="bankWingsL" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="45%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient id="bankWingsR" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="45%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="bankCape" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id="bankArmor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>

        {/* Giant Divine Rainbow-Gold Wings */}
        <g className="animate-wing-left">
          <path
            d="M72 82 C46 58 14 26 -8 24 C-2 46 12 58 30 66 C8 62 -4 70 -8 82 C12 88 32 88 48 88 C24 94 10 106 8 118 C32 118 54 106 74 94 Z"
            fill="url(#bankWingsL)"
            stroke="#FEF08A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>
        <g className="animate-wing-right">
          <path
            d="M88 82 C114 58 146 26 168 24 C162 46 148 58 130 66 C152 62 164 70 168 82 C148 88 128 88 112 88 C136 94 150 106 152 118 C128 118 106 106 86 94 Z"
            fill="url(#bankWingsR)"
            stroke="#FEF08A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>

        {/* Ground Shadow & Radiant Pedestal */}
        <ellipse cx="80" cy="146" rx="34" ry="8" fill="#0F172A" opacity="0.4" />
        <ellipse cx="80" cy="144" rx="28" ry="6" fill="#FDE047" opacity="0.55" />

        {/* Flowing Rainbow-Gold Cape */}
        <path
          d="M52 78 L36 134 C56 140 104 140 124 134 L108 78 Z"
          fill="url(#bankCape)"
          stroke="#FEF08A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Heroic Golden Boots & Legs */}
        <rect x="64" y="114" width="12" height="24" rx="5" fill="#1E293B" stroke="#FDE047" strokeWidth="2" />
        <rect x="84" y="114" width="12" height="24" rx="5" fill="#1E293B" stroke="#FDE047" strokeWidth="2" />
        <path d="M62 132 H78 V140 H60 Z" fill="#FACC15" stroke="#78350F" strokeWidth="1.8" />
        <path d="M82 132 H98 V140 H100 Z" fill="#FACC15" stroke="#78350F" strokeWidth="1.8" />

        {/* Golden Celestial Armor Torso */}
        <rect
          x="56"
          y="74"
          width="48"
          height="44"
          rx="12"
          fill="url(#bankArmor)"
          stroke="#78350F"
          strokeWidth="2.4"
        />
        <path d="M64 82 L80 96 L96 82" stroke="#FFFBEB" strokeWidth="3" strokeLinecap="round" />
        <circle cx="80" cy="96" r="7" fill="#38BDF8" stroke="#FFFBEB" strokeWidth="2.2" />

        {/* Hero Arms (Right arm raised casting rainbow beam when firing!) */}
        <path
          d="M56 80 L40 102 L48 108 L62 88"
          fill="#FDE047"
          stroke="#78350F"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d={firingBeam ? 'M104 82 L144 74 L144 86 L104 92' : 'M104 80 L122 100 L114 108 L98 88'}
          fill="#FDE047"
          stroke="#78350F"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {firingBeam && (
          <circle cx="144" cy="80" r="11" fill="#FFFFFF" stroke="#FDE047" strokeWidth="3.5" />
        )}

        {/* Golden Celestial Halo Above Head */}
        <ellipse
          cx="80"
          cy="20"
          rx="22"
          ry="6"
          stroke="#FEF08A"
          strokeWidth="4"
          fill="none"
        />

        {/* Handsome Hero Head & Styled Hair */}
        <circle
          cx="80"
          cy="54"
          r="23"
          fill="#FDE2C8"
          stroke="#78350F"
          strokeWidth="2.4"
        />
        {/* Spiky Stylish Hair */}
        <path
          d="M55 52 C54 34 68 25 82 26 C95 25 106 34 105 52 C100 41 90 38 80 41 C70 38 61 41 55 52 Z"
          fill="#1E293B"
          stroke="#0F172A"
          strokeWidth="2"
        />
        <path
          d="M66 28 L76 19 L82 27 L91 18 L96 30"
          fill="#1E293B"
          stroke="#FACC15"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Golden Crown Crest */}
        <path
          d="M68 27 L72 15 L80 22 L88 15 L92 27 Z"
          fill="#FDE047"
          stroke="#92400E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Cool Heroic Shades / Eyes & Confident Smile */}
        <rect x="63" y="47" width="15" height="9" rx="3" fill="#0F172A" stroke="#FDE047" strokeWidth="1.6" />
        <rect x="82" y="47" width="15" height="9" rx="3" fill="#0F172A" stroke="#FDE047" strokeWidth="1.6" />
        <line x1="78" y1="51" x2="82" y2="51" stroke="#FDE047" strokeWidth="2" />
        <line x1="66" y1="50" x2="73" y2="50" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="85" y1="50" x2="92" y2="50" stroke="#F472B6" strokeWidth="1.5" strokeLinecap="round" />

        {/* Confident Handsome Smile & Sparkle */}
        <path
          d="M73 63 Q80 69 88 62"
          stroke="#7C2D12"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M108 38 L110 43 L115 45 L110 47 L108 52 L106 47 L101 45 L106 43 Z"
          fill="#FFFBEB"
        />
      </svg>
    </div>
  );
};
