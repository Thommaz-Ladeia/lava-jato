/** Símbolo do BOX DETAIL para fundos escuros. O mesmo desenho está em app/icon.svg e app/apple-icon.png. */
export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="8 6 48 48" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M12 51V25.5L32 11l20 14.5V51" fill="none" stroke="#fff" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(32 51.5) scale(1.15) translate(-32 -51.5)">
        <path d="M23.4 36l2.3-6.6q.6-1.9 2.6-1.9h7.4q2 0 2.6 1.9l2.3 6.6q3.4.8 3.4 4.4V50q0 1.5-1.5 1.5h-2.6q-1.5 0-1.5-1.5v-1.5H25.6V50q0 1.5-1.5 1.5h-2.6Q20 51.5 20 50v-9.6q0-3.6 3.4-4.4Z" fill="#D0111B" />
        <path d="M27 35.5l1.5-4.5h7l1.5 4.5Z" fill="#fff" />
        <circle cx="25" cy="42.3" r="2.1" fill="#fff" />
        <circle cx="39" cy="42.3" r="2.1" fill="#fff" />
      </g>
    </svg>
  );
}
