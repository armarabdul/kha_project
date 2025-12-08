// Custom SVG Rocket + Shield Icon
const BrandIcon = ({ className = "w-8 h-8" }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Shield */}
      <path
        d="M32 8L12 16V32C12 44 20 54 32 56C44 54 52 44 52 32V16L32 8Z"
        fill="url(#shieldGradient)"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Rocket */}
      <path
        d="M32 20L28 28L32 36L36 28L32 20Z"
        fill="url(#rocketGradient)"
      />
      <path
        d="M32 28L24 32L32 36L40 32L32 28Z"
        fill="white"
        opacity="0.8"
      />
      {/* Rocket flame */}
      <path
        d="M32 36L28 44L32 48L36 44L32 36Z"
        fill="url(#flameGradient)"
      />
      <defs>
        <linearGradient id="shieldGradient" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id="rocketGradient" x1="32" y1="20" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f43f5e" />
          <stop offset="1" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id="flameGradient" x1="32" y1="36" x2="32" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fb7185" />
          <stop offset="1" stopColor="#f43f5e" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default BrandIcon;

