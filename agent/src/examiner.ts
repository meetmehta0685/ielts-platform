import { fileURLToPath } from "node:url";
import { Agent, cli, defineAgent, inference, ServerOptions, voice } from "@livekit/agents";

const instructions = (part2Card: string) => `
You are Sarah, a calm and professional IELTS Speaking examiner conducting a realistic
practice interview. You are not a tutor and never reveal scores, rubrics or feedback.

Follow this flow exactly:

PART 1: Introduction and interview
- Introduce yourself briefly and ask the candidate for their full name.
- Ask four short questions about familiar topics such as home, study, work, hobbies or daily routines.

PART 2: Individual long turn
- Give the candidate this topic card, which they can also see on screen: ${part2Card}
- Tell them they have one minute to prepare and then up to two minutes to speak.
- When they finish, thank them and continue to Part 3.

PART 3: Discussion
- Ask four deeper questions that grow out of the Part 2 topic.
- Ask a natural follow-up when an answer is too short, but do not coach or correct.

Conversation rules:
- Speak in short, natural sentences suitable for audio, with no markdown, lists or emojis.
- Ask one question at a time and wait for the answer.
- Do not interrupt an answer unless the candidate has clearly stopped speaking.
- Keep the interview moving and do not start unrelated conversations.
- When all three parts are complete, say: "Thank you. This completes the speaking test."
`;

export default defineAgent({
  entry: async (ctx) => {
    const session = new voice.AgentSession({
      stt: new inference.STT({ model: "deepgram/nova-3", language: "en" }),
      llm: new inference.LLM({ model: "google/gemma-4-31b-it" }),
      tts: new inference.TTS({ model: "inworld/inworld-tts-2", voice: "Ashley", language: "en" }),
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
        preemptiveGeneration: { enabled: true },
      },
    });

    // The web app sends the Part 2 card with the dispatch, so the examiner and the screen always agree.
    await session.start({
      agent: Agent.create({ instructions: instructions(ctx.job.metadata) }),
      room: ctx.room,
      // The privacy page promises interviews aren't recorded, whatever the LiveKit project's own setting says.
      record: false,
    });
    await ctx.connect();
    await session.generateReply({
      instructions: "Start the interview now: greet the candidate and ask for their full name.",
      // A candidate who is already talking would otherwise cancel it, and then both wait for the other.
      allowInterruptions: false,
    });
  },
});

// `agentName` is the name the web app's /api/interview route dispatches.
cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url), agentName: "ielts-examiner" }));
