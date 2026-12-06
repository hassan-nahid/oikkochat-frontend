import { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Volume1,
  Volume2,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import type { CallUser } from '../hooks/useVideoCall';
import UserAvatar from './ui/UserAvatar';
import RadialAudioEqualizer from './call/RadialAudioEqualizer';
import DraggablePipView from './call/DraggablePipView';
import { useLiteMode } from '../hooks/useLiteMode';
import { hapticMedium, hapticTap } from '../lib/haptics';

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
  isSpeakerOn: boolean;
  answerCall: () => void;
  rejectCall: () => void;
  leaveCall: () => void;
  toggleScreenShare: () => void;
  toggleSpeaker: () => void;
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
  isSpeakerOn,
  answerCall,
  rejectCall,
  leaveCall,
  toggleScreenShare,
  toggleSpeaker,
}: VideoCallProps) {
  const isLite = useLiteMode();
  const isNative = Capacitor.isNativePlatform();
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [minimizedSessionKey, setMinimizedSessionKey] = useState<string | null>(null);
  const [fillVideo, setFillVideo] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  const isVisible = Boolean(
    (callUser?.isReceivingCall && !callAccepted) || isCalling || callAccepted
  );

  const callSessionKey = isVisible
    ? `${stream?.id || ''}:${callUser?.signal?.sdp?.slice(0, 40) || ''}:${calleeName || ''}`
    : null;
  const showMinimized = Boolean(
    callSessionKey && (callAccepted || isCalling) && minimizedSessionKey === callSessionKey
  );

  // Attach local video preview whenever stream or view mode updates
  useEffect(() => {
    const el = localVideoRef.current;
    if (el && stream) {
      el.srcObject = stream;
      el.play().catch(() => undefined);
    }
  }, [stream, isVisible, showMinimized, callAccepted, callType]);

  // Attach remote video (muted so audio plays exclusively through remoteAudioRef without echo)
  useEffect(() => {
    const el = remoteVideoRef.current;
    if (el && userVideo) {
      el.srcObject = userVideo;
      el.play().catch(() => undefined);
    }
  }, [userVideo, isVisible, showMinimized, callAccepted, callType]);

  // Always play remote audio through dedicated <audio> element and auto-resume if Android WebView pauses/stalls it
  useEffect(() => {
    const audioEl = remoteAudioRef.current;
    if (!audioEl || !userVideo) return;

    audioEl.srcObject = userVideo;
    const ensurePlaying = () => {
      if (audioEl.paused && audioEl.srcObject) {
        audioEl.play().catch(() => undefined);
      }
    };
    ensurePlaying();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') ensurePlaying();
    };
    const audioTracks = userVideo.getAudioTracks();
    audioTracks.forEach((t) => {
      t.onunmute = ensurePlaying;
    });

    audioEl.addEventListener('pause', ensurePlaying);
    audioEl.addEventListener('stalled', ensurePlaying);
    document.addEventListener('visibilitychange', onVisibility);
    const keepAliveId = window.setInterval(ensurePlaying, 5000);

    return () => {
      window.clearInterval(keepAliveId);
      audioEl.removeEventListener('pause', ensurePlaying);
      audioEl.removeEventListener('stalled', ensurePlaying);
      document.removeEventListener('visibilitychange', onVisibility);
      audioTracks.forEach((t) => {
        if (t.onunmute === ensurePlaying) t.onunmute = null;
      });
    };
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

  // Always-mounted dedicated remote audio player
  const remoteAudioElement = (
    <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
  );

  // Minimized floating PiP card (works for both audio & video calls)
  if (showMinimized) {
    return (
      <>
        {remoteAudioElement}
        <div className="oikko-glass-strong fixed bottom-20 right-4 z-50 w-56 overflow-hidden rounded-[24px] shadow-2xl">
          <div className="relative h-36 bg-[#05070a]">
            {callType === 'video' && userVideo ? (
              <video
                ref={remoteVideoRef}
                playsInline
                autoPlay
                muted
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-[#eef3f6]">
                <UserAvatar
                  src={callUser?.picture}
                  name={displayName}
                  className="h-12 w-12"
                  textClassName="text-sm"
                />
                <p className="mt-1.5 max-w-[180px] truncate text-xs font-bold">{displayName}</p>
              </div>
            )}
            <div className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ac)] tabular-nums backdrop-blur-sm">
              {callAccepted ? formatCallDuration(callDuration) : 'Ringing…'}
            </div>
            <button
              type="button"
              onClick={() => setMinimizedSessionKey(null)}
              className="absolute right-2.5 top-2.5 grid h-7 w-7 cursor-pointer place-items-center rounded-xl bg-black/60 text-white hover:bg-black/80"
              title="Expand call"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-3 p-2.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full transition ${
                isMuted ? 'bg-white text-[#05070a]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            {isNative && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  toggleSpeaker();
                }}
                className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full transition ${
                  isSpeakerOn ? 'bg-white text-[#05070a]' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {isSpeakerOn ? <Volume2 className="h-4 w-4" /> : <Volume1 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMinimizedSessionKey(null);
                leaveCall();
              }}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[#ff6b7d] text-white hover:brightness-110"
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
      <div className="animate-oikko-fade fixed inset-0 z-[100] overflow-hidden bg-[#05070a] text-[#eef3f6]">
        {/* Ambient Animated Call Aura (skipped in Lite Mode to save GPU/RAM on low-end phones) */}
        {!isLite && (
          <div
            aria-hidden="true"
            className="animate-oikko-float pointer-events-none absolute -inset-[20%] blur-[30px]"
            style={{
              background:
                'radial-gradient(40% 40% at 50% 45%, color-mix(in srgb, var(--ac) 28%, transparent), transparent 70%), radial-gradient(50% 50% at 15% 90%, rgba(27,63,154,0.42), transparent 70%), radial-gradient(40% 40% at 90% 10%, rgba(75,42,154,0.36), transparent 70%)',
            }}
          />
        )}

        {/* Fullscreen Remote Video Feed when Video Call is Live (object-contain prevents portrait-on-laptop zoom) */}
        {callAccepted && callType === 'video' && userVideo && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#05070a]/75">
            <video
              ref={remoteVideoRef}
              playsInline
              autoPlay
              muted
              className={`h-full w-full transition-all duration-200 ${
                fillVideo ? 'object-cover' : 'object-contain'
              }`}
            />
          </div>
        )}

        {/* Top Floating Glass Status Pills (z-30 so center audio stage never blocks taps) */}
        <div className="absolute left-0 right-0 top-[max(18px,env(safe-area-inset-top))] z-30 flex items-center justify-center gap-1.5 px-3 sm:gap-2.5 sm:px-4">
          <span className="oikko-glass inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-[var(--ac)] sm:px-4">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="min-[400px]:hidden">Encrypted</span>
            <span className="hidden min-[400px]:inline">End-to-end encrypted</span>
          </span>
          <span className="oikko-glass inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-[#eef3f6] sm:gap-2 sm:px-3.5">
            <span className="flex h-3.5 items-end gap-[2px]">
              <i className="block h-[5px] w-[3px] rounded-xs bg-[var(--ac)]" />
              <i className="block h-[8px] w-[3px] rounded-xs bg-[var(--ac)]" />
              <i className="block h-[11px] w-[3px] rounded-xs bg-[var(--ac)]" />
              <i className="block h-[14px] w-[3px] rounded-xs bg-[var(--ac)]" />
            </span>
            {isLite ? 'SD' : 'HD'}
          </span>
          {callAccepted && callType === 'video' && userVideo && (
            <button
              type="button"
              onClick={() => setFillVideo((v) => !v)}
              title={fillVideo ? 'Switch to Fit (no zoom)' : 'Switch to Fill screen'}
              className="oikko-glass cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-[#eef3f6] transition hover:bg-white/[0.14]"
            >
              {fillVideo ? 'Fit' : 'Fill'}
            </button>
          )}
          {(callAccepted || isCalling) && (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setMinimizedSessionKey(callSessionKey);
              }}
              aria-label="Minimize call"
              title="Minimize to PiP"
              className="oikko-glass grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#eef3f6] transition active:scale-95 hover:bg-white/[0.14]"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Center Stage: Incoming Call or Radial Audio Equalizer (pointer-events-none so top pills stay clickable) */}
        {!(callAccepted && callType === 'video' && userVideo) && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 pb-20 text-center">
            <RadialAudioEqualizer
              name={displayName}
              picture={callUser?.picture}
              live={callAccepted}
            />
            <h3 className="text-[30px] font-extrabold tracking-[-0.035em] text-[#eef3f6] sm:text-[34px]">
              {displayName}
            </h3>
            <p
              className={`text-[17px] font-semibold tabular-nums ${
                callAccepted ? 'text-[var(--ac)]' : 'text-[#8895a1]'
              }`}
            >
              {callAccepted
                ? formatCallDuration(callDuration)
                : callUser?.isReceivingCall
                  ? `Incoming ${callType === 'video' ? 'video' : 'voice'} call…`
                  : 'Ringing…'}
            </p>
          </div>
        )}

        {/* Draggable Self Video PiP */}
        {stream && callType === 'video' && (callAccepted || isCalling) && (
          <DraggablePipView videoRef={localVideoRef} isVideoOff={isVideoOff} />
        )}

        {/* Bottom Floating Glass Control Dock (GPU-isolated to prevent jitter over animated equalizer) */}
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(24px,env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-3 will-change-transform [transform:translateZ(0)]">
          <div className="oikko-glass pointer-events-auto flex max-w-full items-center gap-2 rounded-[36px] p-2.5 sm:gap-2.5">
          {callUser?.isReceivingCall && !callAccepted ? (
            <>
              <button
                type="button"
                onClick={() => {
                  hapticMedium();
                  rejectCall();
                }}
                aria-label="Decline call"
                className="flex h-[54px] cursor-pointer items-center gap-2 rounded-full bg-[#ff6b7d] px-6 text-sm font-extrabold text-white shadow-[0_10px_30px_rgba(255,107,125,0.45)] transition active:scale-95 hover:brightness-110"
              >
                <PhoneOff className="h-5 w-5" />
                <span>Decline</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticMedium();
                  answerCall();
                }}
                aria-label="Accept call"
                className="oikko-btn-primary flex h-[54px] cursor-pointer items-center gap-2 rounded-full px-6 text-sm font-extrabold"
              >
                <Phone className="h-5 w-5" />
                <span>Accept</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                title={isMuted ? 'Unmute' : 'Mute'}
                className={`grid h-[52px] w-[52px] cursor-pointer place-items-center rounded-full transition sm:h-[58px] sm:w-[58px] ${
                  isMuted
                    ? 'bg-white text-[#111]'
                    : 'bg-white/[0.1] text-[#eef3f6] hover:bg-white/[0.2]'
                }`}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {isNative && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    toggleSpeaker();
                  }}
                  aria-label={isSpeakerOn ? 'Switch to earpiece' : 'Turn loudspeaker on'}
                  title={isSpeakerOn ? 'Loudspeaker On' : 'Earpiece'}
                  className={`grid h-[52px] w-[52px] cursor-pointer place-items-center rounded-full transition active:scale-95 sm:h-[58px] sm:w-[58px] ${
                    isSpeakerOn
                      ? 'bg-white text-[#111]'
                      : 'bg-white/[0.1] text-[#eef3f6] hover:bg-white/[0.2]'
                  }`}
                >
                  {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <Volume1 className="h-5 w-5" />}
                </button>
              )}

              {callType === 'video' && (
                <>
                  <button
                    type="button"
                    onClick={toggleVideo}
                    aria-label={isVideoOff ? 'Turn camera on' : 'Turn camera off'}
                    title={isVideoOff ? 'Turn camera on' : 'Turn camera off'}
                    className={`grid h-[52px] w-[52px] cursor-pointer place-items-center rounded-full transition sm:h-[58px] sm:w-[58px] ${
                      isVideoOff
                        ? 'bg-white text-[#111]'
                        : 'bg-white/[0.1] text-[#eef3f6] hover:bg-white/[0.2]'
                    }`}
                  >
                    {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                  </button>

                  {callAccepted && (
                    <button
                      type="button"
                      onClick={toggleScreenShare}
                      aria-label="Share screen"
                      title="Share screen"
                      className={`hidden h-[58px] w-[58px] cursor-pointer place-items-center rounded-full transition sm:grid ${
                        isScreenSharing
                          ? 'bg-[var(--ac)] text-[#03140d]'
                          : 'bg-white/[0.1] text-[#eef3f6] hover:bg-white/[0.2]'
                      }`}
                    >
                      <MonitorUp className="h-5 w-5" />
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  leaveCall();
                }}
                aria-label="End call"
                className="flex h-[52px] cursor-pointer items-center gap-2 rounded-full bg-[#ff6b7d] px-5 text-[15px] font-extrabold text-white shadow-[0_10px_30px_rgba(255,107,125,0.45)] transition active:scale-95 hover:brightness-110 sm:h-[58px] sm:px-6 sm:text-base"
              >
                <PhoneOff className="h-5 w-5" />
                <span>End</span>
              </button>
            </>
          )}
          </div>
        </div>
      </div>
    </>
  );
}
