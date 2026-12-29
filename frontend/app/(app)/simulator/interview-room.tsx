"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  isTrackReference,
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  TrackToggle,
  useLocalParticipant,
  useRemoteParticipants,
  useSpeakingParticipants,
  useTracks,
  useTranscriptions,
  VideoTrack,
} from "@livekit/components-react";
import { DisconnectReason, Track } from "livekit-client";
import { Mic, MicOff, Video, VideoOff } from "lucide-react";
import { CueCard } from "@/components/cue-card";
import { ErrorNote, Panel } from "@/components/page";
import { errorMessage, post } from "@/lib/client";
import { INTERVIEW_CARD } from "@/lib/speaking";

type Props = { onTranscript: (transcript: string) => void };

/** The live interview. Trying again opens a new room, so the examiner starts afresh. */
export default function InterviewRoom({ onTranscript }: Props) {
  const [attempt, setAttempt] = useState(0);
  return <Connection key={attempt} onTranscript={onTranscript} onRetry={() => setAttempt(attempt + 1)} />;
}

function Connection({ onTranscript, onRetry }: Props & { onRetry: () => void }) {
  const [session, setSession] = useState<{ serverUrl: string; token: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    post("/api/interview", {}, abort.signal)
      .then((response) => response.json())
      .then(setSession)
      .catch((error) => !abort.signal.aborted && setError(errorMessage(error)));
    return () => abort.abort();
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-12">
        <ErrorNote title="The interview is not connected.">
          {error}{" "}
          <button type="button" onClick={onRetry} className="link font-medium">
            Try again
          </button>
        </ErrorNote>
      </div>
    );
  }
  if (!session) return <p className="animate-pending p-10 text-center">Opening the interview room…</p>;

  return (
    <LiveKitRoom
      {...session}
      audio
      onDisconnected={(reason) => {
        if (reason !== DisconnectReason.CLIENT_INITIATED) setError("The connection to the examiner was lost.");
      }}
      onError={(error) => console.error("[Interview]", error)}
    >
      <RoomAudioRenderer />
      <Interview onTranscript={onTranscript} />
    </LiveKitRoom>
  );
}

const toggleClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-panel-strong text-[15px] font-medium transition-colors hover:bg-panel-hover [&_svg]:size-4";

function Interview({ onTranscript }: Props) {
  const { isMicrophoneEnabled, isCameraEnabled, localParticipant, lastMicrophoneError } = useLocalParticipant();
  const [examiner] = useRemoteParticipants();
  const speaking = useSpeakingParticipants();
  const camera = useTracks([Track.Source.Camera]).find((track) => track.participant.isLocal);
  const lines = useTranscriptions().map(({ text, participantInfo, streamInfo }) => ({
    id: streamInfo.id,
    text,
    isCandidate: participantInfo.identity === localParticipant.identity,
  }));

  const candidateSide = lines.filter((line) => line.isCandidate).map((line) => line.text).join(" ");
  useEffect(() => {
    onTranscript(candidateSide);
  }, [candidateSide, onTranscript]);

  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.scrollTo(0, list.current.scrollHeight);
  }, [lines.length]);

  return (
    <div className="mx-auto grid max-w-[1180px] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-8">
      <div className="flex flex-col gap-5 lg:col-span-8">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-panel-strong">
          <Image
            src="/examiner.jpg"
            alt=""
            fill
            sizes="(max-width: 1024px) 90vw, 60vw"
            className={examiner ? "object-cover" : "object-cover opacity-40 grayscale"}
          />
          <p role="status" className="absolute bottom-3 left-3 rounded-full bg-sheet px-3 py-1 text-[13px] font-medium">
            {!examiner
              ? "Waiting for the examiner to join…"
              : speaking.includes(examiner)
                ? "The examiner is speaking"
                : "The examiner is listening"}
          </p>
        </div>
        <CueCard card={INTERVIEW_CARD} />
      </div>

      <div className="flex flex-col gap-3 lg:col-span-4">
        <StartAudio label="Turn on the examiner's voice" className={toggleClass} />
        {isCameraEnabled && isTrackReference(camera) && (
          <VideoTrack trackRef={camera} className="aspect-video -scale-x-100 rounded-2xl object-cover" />
        )}
        <TrackToggle source={Track.Source.Microphone} showIcon={false} className={toggleClass}>
          {isMicrophoneEnabled ? <Mic /> : <MicOff />}
          {isMicrophoneEnabled ? "Mute microphone" : "Turn microphone on"}
        </TrackToggle>
        {!isMicrophoneEnabled && (
          <p role="alert" className="text-sm text-bad">
            {lastMicrophoneError
              ? "Your browser blocked the microphone. Allow it for this site, then turn it on."
              : "The examiner cannot hear you while your microphone is off."}
          </p>
        )}
        <TrackToggle source={Track.Source.Camera} showIcon={false} className={toggleClass}>
          {isCameraEnabled ? <Video /> : <VideoOff />}
          {isCameraEnabled ? "Turn camera off" : "Turn camera on"}
        </TrackToggle>

        <Panel title="Live transcript">
          <ol ref={list} className="flex max-h-[320px] flex-col gap-3 overflow-y-auto text-[15px]">
            {lines.map((line) => (
              <li key={line.id}>
                <p className="text-[13px] text-soft">{line.isCandidate ? "You" : "Examiner"}</p>
                {line.text}
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
