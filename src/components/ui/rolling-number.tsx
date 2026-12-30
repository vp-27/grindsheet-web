const DIGITS = "0123456789".split("");

/** Changed digits roll into place, like iOS's numericText transition. */
export default function RollingNumber({ text }: { text: string }) {
  const chars = [...text];
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="rolling">
        {chars.map((char, i) => {
          // keyed from the right, so the ones digit stays the ones digit
          const place = chars.length - i;
          return /\d/.test(char) ? (
            <span key={place} className="roll">
              <span style={{ transform: `translateY(${-10 * Number(char)}%)` }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`${place}${char}`} className="roll">
              {char}
            </span>
          );
        })}
      </span>
    </>
  );
}
