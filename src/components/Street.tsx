export function Street() {
  return (
    <div className="street" aria-hidden="true">
      <div className="chimney">
        <i />
        <i />
        <i />
      </div>
      <div className="cat">
        <svg viewBox="0 0 23 16" fill="#0a0818" shapeRendering="crispEdges">
          <path d="M1 2h2v2h5V2h2v7h6v2h2v4H1v-2h2V9H1z" />
          <path fill="#ffe18b" d="M3 6h1v1H3zm4 0h1v1H7z" />
          <path className="tail" d="M16 12h3V8h1V6h2v5h-1v2h-5z" />
        </svg>
      </div>
      <div className="lights" />
      {[12, 26, 39, 48, 54, 67, 71, 85, 93].map((x, i) => (
        <i
          className="star"
          key={x}
          style={{
            left: x + "%",
            top: 4 + ((i * 17) % 28) + "%",
            animationDelay: i * -0.62 + "s",
          }}
        />
      ))}
    </div>
  );
}
