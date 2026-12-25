/* The name with its mark: a slanted T that leans forward. */
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="5 10 91 78" aria-hidden="true">
        <path className="brand__bar" d="M14 10H96L87.3 36H5.3Z" />
        <path d="M36 43H63L48 88H21Z" />
      </svg>
      <span className="brand__name">Trupi365</span>
    </span>
  );
}
