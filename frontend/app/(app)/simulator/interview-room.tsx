"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import {
  isTrackReference,
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  TrackToggle,
  useConnectionState,
  useLocalParticipant,
  useRemoteParticipants,
  useSpeakingParticipants,
  useTracks,
  useTranscriptions,
  VideoTrack,
} from "@livekit/components-react";
import { ConnectionState, DisconnectReason, Track } from "livekit-client";
import { IconChevronDown, IconMicrophone, IconMicrophoneOff, IconVideo, IconVideoOff } from "@tabler/icons-react";
import { CueCard } from "@/components/cue-card";
import { Loader } from "@/components/mark";
import { Section } from "@/components/page";
import { Button } from "@/components/ui/button";
import { errorMessage, post } from "@/lib/client";
import { INTERVIEW_CARD } from "@/lib/speaking";
import { cn } from "@/lib/utils";
import { ExaminerVoice } from "./examiner-voice";

type Props = {
  /** Called with everything the learner has said so far. */
  onTranscript: (transcript: string) => void;
  /** Called once the examiner is in the room. */
  onJoined: () => void;
  /** Called once the examiner has been heard, which is when the interview begins. */
  onBegun: () => void;
  /** Called when the two can no longer hear each other, and again once they can. */
  onCutOff: (cutOff: boolean) => void;
  onRestart: () => void;
  /** Says why, when the examiner can't be reached or has gone. */
  onEnded: (reason: string) => void;
};

/** How long to wait for an examiner who hasn't come, and for one who has dropped out to come back. */
const JOIN_WAIT = 25_000;
const RETURN_WAIT = 8_000;
/** The examiner speaks first. Nothing from them by now means their voice has failed, whatever the learner has said. */
const GREETING_WAIT = 25_000;
/** A connection often drops for a moment and nobody notices. Past this it is worth saying, and then worth a way out. */
const BLIP = 1_500;
const PATIENCE = 8_000;

const onNetwork = (change: () => void) => {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);
  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
};

/** Whether the line to the interview room is down, and has been for long enough to matter. */
function useLineDown() {
  const connection = useConnectionState();
  const online = useSyncExternalStore(onNetwork, () => navigator.onLine);
  const dropped = !online || connection === ConnectionState.Reconnecting || connection === ConnectionState.SignalReconnecting;
  const [down, setDown] = useState<"no" | "yes" | "long">("no");
  if (!dropped && down !== "no") setDown("no");
  useEffect(() => {
    if (!dropped) return;
    const timers = [setTimeout(() => setDown("yes"), BLIP), setTimeout(() => setDown("long"), PATIENCE)];
    return () => timers.forEach(clearTimeout);
  }, [dropped]);
  return down;
}

// LiveKitRoom reconnects whenever this handler changes, so it must keep one identity.
const logError = (error: Error) => console.error("[Interview]", error);

/** The live interview. */
export default function InterviewRoom(props: Props) {
  const { onEnded } = props;
  const [session, setSession] = useState<{ serverUrl: string; token: string } | null>(null);
  const fail = useEffectEvent((error: unknown) => onEnded(errorMessage(error)));

  useEffect(() => {
    const abort = new AbortController();
    post("/api/interview", {}, abort.signal)
      .then((response) => response.json())
      .then(setSession)
      .catch((error) => !abort.signal.aborted && fail(error));
    return () => abort.abort();
  }, []);

  if (!session) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <Loader />
        <p role="status" className="text-[17px] font-medium">
          Opening the interview room…
        </p>
      </div>
    );
  }

  return (
    <LiveKitRoom
      {...session}
      audio
      onDisconnected={(reason) => {
        if (reason !== DisconnectReason.CLIENT_INITIATED) onEnded("The connection to the examiner was lost.");
      }}
      onError={logError}
    >
      <RoomAudioRenderer />
      <Interview {...props} />
    </LiveKitRoom>
  );
}

const toggleClass =
  "inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-wash px-4 text-[15px] font-medium transition-[background-color,scale] hover:bg-wash-strong active:scale-[0.97] [&_svg]:size-[18px]";

