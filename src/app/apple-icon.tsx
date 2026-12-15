import { ImageResponse } from 'next/og';
import { BRAND, MARK } from '@/components/Logo';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// iOS masks its own rounded corners, so the tile is full-bleed and the bubble sits on plain green.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: BRAND.green }}>
        <svg width="150" height="150" viewBox="0 0 32 32">
          <path d={MARK.bubble} fill={BRAND.cream} />
          <path d={MARK.cross} fill={BRAND.green} />
        </svg>
      </div>
    ),
    size,
  );
}
