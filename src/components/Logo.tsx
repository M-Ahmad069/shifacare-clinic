// ShifaCare mark: a speech bubble carrying a medical cross — care you ask for in words.
// Paths live on a 32×32 grid and are shared with the app icons and the OG image.
export const MARK = {
  tile: 'M9 0h14a9 9 0 0 1 9 9v14a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9V9a9 9 0 0 1 9-9Z',
  bubble: 'M12 6h8a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-5.6l-4.7 3.7a.75.75 0 0 1-1.2-.6v-3.6A6 6 0 0 1 6 17v-5a6 6 0 0 1 6-6Z',
  cross: 'M14.2 9.5h3.6v3.2H21v3.6h-3.2v3.2h-3.6v-3.2H11v-3.6h3.2Z',
};
export const BRAND = { green: '#0e5c52', greenDark: '#0a4640', cream: '#f4f0e6', ink: '#1b2a27' };

type Props = {
  size?: number;
  /** `mark` = icon only; `full` = icon + wordmark. */
  variant?: 'mark' | 'full';
  /** `light` for cream/white backgrounds, `dark` for green/ink backgrounds. */
  tone?: 'light' | 'dark';
  className?: string;
};

export function LogoMark({ size = 36, tone = 'light' }: Pick<Props, 'size' | 'tone'>) {
  const [tile, fg] = tone === 'light' ? [BRAND.green, BRAND.cream] : [BRAND.cream, BRAND.green];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <path d={MARK.tile} fill={tile} />
      <path d={MARK.bubble} fill={fg} />
      <path d={MARK.cross} fill={tile} />
    </svg>
  );
}

export function Logo({ size = 36, variant = 'mark', tone = 'light', className = '' }: Props) {
  if (variant === 'mark') return <LogoMark size={size} tone={tone} />;
  return (
    <span className={`inline-flex items-center gap-[0.32em] ${className}`} style={{ fontSize: size * 0.62 }}>
      <LogoMark size={size} tone={tone} />
      <span className={`font-display font-semibold leading-none tracking-[-0.01em] ${tone === 'light' ? 'text-ink' : 'text-paper'}`}>
        ShifaCare
      </span>
    </span>
  );
}
