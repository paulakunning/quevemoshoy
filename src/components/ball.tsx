import Image from "next/image";

type BallProps =
  | { state: "idle" | "loading" }
  // All the posters are stacked in the window and only `current` shows,
  // so moving to another show doesn't wait for its image
  | { state: "revealed"; posters: (string | undefined)[]; current: number }
  | { state: "message"; lines: [string, string] };

// Decoration only (aria-hidden): what it shows is also said in text on the page.
// The looks and the animations live in globals.css, keyed on `data-ball`;
// its size is --ball-size, which depends on the screen and the home state
export function Ball(props: BallProps) {
  return (
    <div className="ball-wrap" aria-hidden="true">
      <div className="float">
        <div className="ball" data-ball={props.state}>
          <div className="face-8 font-sans">8</div>
          {props.state === "revealed" && (
            // The reveal: the 8 goes, the "?" tumbles for a moment, the poster rises.
            // It plays whole every time, however fast the results came
            <div className="window">
              <div className="swirl" />
              <Die />
              <div className="posters">
                {props.posters.map(
                  (src, index) =>
                    src && (
                      <Image
                        key={index}
                        src={src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 350px, 170px"
                        preload={index === 0}
                        draggable={false}
                        data-current={index === props.current}
                        className="win-poster"
                      />
                    ),
                )}
              </div>
              <div className="flash" />
            </div>
          )}
          {props.state === "message" && (
            <div className="window">
              <Die lines={props.lines} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// The triangle floating in the window: "?" in the reveal, two words for a message
function Die({ lines }: { lines?: [string, string] }) {
  return (
    <svg className="die" viewBox="0 0 100 90">
      <defs>
        <linearGradient id="die-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <polygon
        points="50,6 94,82 6,82"
        fill="url(#die-fill)"
        stroke="rgb(255 255 255 / 0.45)"
        strokeWidth="1.5"
      />
      {lines ? (
        <text
          textAnchor="middle"
          fontWeight="700"
          fontSize="9.5"
          letterSpacing="0.6"
          fill="#fff"
          className="font-sans"
        >
          <tspan x="50" y="54">
            {lines[0]}
          </tspan>
          <tspan x="50" y="66">
            {lines[1]}
          </tspan>
        </text>
      ) : (
        <text
          x="50"
          y="72"
          textAnchor="middle"
          fontWeight="800"
          fontSize="40"
          fill="#fff"
          className="font-display"
        >
          ?
        </text>
      )}
    </svg>
  );
}
