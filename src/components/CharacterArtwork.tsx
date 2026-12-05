import React from 'react';
import { CharacterConfig } from '../types/game';

interface CharacterAvatarProps {
  character: CharacterConfig;
  size?: number;
  className?: string;
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  character,
  size = 180,
  className = '',
}) => {
  const { gender, skinTone, hairStyle, hairColor, outfitStyle, outfitColor, hat } = character;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={className}
      aria-label={`ตัวละคร ${character.name}`}
    >
      {/* 2.5D Ground shadow */}
      <ellipse cx="90" cy="162" rx="42" ry="11" fill="#3D6A2A" opacity="0.22" />

      {/* Back Hair Layer (for long / celestial / twin styles) */}
      {(hairStyle === 'long' || hairStyle === 'celestial') && (
        <path
          d="M52 68C48 92 50 122 58 134C64 138 72 132 72 120H108C108 132 116 138 122 134C130 122 132 92 128 68C124 44 108 32 90 32C72 32 56 44 52 68Z"
          fill={hairColor}
          stroke={hairStyle === 'celestial' ? '#FACC15' : '#2B2118'}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {hairStyle === 'twin' && (
        <g>
          <path
            d="M54 66C38 72 32 94 38 112C43 120 53 116 56 104"
            fill={hairColor}
            stroke="#2B2118"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M126 66C142 72 148 94 142 112C137 120 127 116 124 104"
            fill={hairColor}
            stroke="#2B2118"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="54" cy="70" r="4.5" fill="#F43F5E" stroke="#2B2118" strokeWidth="2" />
          <circle cx="126" cy="70" r="4.5" fill="#F43F5E" stroke="#2B2118" strokeWidth="2" />
        </g>
      )}

      {hairStyle === 'ponytail' && (
        <g>
          <path
            d="M118 52C136 56 144 82 135 112C129 120 119 112 121 94"
            fill={hairColor}
            stroke="#2B2118"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="119" cy="54" r="4.5" fill="#FACC15" stroke="#2B2118" strokeWidth="2" />
        </g>
      )}

      {/* Legs & Boots */}
      <rect x="68" y="132" width="16" height="24" rx="7" fill="#5C4033" stroke="#2B2118" strokeWidth="2.6" />
      <rect x="96" y="132" width="16" height="24" rx="7" fill="#5C4033" stroke="#2B2118" strokeWidth="2.6" />
      <ellipse cx="76" cy="155" rx="11" ry="6" fill="#78350F" stroke="#2B2118" strokeWidth="2.5" />
      <ellipse cx="104" cy="155" rx="11" ry="6" fill="#78350F" stroke="#2B2118" strokeWidth="2.5" />

      {/* Arms */}
      <path
        d="M58 102C46 108 42 122 48 128C53 132 61 128 63 118"
        fill={skinTone}
        stroke="#2B2118"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M122 102C134 108 138 122 132 128C127 132 119 128 117 118"
        fill={skinTone}
        stroke="#2B2118"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Torso / Outfit */}
      {outfitStyle === 'royal' ? (
        <path
          d="M60 98C56 116 52 134 56 140H124C128 134 124 116 120 98C115 92 103 90 90 90C77 90 65 92 60 98Z"
          fill={outfitColor}
          stroke="#2B2118"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M62 98C58 116 58 134 62 138H118C122 134 122 116 118 98C113 92 102 90 90 90C78 90 67 92 62 98Z"
          fill={outfitStyle === 'overall' ? '#FFFDF7' : outfitColor}
          stroke="#2B2118"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {/* Outfit Details */}
      {outfitStyle === 'overall' && (
        <g>
          <path
            d="M65 110H115L118 138H62L65 110Z"
            fill={outfitColor}
            stroke="#2B2118"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="68" y="95" width="8" height="17" rx="3" fill={outfitColor} stroke="#2B2118" strokeWidth="2.2" />
          <rect x="104" y="95" width="8" height="17" rx="3" fill={outfitColor} stroke="#2B2118" strokeWidth="2.2" />
          <circle cx="72" cy="113" r="2.4" fill="#FACC15" />
          <circle cx="108" cy="113" r="2.4" fill="#FACC15" />
          <rect x="81" y="118" width="18" height="11" rx="3" fill="rgba(255,255,255,0.28)" stroke="#2B2118" strokeWidth="1.8" />
        </g>
      )}

      {outfitStyle === 'explorer' && (
        <g>
          <path d="M62 122H118" stroke="#78350F" strokeWidth="5" />
          <rect x="84" y="118" width="12" height="9" rx="2" fill="#FACC15" stroke="#2B2118" strokeWidth="2" />
          <path d="M74 92L90 106L106 92" fill="#FDE68A" stroke="#2B2118" strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      )}

      {outfitStyle === 'casual' && (
        <g>
          <path d="M78 92C83 100 97 100 102 92" stroke="#FFFDF7" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="90" cy="112" r="5" fill="#FFFDF7" opacity="0.85" />
        </g>
      )}

      {(outfitStyle === 'royal' || outfitStyle === 'god') && (
        <g>
          <path d="M62 100L90 112L118 100" fill="#FEF08A" stroke="#2B2118" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="90" cy="114" r="4.5" fill={outfitStyle === 'god' ? '#38BDF8' : '#F43F5E'} stroke="#2B2118" strokeWidth="2" />
          <path d="M57 136H123" stroke="#FEF08A" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {/* Neck */}
      <rect x="82" y="81" width="16" height="13" rx="6" fill={skinTone} stroke="#2B2118" strokeWidth="2.4" />

      {/* Ears */}
      <circle cx="56" cy="66" r="6.5" fill={skinTone} stroke="#2B2118" strokeWidth="2.4" />
      <circle cx="124" cy="66" r="6.5" fill={skinTone} stroke="#2B2118" strokeWidth="2.4" />

      {/* Head */}
      <rect
        x="56"
        y="36"
        width="68"
        height="52"
        rx="25"
        fill={skinTone}
        stroke="#2B2118"
        strokeWidth="2.8"
      />

      {/* Blush */}
      <ellipse cx="69" cy="70" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="111" cy="70" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.7" />

      {/* Eyes (subtle gender eyelash distinction) */}
      <g>
        <ellipse cx="74" cy="62" rx="4.2" ry="5" fill="#2B2118" />
        <ellipse cx="106" cy="62" rx="4.2" ry="5" fill="#2B2118" />
        <circle cx="72.7" cy="60.2" r="1.6" fill="#FFFFFF" />
        <circle cx="104.7" cy="60.2" r="1.6" fill="#FFFFFF" />
        {gender === 'female' && (
          <>
            <path d="M69 58L66 55.5" stroke="#2B2118" strokeWidth="2" strokeLinecap="round" />
            <path d="M111 58L114 55.5" stroke="#2B2118" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {gender === 'male' && (
          <>
            <path d="M69 52H79" stroke="#2B2118" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M101 52H111" stroke="#2B2118" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* Happy smile */}
      <path
        d="M84 72C86.5 75.5 93.5 75.5 96 72"
        stroke="#2B2118"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Front Hair Fringe */}
      {(hairStyle === 'short' || hairStyle === 'warrior') && (
        <path
          d="M54 58C54 38 70 28 90 28C110 28 126 38 126 58C121 48 111 45 103 50C98 44 88 43 82 50C75 44 62 46 54 58Z"
          fill={hairColor}
          stroke="#2B2118"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {(hairStyle === 'long' || hairStyle === 'twin' || hairStyle === 'ponytail' || hairStyle === 'celestial') && (
        <path
          d="M54 60C54 39 70 29 90 29C110 29 126 39 126 60C121 47 109 44 98 49C94 42 86 42 82 49C71 44 59 47 54 60Z"
          fill={hairColor}
          stroke="#2B2118"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {hairStyle === 'bob' && (
        <path
          d="M52 72C50 42 66 28 90 28C114 28 130 42 128 72C123 72 121 63 120 55C113 48 100 46 90 50C80 46 67 48 60 55C59 63 57 72 52 72Z"
          fill={hairColor}
          stroke="#2B2118"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {/* Hats & Accessories */}
      {hat === 'straw' && (
        <g>
          <ellipse cx="90" cy="34" rx="46" ry="10" fill="#FDE047" stroke="#854D0E" strokeWidth="2.6" />
          <path
            d="M64 32C66 17 76 12 90 12C104 12 114 17 116 32H64Z"
            fill="#FACC15"
            stroke="#854D0E"
            strokeWidth="2.6"
          />
          <path d="M64 29H116" stroke="#EF4444" strokeWidth="4.5" />
        </g>
      )}

      {hat === 'cat' && (
        <g>
          <path
            d="M58 38L64 17L79 31Z"
            fill="#F9A8D4"
            stroke="#2B2118"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M122 38L116 17L101 31Z"
            fill="#F9A8D4"
            stroke="#2B2118"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M64 33L67 22L74 30Z" fill="#FB7185" />
          <path d="M116 33L113 22L106 30Z" fill="#FB7185" />
        </g>
      )}

      {hat === 'flower' && (
        <g transform="translate(115, 34)">
          <circle cx="0" cy="-7" r="5.5" fill="#FB7185" stroke="#2B2118" strokeWidth="1.8" />
          <circle cx="7" cy="-2" r="5.5" fill="#FB7185" stroke="#2B2118" strokeWidth="1.8" />
          <circle cx="4" cy="6" r="5.5" fill="#FB7185" stroke="#2B2118" strokeWidth="1.8" />
          <circle cx="-5" cy="5" r="5.5" fill="#FB7185" stroke="#2B2118" strokeWidth="1.8" />
          <circle cx="-7" cy="-2" r="5.5" fill="#FB7185" stroke="#2B2118" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="4.5" fill="#FACC15" stroke="#2B2118" strokeWidth="1.8" />
        </g>
      )}

      {hat === 'crown' && (
        <g>
          <path
            d="M66 35L70 16L82 26L90 12L98 26L110 16L114 35H66Z"
            fill="#FACC15"
            stroke="#854D0E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="24" r="3" fill="#38BDF8" />
        </g>
      )}
    </svg>
  );
};