function Interview({ onTranscript, onJoined, onBegun, onCutOff, onRestart, onEnded }: Props) {
  const line = useLineDown();
  const down = line !== "no";
  const { isMicrophoneEnabled, isCameraEnabled, localParticipant, lastMicrophoneError } = useLocalParticipant();
  /** Until it first comes on, the microphone is still starting, not off. */
  const [hasBeenOn, setHasBeenOn] = useState(false);
  if (isMicrophoneEnabled && !hasBeenOn) setHasBeenOn(true);
  const [examiner] = useRemoteParticipants();
  const speaking = useSpeakingParticipants();
  const present = Boolean(examiner);
  const wasHere = useRef(false);
  const arrive = useEffectEvent(() => {
    wasHere.current = true;
    onJoined();
  });
  const giveUp = useEffectEvent(() => onEnded(wasHere.current ? "The examiner has left the room." : "The examiner didn’t arrive."));
  useEffect(() => {
    if (present) return arrive();
    // While the line is down nobody can be seen to come or go.
    if (down) return;
    const timer = setTimeout(giveUp, wasHere.current ? RETURN_WAIT : JOIN_WAIT);
    return () => clearTimeout(timer);
  }, [present, down]);
  const cutOff = down || !present;
  const tellCutOff = useEffectEvent(onCutOff);
  useEffect(() => tellCutOff(cutOff), [cutOff]);

  const microphones = useTracks([Track.Source.Microphone, Track.Source.Unknown]);
  const examinerSpeaks = present && speaking.includes(examiner);
  const camera = useTracks([Track.Source.Camera]).find((track) => track.participant.isLocal);
  const lines = useTranscriptions().map(({ text, participantInfo, streamInfo }) => ({
    id: streamInfo.id,
    text,
    isCandidate: participantInfo.identity === localParticipant.identity,
  }));

  const [greeted, setGreeted] = useState(false);
  if (!greeted && (examinerSpeaks || lines.some((line) => !line.isCandidate))) setGreeted(true);
  const begin = useEffectEvent(onBegun);
  useEffect(() => {
    if (greeted) begin();
  }, [greeted]);
  const unheard = present && !down && !greeted;
  const giveUpOnSilence = useEffectEvent(() => onEnded("The examiner’s voice isn’t coming through."));
  useEffect(() => {
    if (!unheard) return;
    const timer = setTimeout(giveUpOnSilence, GREETING_WAIT);
    return () => clearTimeout(timer);
  }, [unheard]);

  // A long answer arrives in pieces. They read as one turn.
  const turns: typeof lines = [];
  for (const line of lines) {
    const last = turns.at(-1);
    if (last?.isCandidate === line.isCandidate) last.text += ` ${line.text}`;
    else turns.push({ ...line });
  }

  const candidateSide = lines
    .filter((line) => line.isCandidate)
    .map((line) => line.text)
    .join(" ");
  const report = useEffectEvent(onTranscript);
  useEffect(() => {
    report(candidateSide);
  }, [candidateSide]);

  const question = turns.findLast((turn) => !turn.isCandidate)?.text;
  /** The card stays folded until the examiner hands it over, as in the real test, or the learner opens it. */
  const handedOver = turns.some(
    (turn) => !turn.isCandidate && /\b(part (two|2)|cue card|topic card|one minute|describe a)\b/i.test(turn.text),
  );
  const [unfolded, setUnfolded] = useState<boolean | null>(null);
  const cardShown = unfolded ?? handedOver;

  const latest = lines.at(-1)?.text;
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.scrollTo(0, list.current.scrollHeight);
  }, [lines.length, latest]);

  return (
    <div className="mx-auto grid max-w-[1120px] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-8">
      <div className="on-stock flex flex-col gap-6 rounded-[4px] p-5 sm:p-8 lg:col-span-8">
        <div className="flex min-h-[72px] items-start justify-between gap-4">
          <p role="status" className="title text-[26px] sm:text-[32px]">
            {down
              ? "Reconnecting…"
              : !present
                ? "Waiting for the examiner…"
                : examinerSpeaks
                  ? "The examiner is speaking."
                  : !greeted
                    ? "The examiner is about to start."
                    : isMicrophoneEnabled
                      ? "The examiner is listening."
                      : "Your microphone is off."}
          </p>
          {isCameraEnabled && isTrackReference(camera) && (
            <VideoTrack trackRef={camera} className="h-[72px] w-24 shrink-0 -scale-x-100 rounded-[4px] object-cover sm:w-32" />
          )}
        </div>
        {down && (
          <div className="-mt-2 flex animate-settle flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="max-w-[44ch] text-[16px] leading-snug text-pretty">
              The connection dropped, so the examiner can’t hear you. The clock has stopped until you’re back.
            </p>
            {line === "long" && (
              <Button variant="secondary" className="animate-settle bg-white hover:bg-white/70" onClick={onRestart}>
                Start the interview again
              </Button>
            )}
          </div>
        )}
        <ExaminerVoice
          track={microphones.find((track) => track.participant.isLocal !== examinerSpeaks)}
          speaker={examinerSpeaks ? "examiner" : "you"}
        />
        {question && (
          <p className="paper-text -mt-1 line-clamp-5 text-[length:var(--exam-size)] leading-snug font-medium text-pretty wrap-anywhere sm:min-h-[2.8em] sm:text-[length:calc(var(--exam-size)*1.35)]">
            {question}
          </p>
        )}
        <div>
          <button
            type="button"
            aria-expanded={cardShown}
            aria-controls="part-2-card"
            onClick={() => setUnfolded(!cardShown)}
            className={cn(
              "flex h-12 w-full items-center justify-between bg-white px-5 text-[16px] font-medium sm:px-8",
              cardShown ? "rounded-t-[4px] border-b" : "rounded-[4px]",
            )}
          >
            <span>Your Part 2 card{!handedOver && <span className="font-normal text-soft">, for later</span>}</span>
            <IconChevronDown aria-hidden className={cn("size-5 text-soft transition-transform duration-200", cardShown && "rotate-180")} />
          </button>
          <div id="part-2-card" className={cn(cardShown ? "handed" : "hidden")}>
            <CueCard card={INTERVIEW_CARD} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:col-span-4">
        <StartAudio label="Turn on the examiner’s voice" className={toggleClass} />
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-3">
          <TrackToggle source={Track.Source.Microphone} showIcon={false} className={toggleClass}>
            {isMicrophoneEnabled ? <IconMicrophone /> : <IconMicrophoneOff />}
            <span>
              {isMicrophoneEnabled ? "Mute" : hasBeenOn || lastMicrophoneError ? "Unmute" : "Starting"}
              <span className="max-sm:sr-only"> microphone</span>
            </span>
          </TrackToggle>
          <TrackToggle source={Track.Source.Camera} showIcon={false} className={toggleClass}>
            {isCameraEnabled ? <IconVideo /> : <IconVideoOff />}
            <span>
              <span className="sm:hidden">Camera</span>
              <span className="max-sm:hidden">Turn camera</span> {isCameraEnabled ? "off" : "on"}
            </span>
          </TrackToggle>
        </div>
        {!isMicrophoneEnabled && (hasBeenOn || lastMicrophoneError) && (
          <p role="alert" className="text-[14px] font-medium">
            {lastMicrophoneError
              ? "Your browser blocked the microphone. Allow it for this site, then unmute."
              : "The examiner can’t hear you while your microphone is off."}
          </p>
        )}

        <Section title="What’s been said" className="mt-4">
          <ol
            ref={list}
            className="flex max-h-[320px] flex-col gap-3 overflow-y-auto text-[length:calc(var(--exam-size)*0.85)] leading-relaxed"
          >
            {turns.length === 0 && (
              <li className="text-soft">Wait for the first question. Every word of the interview is written here as it happens.</li>
            )}
            {turns.map((line) => (
              <li key={line.id}>
                <p className="label">{line.isCandidate ? "You" : "Examiner"}</p>
                {line.text}
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
}
