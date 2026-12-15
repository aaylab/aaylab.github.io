export default function Logo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle geometric frame */}
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      {/* Stylized architectural 'A' */}
      <path
        d="M18 7.5L9.5 27.5H13.2L15.1 22.8H20.9L22.8 27.5H26.5L18 7.5Z"
        fill="currentColor"
      />
      {/* Cutout / crossbar accent */}
      <path d="M16.2 19.6L18 14.8L19.8 19.6H16.2Z" fill="var(--bg, #0C0B0A)" />
      {/* Cognac spark dot */}
      <circle cx="27.5" cy="9.5" r="2.2" fill="var(--accent, #C87A4B)" />
    </svg>
  );
}
