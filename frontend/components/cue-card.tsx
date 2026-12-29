import type { CueCard as Card } from "@/lib/speaking";

/** The Part 2 card as the examiner hands it over. */
export function CueCard({ card }: { card: Card }) {
  return (
    <article className="rounded-2xl p-6 text-[17px] leading-relaxed shadow-tile sm:p-8">
      <p className="mb-4 text-sm text-soft">Part 2 cue card</p>
      <h2 className="text-[22px] leading-snug font-medium sm:text-2xl">{card.topic}</h2>
      <p className="mt-4">You should say:</p>
      <ul className="mt-1 list-disc pl-5 marker:text-soft">
        {card.bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      <p className="mt-2">{card.closing}</p>
    </article>
  );
}
