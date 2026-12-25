/* The name with its mark: a hexagon of six parts, one for each sport on the first page, with one lit. */
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="8 2 84 96" aria-hidden="true">
        <path className="brand__lit" d="M52.4 3.3L89.1 24.6L70.1 35.6L52.4 25.3Z" />
        <path d="M91.5 28.7L91.5 71.2L72.5 60.2L72.5 39.7ZM89.1 75.3L52.4 96.6L52.4 74.6L70.1 64.3ZM47.6 96.6L10.8 75.3L29.8 64.3L47.6 74.6ZM8.4 71.2L8.4 28.7L27.4 39.7L27.4 60.2ZM10.8 24.6L47.6 3.3L47.6 25.3L29.8 35.6Z" />
      </svg>
      <span className="brand__name">Trupi365</span>
    </span>
  );
}
