interface EchoLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-10 w-10', px: 40 },
  md: { box: 'h-12 w-12', px: 48 },
  lg: { box: 'h-16 w-16', px: 64 },
} as const;

export function EchoLogo({ size = 'md', className = '' }: EchoLogoProps) {
  const dim = SIZE_MAP[size];
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-[#F5C518]/40 bg-[#181818] ${dim.box} ${className}`}
    >
      <img
        src="./logo.jpeg"
        alt="Logo Echo Box"
        width={dim.px}
        height={dim.px}
        fetchPriority="high"
        className="h-full w-full object-contain p-0.5"
      />
    </div>
  );
}
