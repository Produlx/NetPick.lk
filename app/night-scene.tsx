// Fixed coordinates keep the sky aligned with the landscape during hydration.
const stars = [
  [192, 55], [256, 112], [308, 35], [351, 87], [422, 21], [462, 137],
  [498, 68], [538, 32], [638, 135], [668, 41], [714, 89], [750, 28],
  [239, 24], [312, 139], [366, 36], [337, 151], [485, 20], [498, 111],
  [526, 146], [639, 57], [683, 112], [731, 51], [762, 103], [281, 82],
  [216, 134], [275, 49], [385, 168], [518, 83], [696, 18], [656, 93],
];

export default function NightScene() {
  return (
    <div className="night-scene" aria-hidden="true">
      <div className="night-landscape">
        <svg viewBox="0 0 780 420" width="100%" height="100%">
          <defs>
            <radialGradient id="moonlight">
              <stop stopColor="#dcf8ff" stopOpacity=".55" />
              <stop offset=".45" stopColor="#97dafa" stopOpacity=".21" />
              <stop offset="1" stopColor="#87baff" stopOpacity="0" />
            </radialGradient>
          </defs>
          {stars.map(([x, y], i) => (
            <g key={x + "-" + y} transform={`translate(${x} ${y})`}>
              <g className="starlight" fill={i % 3 ? "#ebfaff" : "#ffdfab"}
                style={{ animationDelay: -(i % 11) * .47 + "s", animationDuration: 2.6 + (i % 5) * .54 + "s" }}>
                {i % 4 === 2 ? (
                  <path d="M0-7 Q.8-1 5 0 Q.8 1 0 7 Q-.8 1-5 0 Q-.8-1 0-7" />
                ) : (
                  <circle r={1 + (i % 3) * .55} />
                )}
              </g>
            </g>
          ))}
          <g className="moonrise">
            <circle cx="582" cy="95" r="112" fill="url(#moonlight)" />
            <path fill="#fff6d8" d="M600 48A49 49 0 1 0 625 122A43 43 0 0 1 600 48Z" />
          </g>
        </svg>
      </div>
    </div>
  );
}
