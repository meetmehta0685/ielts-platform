import type { CueCard as Card } from "@/lib/speaking";
import { cn } from "@/lib/utils";

/** The Part 2 card as the examiner hands it over: white on the coloured page, `tinted` on a white one. */
export function CueCard({ card, tinted }: { card: Card; tinted?: boolean }) {
  return (
    <article
      className={cn(
        "paper-text w-full rounded-[4px] p-6 short:p-4 text-[length:var(--exam-size,17px)] sm:p-8 sm:text-[length:var(--exam-size,18px)]",
        tinted ? "on-stock" : "sheet",
      )}
    >
      <h2 className="text-[1.3em] leading-snug tracking-[-0.02em] font-semibold text-balance">{card.topic}</h2>
      <p className="mt-4">You should say:</p>
      <ul className="mt-1 list-disc pl-6">
        {card.bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      <p className="mt-2">{card.closing}</p>
    </article>
  );
}
