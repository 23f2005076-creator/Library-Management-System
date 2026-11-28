function BrandMark({ size = 24, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <polygon
        points="5.5,8 11,5.5 11,17.5 5.5,20"
        fill="currentColor"
        fillOpacity="0.96"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <polygon
        points="18.5,8 13,5.5 13,17.5 18.5,20"
        fill="currentColor"
        fillOpacity="0.78"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <line
        x1="12"
        y1="5.1"
        x2="12"
        y2="17.9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="17.6" cy="5.4" r="1.9" fill="none" stroke="currentColor" strokeWidth="0.75" opacity="0.65" />
      <circle cx="17.6" cy="5.4" r="0.85" fill="currentColor" />
    </svg>
  );
}

export default BrandMark;
