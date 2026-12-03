import { useEffect, useRef, useState } from 'react';
import UserAvatar from './ui/UserAvatar';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Minimize2,
  Maximize2,
  User,
} from 'lucide-react';
import type { CallUser } from '../hooks/useVideoCall';

interface VideoCallProps {
  stream: MediaStream | null;
  userVideo: MediaStream | null;
  callAccepted: boolean;
  callUser: CallUser | null;
  calleeName?: string;
  isCalling: boolean;
  callType: 'video' | 'audio';
  callDuration: number;
  isScreenSharing: boolean;
  answerCall: () => void;
  rejectCall: () => void;
  leaveCall: () => void;
  toggleScreenShare: () => void;
}

function formatCallDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function VideoCall({
  stream,
  userVideo,
  callAccepted,
  callUser,
  calleeName,
  isCalling,
  callType,
  callDuration,
  isScreenSharing,
  answerCall,
  rejectCall,
  leaveCall,
  toggleScreenShare,
}: VideoCallProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  const isVisible = Boolean((callUser?.isReceivingCall && !callAccepted) || isCalling || callAccepted);

  // Attach local video preview whenever stream or view mode updates
  useEffect(() => {
    const el = localVideoRef.current;
    if (el && stream) {
      el.srcObject = stream;
      el.play().catch(() => undefined);
    }
  }, [stream, isVisible, isMinimized, callAccepted, callType]);

  // Attach remote video (muted so audio plays exclusively through remoteAudioRef without echo)
  useEffect(() => {
    const el = remoteVideoRef.current;
    if (el && userVideo) {
      el.srcObject = userVideo;
      el.play().catch(() => undefined);
    }
  }, [userVideo, isVisible, isMinimized, callAccepted, callType]);

  // Always play remote audio through dedicated <audio> element (fixes audio calls & PiP!)
  useEffect(() => {
    const audioEl = remoteAudioRef.current;
    if (audioEl && userVideo) {
      audioEl.srcObject = userVideo;
      audioEl.play().catch(() => undefined);
    }
  }, [userVideo, isVisible, callAccepted]);

  const toggleMute = () => {
    if (!stream) return;
    const next = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setIsMuted(next);
  };

  const toggleVideo = () => {
    if (!stream) return;
    const next = !isVideoOff;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });
    setIsVideoOff(next);
  };

  if (!isVisible) return null;

  const displayName = callUser?.name || calleeName || 'Contact';

  // Dedicated always-mounted remote audio player (works for audio calls, video calls, and PiP)
  const remoteAudioElement = (
    <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
  );

  // Floating Picture-in-Picture mini-window during active call
  if (isMinimized && callAccepted) {
    return (
      <>
        {remoteAudioElement}
        <div className="fixed bottom-20 right-4 z-50 w-56 overflow-hidden rounded-2xl border border-zinc-700 bg-[#131720] shadow-2xl">
          <div className="relative h-36 bg-[#0B0E14]">
            {callType === 'video' && userVideo ? (
              <video ref={remoteVideoRef} playsInline autoPlay muted className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-zinc-200">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <User className="h-6 w-6" />
                </div>
                <p className="mt-1.5 text-xs font-medium">{displayName}</p>
              </div>
            )}
            <div className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-emerald-400 tabular-nums">
              {formatCallDuration(callDuration)}
            </div>
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              className="absolute right-2 top-2 rounded-lg bg-black/60 p-1.5 text-white hover:bg-black/80"
              title="Expand call"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-3 p-2.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`rounded-full p-2 text-white ${isMuted ? 'bg-red-500' : 'bg-zinc-700 hover:bg-zinc-600'}`}
            >
              {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={leaveCall}
              className="rounded-full bg-red-600 p-2 text-white hover:bg-red-500"
            >
              <PhoneOff className="h-4 w-4" />
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {remoteAudioElement}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6">
        <div className="relative flex h-full max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-[#0B0E14] text-zinc-100 shadow-2xl">
          {/* Top bar */}
          <div className="z-10 flex items-center justify-between border-b border-zinc-800/80 bg-[#131720]/90 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <h3 className="text-sm font-semibold">{displayName}</h3>
                <p className="text-xs text-zinc-400 tabular-nums">
                  {callAccepted
                    ? `${callType === 'video' ? 'Video' : 'Audio'} call • ${formatCallDuration(callDuration)}`
                    : isCalling
                      ? 'Ringing...'
                      : `Incoming ${callType} call`}
                </p>
              </div>
            </div>

            {callAccepted && (
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className="rounded-xl border border-zinc-700 p-2 text-zinc-300 hover:bg-zinc-800"
                title="Minimize to PiP"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Main call stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#0B0E14]">
            {/* Incoming call screen */}
            {callUser?.isReceivingCall && !callAccepted ? (
              <div className="flex flex-col items-center gap-5 p-6 text-center">
                <UserAvatar
                  src={callUser?.picture}
                  name={displayName}
                  className="h-24 w-24 border-2 border-emerald-500/40"
                  textClassName="text-2xl"
                />
                <div>
                  <h2 className="text-2xl font-semibold">{displayName}</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Incoming {callType === 'video' ? 'Video' : 'Voice'} Call...
                  </p>
                </div>
                <div className="mt-2 flex items-center gap-6">
                  <button
                    type="button"
                    onClick={rejectCall}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white shadow-lg hover:bg-red-500"
                    aria-label="Decline call"
                  >
                    <PhoneOff className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={answerCall}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg hover:bg-emerald-500 animate-bounce"
                    aria-label="Accept call"
                  >
                    <Phone className="h-6 w-6" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Remote stream */}
                {callAccepted && callType === 'video' && userVideo ? (
                  <video
                    ref={remoteVideoRef}
                    playsInline
                    autoPlay
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-zinc-300">
                    <UserAvatar
                      src={callUser?.picture}
                      name={displayName}
                      className={`h-24 w-24 border-2 ${
                        callAccepted ? 'border-emerald-500/50' : 'border-zinc-700 animate-pulse'
                      }`}
                      textClassName="text-2xl"
                    />
                    <p className="text-lg font-medium">{displayName}</p>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {callAccepted
                        ? `Connected • ${formatCallDuration(callDuration)}`
                        : 'Calling...'}
                    </p>
                  </div>
                )}

                {/* Local self-view PiP */}
                {stream && callType === 'video' && (
                  <div className="absolute bottom-4 right-4 h-36 w-28 sm:h-40 sm:w-52 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-xl">
                    <video
                      ref={localVideoRef}
                      playsInline
                      muted
                      autoPlay
                      className="h-full w-full object-cover -scale-x-100"
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bottom controls */}
          {(callAccepted || isCalling) && (
            <div className="flex items-center justify-center gap-4 border-t border-zinc-800/80 bg-[#131720] px-6 py-4">
              <button
                type="button"
                onClick={toggleMute}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                  isMuted ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {callType === 'video' && (
                <>
                  <button
                    type="button"
                    onClick={toggleVideo}
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                      isVideoOff ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                    }`}
                    title={isVideoOff ? 'Turn camera on' : 'Turn camera off'}
                  >
                    {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                  </button>

                  {callAccepted && (
                    <button
                      type="button"
                      onClick={toggleScreenShare}
                      className={`hidden sm:flex h-12 w-12 items-center justify-center rounded-full transition ${
                        isScreenSharing
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                      }`}
                      title="Share screen"
                    >
                      <MonitorUp className="h-5 w-5" />
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={leaveCall}
                className="flex h-12 w-14 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-500"
                title="End call"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
