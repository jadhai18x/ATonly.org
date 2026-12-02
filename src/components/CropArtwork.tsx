import React from 'react';
import { CropId } from '../types/game';

interface CropIconProps {
  cropId: CropId;
  size?: number;
  className?: string;
}

export const CropIcon: React.FC<CropIconProps> = ({ cropId, size = 36, className = '' }) => {
  if (cropId === 'carrot') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        {/* Leafy crown */}
        <path
          d="M32 22C29 13 22 10 19 13C17 16 24 21 31 23"
          fill="#4ADE80"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 22C32 11 35 7 38 9C41 11 37 18 33 23"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M33 23C38 15 46 14 47 18C48 21 40 24 33 24"
          fill="#4ADE80"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Carrot body */}
        <path
          d="M22 25C22 21.5 26.5 19.5 32 19.5C37.5 19.5 42 21.5 42 25C42 32 36 53 32 56C28 53 22 32 22 25Z"
          fill="#FB923C"
          stroke="#9A3412"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Highlight */}
        <path
          d="M27 25.5C27 29.5 29.5 41 31.2 46"
          stroke="#FED7AA"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Cute ridges */}
        <path d="M36 28H39.5" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
        <path d="M35 35H38" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (cropId === 'corn') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        {/* Corn cob */}
        <path
          d="M24 22C24 13.5 27.6 9 32 9C36.4 9 40 13.5 40 22V42C40 47.5 36.4 51 32 51C27.6 51 24 47.5 24 42V22Z"
          fill="#FACC15"
          stroke="#854D0E"
          strokeWidth="2.5"
        />
        {/* Kernel rows */}
        <path d="M29 14V42M35 14V42" stroke="#CA8A04" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        <path d="M25.5 19H38.5M25 26H39M25 33H39" stroke="#CA8A04" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        {/* Shine */}
        <path d="M27.5 16V29" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        {/* Left husk */}
        <path
          d="M23 26C16 29 15 41 21 49C24.5 53 29 54 32 54C29 45 27 36 23 26Z"
          fill="#4ADE80"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Right husk */}
        <path
          d="M41 26C48 29 49 41 43 49C39.5 53 35 54 32 54C35 45 37 36 41 26Z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Tomato body */}
      <path
        d="M32 19C20 19 13 26.5 13 37C13 47.5 21 54 32 54C43 54 51 47.5 51 37C51 26.5 44 19 32 19Z"
        fill="#EF4444"
        stroke="#991B1B"
        strokeWidth="2.6"
      />
      {/* Glossy highlight */}
      <ellipse cx="22.5" cy="30" rx="4.2" ry="6.5" transform="rotate(-22 22.5 30)" fill="#FCA5A5" opacity="0.7" />
      <circle cx="19.5" cy="37.5" r="1.8" fill="#FECACA" opacity="0.85" />
      {/* Green calyx / stem */}
      <path
        d="M32 11V19M32 19L23 15.5L27 21.5L20.5 23.5L29 24.5L32 28L35 24.5L43.5 23.5L37 21.5L41 15.5L32 19Z"
        fill="#22C55E"
        stroke="#15803D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const SeedPacketIcon: React.FC<{ cropId: CropId; size?: number }> = ({ cropId, size = 34 }) => {
  const bg = cropId === 'carrot' ? '#FFEDD5' : cropId === 'corn' ? '#FEF9C3' : '#FEE2E2';
  const stroke = cropId === 'carrot' ? '#C2410C' : cropId === 'corn' ? '#A16207' : '#B91C1C';

  return (
    <div
      className="relative inline-flex items-center justify-center rounded-lg border-2 shadow-xs"
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        borderColor: stroke,
      }}
    >
      <CropIcon cropId={cropId} size={Math.round(size * 0.72)} />
    </div>
  );
};

interface CropStageVisualProps {
  cropId: CropId;
  progress: number; // 0..1
  isWatered: boolean;
  isReady: boolean;
}

/**
 * 2.5D Top-Down Multi-plant cluster rendered directly on the soil bed.
 * Features cast shadows, layered heights, and cute ripe crop details.
 */
