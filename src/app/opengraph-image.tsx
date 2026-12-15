import { ImageResponse } from 'next/og';
import { BRAND, MARK } from '@/components/Logo';

export const alt = 'ShifaCare — Appointments, just by asking. Built by Team Elaviqo.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// The app's own faces as TTF (subset to the text); falls back to the default font if offline at build time.
async function gfont(family: string, weight: number, text: string) {
  'use cache';
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const head = 'Appointments, just by asking.';
  const sub = 'Book, move or cancel your clinic visit — in English or Roman Urdu.';
  const credit = 'Team Elaviqo · Infinity Hack ’26';
  const [font, body] = await Promise.all([gfont('Fraunces', 600, `ShifaCare${head}`), gfont('Figtree', 500, sub + credit)]);
  const display = font ? 'Fraunces' : undefined;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', fontFamily: body ? 'Figtree' : undefined, background: BRAND.cream, color: BRAND.ink, position: 'relative', overflow: 'hidden' }}>
        {/* Oversized mark bleeding off the right edge: the one bold move. */}
        <svg width="620" height="620" viewBox="0 0 32 32" style={{ position: 'absolute', right: -130, top: 40 }}>
          <path d={MARK.bubble} fill={BRAND.green} />
          <path d={MARK.cross} fill={BRAND.cream} />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px 80px', width: 780 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <svg width="72" height="72" viewBox="0 0 32 32">
              <path d={MARK.tile} fill={BRAND.green} />
              <path d={MARK.bubble} fill={BRAND.cream} />
              <path d={MARK.cross} fill={BRAND.green} />
            </svg>
            <span style={{ fontFamily: display, fontSize: 48, fontWeight: 600, letterSpacing: -0.5 }}>ShifaCare</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontFamily: display, fontSize: 84, fontWeight: 600, lineHeight: 1.04, letterSpacing: -1.5 }}>{head}</span>
            <span style={{ marginTop: 24, fontSize: 30, color: '#4a5a55', lineHeight: 1.35 }}>
              {sub}
            </span>
          </div>
          <span style={{ fontSize: 24, color: BRAND.greenDark, fontWeight: 500 }}>{credit}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [
    ...(font ? [{ name: 'Fraunces', data: font, weight: 600 as const, style: 'normal' as const }] : []),
    ...(body ? [{ name: 'Figtree', data: body, weight: 500 as const, style: 'normal' as const }] : []),
  ] },
  );
}
