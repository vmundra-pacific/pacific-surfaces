/**
 * LifetimeWarrantyBadge (owner, 2026-12-14): the seal for the Pacific
 * Lifetime Warranty. Two rings carry PACIFIC SURFACES over the top and
 * LIMITED WARRANTY under the bottom ("lifetime limited" is the programme's
 * legal name, so the seal never says plain "lifetime guarantee"). The
 * Pacific diamond and LIFETIME sit in the middle.
 *
 * One colour, `currentColor`: set text-white on photos, text-[#14140f] on
 * white. The type inherits the page font. A standalone copy for print and
 * social lives at public/images/warranty/lifetime-warranty-badge.svg.
 */
export function LifetimeWarrantyBadge({
  className,
  id = "lw-badge",
}: {
  className?: string;
  /** Unique per page if the seal is drawn more than once. */
  id?: string;
}) {
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      role="img"
      aria-label="Pacific Surfaces Lifetime Limited Warranty"
    >
      <defs>
        {/* Top arc runs left to right over the top; letters stand outward. */}
        <path id={top} d="M 24 120 A 96 96 0 0 1 216 120" />
        {/* Bottom arc runs left to right under the bottom; letters hang inward. */}
        <path id={bottom} d="M 14 120 A 106 106 0 0 0 226 120" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="120" cy="120" r="117" strokeWidth="1.25" />
        <circle cx="120" cy="120" r="85" strokeWidth="0.75" />
      </g>
      <g fill="currentColor">
        <text
          fontSize="12.5"
          fontWeight="400"
          letterSpacing="4.2"
          textAnchor="middle"
        >
          <textPath href={`#${top}`} startOffset="50%">
            PACIFIC SURFACES
          </textPath>
        </text>
        <text
          fontSize="12.5"
          fontWeight="400"
          letterSpacing="4.2"
          textAnchor="middle"
        >
          <textPath href={`#${bottom}`} startOffset="50%">
            LIMITED WARRANTY
          </textPath>
        </text>
        {/* Separators at 9 and 3 o'clock. */}
        <circle cx="17" cy="120" r="2" />
        <circle cx="223" cy="120" r="2" />

        {/* The Pacific diamond, from the official lockup. */}
        <svg x="104" y="64" width="32" height="40" viewBox="136.6 234.5 97 127">
          <path
            transform="matrix(1,0,0,-1,179.8931,290.283)"
            d="M0 0-11.039-38.863-42.687-7.437-26.614 8.146 52.895 8.042C58.982 6.57 56.835 2.748 53.21-.2 45.967-6.09 23.689-16.852 14.62-19.183 13.659-19.431 13.96-19.291 14.148-18.712 16.153-12.534 17.619-6.162 19.669 0Z"
          />
          <path
            transform="matrix(1,0,0,-1,187.6772,331.1782)"
            d="M0 0C26.511 6.557 50.966 19.205 71.616 36.97L75.2 33.458 12.538-29.122-3.705-13.338Z"
          />
          <path
            transform="matrix(1,0,0,-1,227.8657,262.934)"
            d="M0 0H-55.648L-27.998 27.794Z"
          />
        </svg>

        <text
          x="120"
          y="140"
          fontSize="30"
          fontWeight="300"
          letterSpacing="1.5"
          textAnchor="middle"
        >
          LIFETIME
        </text>
        <line
          x1="92"
          y1="153"
          x2="148"
          y2="153"
          stroke="currentColor"
          strokeWidth="0.75"
        />
        <text
          x="120"
          y="171"
          fontSize="9.5"
          fontWeight="400"
          letterSpacing="3.4"
          textAnchor="middle"
        >
          WARRANTY
        </text>
      </g>
    </svg>
  );
}
