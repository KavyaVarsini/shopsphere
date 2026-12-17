const BrandLogo = ({ size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="32" cy="36" r="17" stroke="currentColor" strokeWidth="4" />
    <ellipse cx="32" cy="36" rx="8.5" ry="17" stroke="currentColor" strokeOpacity="0.82" strokeWidth="3" />
    <path d="M15.5 36H48.5" stroke="currentColor" strokeOpacity="0.82" strokeWidth="3" strokeLinecap="round" />
    <path
      d="M23 20C23 14.5 27 11 32 11C37 11 41 14.5 41 20"
      stroke="#FBBF24"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <circle cx="47" cy="20" r="4.5" fill="#FBBF24" />
  </svg>
);

export default BrandLogo;
