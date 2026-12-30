export default function Scene() {
  return (
    <svg
      className="scene"
      viewBox="0 0 600 680"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#e8a2b1" />
          <stop offset=".55" stopColor="#ffd6c6" />
          <stop offset=".75" stopColor="#ffe4bd" />
          <stop offset="1" stopColor="#b55874" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#fff7dc" />
          <stop offset="1" stopColor="#fff6d5" stopOpacity="0" />
        </radialGradient>
        <path id="leaf" d="M0 0Q-20 -8 -21 -30Q-3 -26 0 0" />
        <g id="stem">
          <path
            d="M0 0Q-10 -90 -60 -150"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} transform={`translate(${-i * i * 1.5} ${-i * 22})`}>
              <use href="#leaf" />
              <use href="#leaf" transform="scale(-1 1) rotate(25)" />
            </g>
          ))}
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0H600V680H0z" />
      <circle cx="300" cy="433" r="235" fill="url(#glow)" />
      <circle cx="300" cy="433" r="71" fill="#fff7dc" />
      {Array.from({ length: 52 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${(i * 179) % 599} ${(i * i * 37) % 420}) scale(${0.3 + (i % 4) * 0.22})`}
          fill="#fff6df"
          d="M0 -7Q0 0 5 0Q0 0 0 7Q0 0 -5 0Q0 0 0 -7"
        />
      ))}
      <path
        fill="#e69491"
        d="M0 366Q60 390 125 427T320 481L490 405L600 370V490H0"
      />
      <path
        fill="#bd6278"
        d="M0 408Q80 407 144 459L249 490H0M600 399Q526 420 485 456L370 490H600"
      />
      {Array.from({ length: 75 }, (_, i) => (
        <rect
          key={i}
          x={300 + (((i * 97) % 160) - 80) * (0.45 + i / 75)}
          y={490 + i * 2}
          width={8 + (i % 17)}
          height="2"
          rx="1"
          fill="#ffefcd"
          opacity=".65"
        />
      ))}
      <g fill="#652740" color="#652740">
        <path d="M0 535Q90 586 207 581T420 584Q550 580 600 538V680H0" />
        <path d="M185 594L210 557Q227 543 232 492Q234 443 263 438L262 425Q242 415 250 386Q258 360 288 373Q306 378 301 403L304 415L292 429V440Q313 449 318 487L341 570L323 599Z" />
        <path d="M302 594Q303 539 311 485L323 453Q294 430 306 404Q322 379 348 396Q367 410 362 448Q358 476 382 505L375 502L396 577L462 600Z" />
        <path
          d="M334 405Q319 368 288 398L284 427L305 456L329 451Z"
          transform="translate(7 10) scale(.98)"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? 'translate(600 0) scale(-1 1)' : ''}>
            {[0, 1, 2, 3, 4].map((j) => (
              <use
                key={j}
                href="#stem"
                transform={`translate(${j * 46} 646) rotate(${j * 10}) scale(${1.65 - j * 0.22})`}
              />
            ))}
          </g>
        ))}
      </g>
      <g fill="#b34160">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path
            key={i}
            transform={`translate(${i % 2 ? 540 - i * 12 : 47 + i * 17} ${120 + i * 44}) rotate(${i * 69})`}
            d="M0 0Q-16 -6 -12 -22Q6 -20 0 0"
          />
        ))}
      </g>
    </svg>
  )
}
