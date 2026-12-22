const letters = [
  "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر",
  "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف",
  "ق", "ك", "ل", "م", "ن", "ه", "و", "ي",
];

const lanes = [
  { position: "left-[3%]", motion: "motion-safe:animate-arabic-flow-slow" },
  { position: "left-[16%]", motion: "motion-safe:animate-arabic-flow-fast [animation-delay:-5s]" },
  { position: "left-[29%]", motion: "motion-safe:animate-arabic-flow-medium [animation-delay:-9s]" },
  { position: "left-[42%]", motion: "motion-safe:animate-arabic-flow-slow [animation-delay:-12s]" },
  { position: "left-[55%]", motion: "motion-safe:animate-arabic-flow-fast [animation-delay:-2s]" },
  { position: "left-[68%]", motion: "motion-safe:animate-arabic-flow-medium [animation-delay:-7s]" },
  { position: "left-[81%]", motion: "motion-safe:animate-arabic-flow-slow [animation-delay:-4s]" },
  { position: "left-[94%]", motion: "motion-safe:animate-arabic-flow-fast [animation-delay:-10s]" },
];

export default function ArabicLetterStream() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 w-[72%] overflow-hidden md:w-[58%]"
    >
      <div className="absolute inset-0 bg-gradient-to-l from-transparent via-white/40 to-white" />
      {lanes.map((lane, index) => (
        <div
          key={lane.position}
          className={`absolute inset-y-0 ${lane.position} w-[9%] overflow-hidden`}
        >
          <div
            className={`flex h-[200%] flex-col ${lane.motion} motion-reduce:animate-none`}
          >
            {[0, 1].map((repeat) => (
              <div
                key={repeat}
                className={`flex h-1/2 shrink-0 flex-col items-center justify-around font-display text-2xl leading-none md:text-4xl ${
                  index % 2 === 0 ? "text-electric/20" : "text-skyclub/25"
                }`}
              >
                {letters.map((letter, letterIndex) => (
                  <span key={`${repeat}-${letterIndex}`}>{letter}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