export const CropStageVisual: React.FC<CropStageVisualProps> = ({
  cropId,
  progress,
  isWatered,
  isReady,
}) => {
  // Stage 0: Freshly planted seeds (waiting for water or 0..0.22)
  if (!isWatered || progress < 0.22) {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
        {[
          { x: 52, y: 54 },
          { x: 92, y: 46 },
          { x: 128, y: 58 },
        ].map((spot, idx) => (
          <g key={idx} transform={`translate(${spot.x}, ${spot.y})`}>
            {/* Little soil mound */}
            <ellipse cx="0" cy="4" rx="15" ry="7" fill="#4A2E1B" opacity="0.45" />
            <path d="M-13 4C-10 -3 10 -3 13 4Z" fill={isWatered ? '#4C2E1B' : '#85583A'} />
            {/* Tiny seed */}
            <ellipse
              cx="0"
              cy="0"
              rx="4.2"
              ry="2.8"
              transform="rotate(-18)"
              fill="#FDE68A"
              stroke="#92400E"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>
    );
  }

  // Stage 1: Tender twin-leaf sprouts (0.22..0.55)
  if (progress < 0.55) {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
        {[
          { x: 50, y: 58, scale: 0.92 },
          { x: 92, y: 46, scale: 1.06 },
          { x: 132, y: 60, scale: 0.95 },
        ].map((spot, idx) => (
          <g key={idx} transform={`translate(${spot.x}, ${spot.y}) scale(${spot.scale})`}>
            <ellipse cx="0" cy="5" rx="12" ry="5" fill="#29180D" opacity="0.32" />
            <g className="animate-sway" style={{ animationDelay: `${idx * 0.4}s` }}>
              <path d="M0 4V-12" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M0 -10C-7 -18 -15 -14 -12 -8C-9 -3 -2 -5 0 -10Z"
                fill="#86EFAC"
                stroke="#15803D"
                strokeWidth="2"
              />
              <path
                d="M0 -11C7 -19 15 -15 12 -9C9 -4 2 -6 0 -11Z"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="2"
              />
            </g>
          </g>
        ))}
      </svg>
    );
  }

  // Stage 2: Mid-growth leafy bush/stalk (0.55..0.99)
  if (!isReady) {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
        {[
          { x: 48, y: 60, scale: 0.94 },
          { x: 92, y: 46, scale: 1.08 },
          { x: 134, y: 60, scale: 0.96 },
        ].map((spot, idx) => (
          <g key={idx} transform={`translate(${spot.x}, ${spot.y}) scale(${spot.scale})`}>
            <ellipse cx="0" cy="6" rx="17" ry="7" fill="#29180D" opacity="0.35" />
            <g className="animate-sway" style={{ animationDelay: `${idx * 0.35}s` }}>
              {cropId === 'corn' ? (
                <>
                  <path d="M0 5V-26" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
                  <path
                    d="M0 -6C-12 -14 -20 -9 -14 -2C-9 2 -3 0 0 -6Z"
                    fill="#4ADE80"
                    stroke="#15803D"
                    strokeWidth="2"
                  />
                  <path
                    d="M0 -13C13 -21 21 -15 15 -8C10 -4 3 -7 0 -13Z"
                    fill="#22C55E"
                    stroke="#15803D"
                    strokeWidth="2"
                  />
                  <path
                    d="M0 -21C-10 -28 -16 -24 -11 -18C-7 -15 -2 -17 0 -21Z"
                    fill="#86EFAC"
                    stroke="#15803D"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M0 4C-14 4 -18 -8 -10 -15C-4 -20 4 -20 10 -15C18 -8 14 4 0 4Z"
                    fill="#22C55E"
                    stroke="#15803D"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M-6 -6C-10 -14 -3 -24 3 -20C9 -16 8 -7 2 -4"
                    fill="#4ADE80"
                    stroke="#15803D"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  {cropId === 'tomato' && (
                    <>
                      <circle cx="-6" cy="-11" r="2.6" fill="#FDE047" />
                      <circle cx="6" cy="-7" r="2.3" fill="#FDE047" />
                    </>
                  )}
                </>
              )}
            </g>
          </g>
        ))}
      </svg>
    );
  }

  // Stage 3: Full Ripe 2.5D Crops!
  if (cropId === 'carrot') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
        {[
          { x: 46, y: 60, scale: 0.94 },
          { x: 91, y: 45, scale: 1.06 },
          { x: 134, y: 60, scale: 0.96 },
        ].map((spot, idx) => (
          <g key={idx} transform={`translate(${spot.x}, ${spot.y}) scale(${spot.scale})`}>
            {/* Ground shadow */}
            <ellipse cx="0" cy="7" rx="16" ry="7" fill="#29180D" opacity="0.4" />
            <g className="animate-ripe" style={{ animationDelay: `${idx * 0.25}s` }}>
              {/* Plump carrot peeking out of soil */}
              <path
                d="M-11 -4C-11 -11 11 -11 11 -4C11 3 6 8 0 8C-6 8 -11 3 -11 -4Z"
                fill="#FB923C"
                stroke="#9A3412"
                strokeWidth="2.3"
              />
              {/* Highlight */}
              <ellipse cx="-4" cy="-3" rx="2.8" ry="1.8" fill="#FED7AA" opacity="0.85" />
              {/* Cute tiny face on center carrot */}
              {idx === 1 && (
                <g>
                  <circle cx="-3.5" cy="-1" r="1.2" fill="#431407" />
                  <circle cx="3.5" cy="-1" r="1.2" fill="#431407" />
                  <path d="M-1.5 1.5Q0 3 1.5 1.5" stroke="#431407" strokeWidth="1.2" strokeLinecap="round" />
                </g>
              )}
              {/* Lush feathery top */}
              <path
                d="M0 -8C-5 -21 -14 -24 -15 -18C-16 -13 -6 -10 0 -8Z"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="2"
              />
              <path
                d="M0 -9C-1 -24 2 -28 5 -25C8 -22 3 -13 0 -9Z"
                fill="#22C55E"
                stroke="#15803D"
                strokeWidth="2"
              />
              <path
                d="M0 -8C7 -20 15 -22 15 -16C15 -11 6 -10 0 -8Z"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="2"
              />
            </g>
          </g>
        ))}
      </svg>
    );
  }

  if (cropId === 'corn') {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
        {[
          { x: 48, y: 62, scale: 0.92 },
          { x: 92, y: 48, scale: 1.05 },
          { x: 134, y: 62, scale: 0.94 },
        ].map((spot, idx) => (
          <g key={idx} transform={`translate(${spot.x}, ${spot.y}) scale(${spot.scale})`}>
            <ellipse cx="0" cy="7" rx="17" ry="7" fill="#29180D" opacity="0.4" />
            <g className="animate-ripe" style={{ animationDelay: `${idx * 0.28}s` }}>
              {/* Stalk */}
              <path d="M0 5V-33" stroke="#15803D" strokeWidth="4.2" strokeLinecap="round" />
              {/* Tassel */}
              <path d="M0 -33L-4 -39M0 -33V-41M0 -33L4 -39" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
              {/* Golden cob */}
              <rect
                x="-6.5"
                y="-26"
                width="13"
                height="22"
                rx="6.5"
                fill="#FACC15"
                stroke="#854D0E"
                strokeWidth="2.1"
              />
              {/* Kernel shine */}
              <path d="M-2.5 -21V-10" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
              {/* Wrapping husks */}
              <path
                d="M-6 -14C-14 -12 -16 0 -7 5C-3 7 0 6 0 4C-2 -3 -4 -9 -6 -14Z"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="2"
              />
              <path
                d="M6 -14C14 -12 16 0 7 5C3 7 0 6 0 4C2 -3 4 -9 6 -14Z"
                fill="#22C55E"
                stroke="#15803D"
                strokeWidth="2"
              />
            </g>
          </g>
        ))}
      </svg>
    );
  }

  // Ripe Tomato bushes
  return (
    <svg viewBox="0 0 180 110" className="w-full h-full overflow-visible" aria-hidden="true">
      {[
        { x: 47, y: 60, scale: 0.94 },
        { x: 92, y: 47, scale: 1.07 },
        { x: 135, y: 60, scale: 0.96 },
      ].map((spot, idx) => (
        <g key={idx} transform={`translate(${spot.x}, ${spot.y}) scale(${spot.scale})`}>
          <ellipse cx="0" cy="7" rx="19" ry="8" fill="#29180D" opacity="0.4" />
          <g className="animate-ripe" style={{ animationDelay: `${idx * 0.22}s` }}>
            {/* Bush foliage */}
            <path
              d="M0 5C-17 5 -22 -10 -13 -19C-6 -26 6 -26 13 -19C22 -10 17 5 0 5Z"
              fill="#22C55E"
              stroke="#15803D"
              strokeWidth="2.3"
            />
            <circle cx="-6" cy="-14" r="9" fill="#4ADE80" opacity="0.7" />
            {/* Plump red tomatoes */}
            <g transform="translate(-8, -6)">
              <circle r="6" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <circle cx="-2" cy="-2" r="1.5" fill="#FECACA" />
            </g>
            <g transform="translate(8, -5)">
              <circle r="5.8" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <circle cx="-1.8" cy="-1.8" r="1.4" fill="#FECACA" />
            </g>
            <g transform="translate(0, -16)">
              <circle r="6.4" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <circle cx="-2" cy="-2" r="1.7" fill="#FECACA" />
              <path d="M0 -6L-2 -8M0 -6L2 -8" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
};
