export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0e5c52" />
      <path d="M20 8c5 4 8 8 8 13a8 8 0 0 1-16 0c0-5 3-9 8-13Z" fill="#f4f0e6" opacity=".18" />
      <path d="M17.5 12h5v5.5H28v5h-5.5V28h-5v-5.5H12v-5h5.5Z" fill="#f4f0e6" />
    </svg>
  );
}
