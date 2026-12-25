/* The name with its mark: a T that is also a torso. One half is drawn and mirrored. */
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="2 8 96 88" aria-hidden="true">
        <BrandHalf />
        <g transform="matrix(-1 0 0 1 100 0)"><BrandHalf /></g>
      </svg>
      <span className="brand__name">Trupi365</span>
    </span>
  );
}

function BrandHalf() {
  return (
    <>
      <path className="brand__shoulder" d="M66 8H82C92 8 98 14.5 98 23.5C98 32 92.5 37 84.5 37H81Z" />
      <path d="M52 8H61L77 40C73 45 64 46.5 52 46.5Z" />
      <path d="M52 50.5C62 50.5 70 49.5 75 46C73.5 56 67 64 66 74C65.5 82 68 89 69 96H52Z" />
    </>
  );
}
