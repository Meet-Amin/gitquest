export function Byte({
  mood = "idle",
}: {
  mood?: "idle" | "wave" | "happy" | "thinking";
}) {
  return (
    <svg
      className={"byte " + mood}
      viewBox="0 0 46 45"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g fill="#100e26" stroke="#100e26" strokeWidth="2">
        <path d="M22 12V4" />
        <path fill="#baff67" d="M20 2h5v5h-5z" />
        <path fill="#9e87ef" d="M6 15h34v11H6z" />
        <path fill="#b4aedc" d="M13 11h3V9h14v2h4v2h2v14h-2v2H12v-2h-2V13h3z" />
        <path
          fill="#f9f8ff"
          stroke="none"
          d="M14 12h3v-2h12v2h4v2h2v11h-2v2H13v-2h-2V14h3z"
        />
        <path
          fill="#15152d"
          stroke="none"
          d="M15 15h16v2h2v7h-2v2H15v-2h-2v-7h2z"
        />
        <path fill="#9590c6" d="M16 31h14v7h-2v2H18v-2h-2z" />
        <path fill="white" stroke="none" d="M17 31h12v5h-2v1h-8v-1h-2z" />
        <path fill="#8162de" stroke="none" d="M20 32h6v2h-2v2h-2v-2h-2z" />
        <path fill="white" d="M11 30h4v6h-5v-4h1z" />
        <g className="hand">
          <path fill="white" d="M31 30h4v1h1v5h-5z" />
        </g>
      </g>
      <g fill="#aeff76" className="eyes">
        {mood === "happy" ? (
          <path d="M16 21v-3h2v-1h2v1h1v3h-2v-2h-1v2zm9 0v-3h2v-1h2v1h1v3h-2v-2h-1v2z" />
        ) : (
          <path d="M17 18h3v5h-3zm9 0h3v5h-3z" />
        )}
      </g>
      <path fill="#baff77" d="M21 23h4v1h-4z" />
      <path fill="#fc92a1" d="M15 23h2v1h-2zm14 0h2v1h-2z" />
      <path fill="#9d84fa" d="M20 41h6v2h-6z" />
      {mood === "thinking" && (
        <text x="34" y="12" fontSize="12" fontWeight="bold" fill="#ffee85">
          ?
        </text>
      )}
    </svg>
  );
}
