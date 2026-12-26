import { SHELL_NAMES } from '../data/appendix';

interface BohrAtomProps {
  symbol: string;
  shells: number[];
  accentColor: string;
  size?: number;
  animate?: boolean;
}

export function BohrAtom({
  symbol,
  shells,
  accentColor,
  size = 148,
  animate = true,
}: BohrAtomProps) {
  const cx = size / 2;
  const cy = size / 2;
  const nucleusR = Math.max(11, Math.min(18, size * 0.12));
  const maxR = size / 2 - 7;
  const shellCount = Math.max(1, shells.length);
  const step = (maxR - nucleusR - 6) / shellCount;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Sơ đồ lớp electron của ${symbol}: ${shells
        .map((cnt, i) => `${SHELL_NAMES[i]}=${cnt}`)
        .join(', ')}`}
      className="select-none shrink-0"
    >
      {shells.map((electronCount, shellIndex) => {
        const radius = nucleusR + 6 + step * (shellIndex + 1);
        const electrons = Array.from({ length: electronCount }, (_, eIdx) => {
          const angle = (2 * Math.PI * eIdx) / Math.max(1, electronCount) - Math.PI / 2;
          return {
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle),
          };
        });
        const duration = 18 + shellIndex * 9;
        const dotR = size < 110 ? 2.1 : 2.6;

        return (
          <g key={shellIndex}>
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.18}
              strokeWidth={1}
            />
            <g
              className={animate ? 'bohr-orbit' : undefined}
              style={
                animate
                  ? ({
                      '--orbit-dur': `${duration}s`,
                      animationDirection: shellIndex % 2 === 1 ? 'reverse' : 'normal',
                    } as React.CSSProperties)
                  : undefined
              }
            >
              {electrons.map((pos, eIdx) => (
                <circle
                  key={eIdx}
                  cx={pos.x}
                  cy={pos.y}
                  r={dotR}
                  fill={accentColor}
                  opacity={shellIndex === shellCount - 1 ? 1 : 0.72}
                />
              ))}
            </g>
          </g>
        );
      })}

      {/* Nucleus */}
      <circle cx={cx} cy={cy} r={nucleusR} fill={accentColor} opacity={0.16} />
      <circle
        cx={cx}
        cy={cy}
        r={nucleusR}
        fill="none"
        stroke={accentColor}
        strokeWidth={1.25}
        strokeOpacity={0.75}
      />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
        className="font-bold tracking-tight"
        style={{ fontSize: Math.max(9.5, nucleusR * 0.85) }}
      >
        {symbol}
      </text>
    </svg>
  );
}
