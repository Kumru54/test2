import React from 'react';
import { PlayerId } from '../types/scoreboard';

interface CaromBallProps {
  player: PlayerId;
  className?: string;
}

export const CaromBall: React.FC<CaromBallProps> = ({ player, className = '' }) => {
  const isWhite = player === 1;
  const gradId = isWhite ? 'carom-white-grad' : 'carom-yellow-grad';

  return (
    <div
      className={`pointer-events-none select-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)] ${className}`}
      aria-label={isWhite ? 'Beyaz Top Sırası' : 'Sarı Top Sırası'}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
        <defs>
          {isWhite ? (
            <radialGradient id={gradId} cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#f4f2e8" />
              <stop offset="78%" stopColor="#d7d2c2" />
              <stop offset="100%" stopColor="#948e7e" />
            </radialGradient>
          ) : (
            <radialGradient id={gradId} cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#fff48f" />
              <stop offset="40%" stopColor="#ffdc18" />
              <stop offset="78%" stopColor="#d9a400" />
              <stop offset="100%" stopColor="#8a6200" />
            </radialGradient>
          )}
        </defs>

        {/* Main 3D sphere */}
        <circle cx="50" cy="50" r="46" fill={`url(#${gradId})`} />

        {/* Specular gloss highlight */}
        <ellipse
          cx="34"
          cy="27"
          rx="16"
          ry="9"
          transform="rotate(-24 34 27)"
          fill="rgba(255,255,255,0.62)"
        />

        {/* Classic 3 red carom spots */}
        <ellipse cx="23" cy="37" rx="4.2" ry="5.5" transform="rotate(14 23 37)" fill="#d62b2b" />
        <ellipse cx="77" cy="36" rx="4.4" ry="5.4" transform="rotate(-14 77 36)" fill="#d62b2b" />
        <ellipse cx="50" cy="80" rx="5.6" ry="4.2" fill="#d62b2b" />
      </svg>
    </div>
  );
};
