export function EventArt({
  style,
  large = false,
}: {
  style: string;
  large?: boolean;
}) {
  return (
    <div
      className={`event-art art-${style} ${large ? "art-large" : ""}`}
      aria-hidden="true"
    >
      <span className="art-eyebrow">A LITTLE LESS SMALL TALK.</span>
      {style === "lilac" ? (
        <>
          <div className="art-words">
            great minds.
            <br />
            <i>good company.</i>
          </div>
          <div className="flower flower-one">✳</div>
          <div className="flower flower-two">✳</div>
          <span className="art-note">CREATIVE ENERGY, IRL ↗</span>
        </>
      ) : style === "sage" ? (
        <>
          <div className="art-words">
            your next
            <br />
            <i>coffee person.</i>
          </div>
          <svg className="coffee-drawing" viewBox="0 0 180 140" fill="none">
            <path
              d="M30 44h95l-10 62c-4 24-67 24-72 0L30 44Z"
              fill="#f6eedc"
              stroke="#284d3e"
              strokeWidth="3"
            />
            <path
              d="M126 54c48-12 49 50-5 38M20 123h124M62 28c-14-13 13-15 0-28M88 28c-14-13 13-15 0-28"
              stroke="#284d3e"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          <span className="art-note">GOOD COFFEE. BETTER CONVERSATIONS.</span>
        </>
      ) : (
        <>
          <div className="art-words">
            make things.
            <br />
            <i>meet people.</i>
          </div>
          <div className="orbit-circle orbit-one" />
          <div className="orbit-circle orbit-two" />
          <span className="art-spark">✳</span>
          <span className="art-note">FOR THE BUILDERS & THE BELIEVERS ↗</span>
        </>
      )}
    </div>
  );
}

export function HelloArt() {
  return (
    <div className="hello-art" aria-hidden="true">
      <svg className="hello-orbit" viewBox="0 0 400 260" fill="none">
        <ellipse
          cx="201"
          cy="130"
          rx="168"
          ry="84"
          stroke="#a9baab"
          strokeWidth="1.5"
          strokeDasharray="5 7"
          transform="rotate(-15 201 130)"
        />
        <path
          d="m45 65-11-9m21 0-4-15m-12 40-16-2m313 133 11 10m-3-24 15 2"
          stroke="#56745f"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className="hello-bubble bubble-first">
        hey, you’re building
        <br />
        something cool too?
      </span>
      <span className="hello-bubble bubble-second">
        I think we should talk<span>↗</span>
      </span>
      <div className="hello-person person-first">
        <span>m</span>
        <i>✳</i>
      </div>
      <div className="hello-person person-second">
        <span>j</span>
        <i>✦</i>
      </div>
      <span className="hello-caption">STRANGERS, UNTIL YOU SAY HELLO.</span>
    </div>
  );
}
