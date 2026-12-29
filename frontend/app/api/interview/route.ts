import { AccessToken, RoomAgentDispatch, RoomConfiguration, TrackSource } from "livekit-server-sdk";
import { ApiError, route } from "@/lib/api";
import { INTERVIEW_CARD_TEXT } from "@/lib/speaking";
import { displayName } from "@/lib/supabase-server";

/** A token for a fresh room. LiveKit creates the room and sends the examiner in when the learner joins. */
export const POST = route(async ({ user }) => {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    console.error("[Interview] LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET must be set");
    throw new ApiError(503, "The AI examiner is not available right now.");
  }

  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: user.id,
    name: displayName(user),
    ttl: "1h",
  });
  token.addGrant({
    roomJoin: true,
    room: `interview-${crypto.randomUUID()}`,
    canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
  });
  token.roomConfig = new RoomConfiguration({
    // The examiner is the worker in agent/, which registers under this name.
    agents: [new RoomAgentDispatch({ agentName: "ielts-examiner", metadata: INTERVIEW_CARD_TEXT })],
  });
  return Response.json({ serverUrl: LIVEKIT_URL, token: await token.toJwt() });
});
