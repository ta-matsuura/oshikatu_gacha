const COLS = ['#c4b5fd', '#93c5fd', '#f9a8d4', '#a5f3fc', '#fde68a', '#ddd6fe', '#bfdbfe', '#fbcfe8'];

export default function Machine({ turns }: { turns: number }) {
  return (
    <svg className="machine" viewBox="0 0 300 440" role="img" aria-label="ガチャガチャのマシン">
      <defs>
        <linearGradient id="body" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#a855f7" />
          <stop offset="1" stopColor="#5b7cff" />
        </linearGradient>
        <linearGradient id="dome" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef0ff" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="135" r="120" fill="url(#dome)" stroke="#d9d6fb" strokeWidth="4" />
      {Array.from({ length: 22 }, (_, i) => {
        const a = i * 2.4, r = 22 + (i % 5) * 18;
        return <circle key={i} cx={150 + Math.cos(a) * r * 1.05} cy={155 + Math.sin(a) * r * 0.75} r="17" fill={COLS[i % 8]} stroke="#fff" strokeWidth="3" />;
      })}
      <path d="M95 50a118 118 0 0 1 60-30" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
      <rect x="38" y="240" width="224" height="186" rx="34" fill="url(#body)" />
      <rect x="78" y="262" width="144" height="28" rx="14" fill="#fff" opacity=".95" />
      <text x="150" y="282" textAnchor="middle" fontSize="15" fontWeight="800" fill="#6d5df0" fontFamily="M PLUS Rounded 1c, sans-serif">推しガチャ</text>
      <circle cx="150" cy="345" r="38" fill="#fff" />
      <g className="knob" style={{ transform: `rotate(${turns * 360}deg)`, transformOrigin: '150px 345px' }}>
        <rect x="140" y="313" width="20" height="64" rx="10" fill="#6d5df0" />
      </g>
      <rect x="198" y="392" width="48" height="24" rx="10" fill="#3b2f9e" opacity=".55" />
    </svg>
  );
}
