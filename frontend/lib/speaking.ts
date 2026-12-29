export type CueCard = { topic: string; bullets: string[]; closing: string };

export type SpeakingPart = {
  part: 1 | 2 | 3;
  heading: string;
  lead: string;
  question: string;
  /** Part 2 only: the same question laid out as the printed card. */
  cue?: CueCard;
  prepSeconds: number;
  answerSeconds: number;
};

const TECHNOLOGY_CARD: CueCard = {
  topic: "Describe a piece of technology you own that is very important to you.",
  bullets: ["what it is", "when you got it", "how you use it"],
  closing: "and explain why it is so important to you.",
};

const cueText = ({ topic, bullets, closing }: CueCard) => `${topic} You should say: ${bullets.join(", ")}, ${closing}`;

export const SPEAKING_PARTS: SpeakingPart[] = [
  {
    part: 1,
    heading: "Part 1, the interview.",
    lead: "Short, natural answers about you and your life. Speak for up to a minute.",
    question:
      "Let's talk about your hometown. Describe the town or city where you grew up. Is it a good place for young people to live, and why?",
    prepSeconds: 0,
    answerSeconds: 60,
  },
  {
    part: 2,
    heading: "Part 2, the long turn.",
    lead: "One minute to prepare, then speak for up to two minutes on the cue card.",
    question: cueText(TECHNOLOGY_CARD),
    cue: TECHNOLOGY_CARD,
    prepSeconds: 60,
    answerSeconds: 120,
  },
  {
    part: 3,
    heading: "Part 3, the discussion.",
    lead: "Bigger questions on the Part 2 topic. Give reasons and examples; up to a minute.",
    question:
      "In your opinion, how has modern technology changed the way families spend time together compared to the past? Do you believe these changes are positive or negative?",
    prepSeconds: 0,
    answerSeconds: 60,
  },
];

/** The Part 2 topic of the mock test's live interview. The examiner agent is sent the same text. */
export const INTERVIEW_CARD: CueCard = {
  topic: "Describe a cultural tradition that is important in your country.",
  bullets: ["what it is", "when people follow it", "who introduced it to you"],
  closing: "and explain why it is important.",
};
export const INTERVIEW_CARD_TEXT = cueText(INTERVIEW_CARD);

export const INTERVIEW_MINUTES = 14;

/** Whisper turns silence into a word or two ("Thank you."); anything this short is not an answer to mark. */
export const MIN_ANSWER_WORDS = 5;
