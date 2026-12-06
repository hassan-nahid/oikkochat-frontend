import { useEffect, useRef, useState, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useAppSelector } from './useRedux';
import api from '../config/api';
import {
  showBrowserNotification,
  startIncomingRingtone,
  startOutgoingRingtone,
} from '../lib/notifications';
import { clearIncomingCallNotification } from '../lib/capacitorPush';
import { getAdaptiveVideoProfile } from '../lib/performanceMode';
import {
  onNativeAudioRouteChange,
  reapplyNativeCallAudio,
  setNativeSpeaker,
  startNativeCallAudio,
  stopNativeCallAudio,
} from '../lib/callAudio';

export interface CallUser {
  isReceivingCall: boolean;
  from: string;
  name: string;
  picture?: string;
  signal: RTCSessionDescriptionInit;
  callType: 'video' | 'audio';
}

const FALLBACK_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
  {
    urls: 'turn:openrelay.metered.ca:443?transport=tcp',
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

let cachedIceServers: { servers: RTCIceServer[]; expiresAt: number } | null = null;

async function fetchRtcConfig(): Promise<RTCConfiguration> {
  if (cachedIceServers && cachedIceServers.expiresAt > Date.now()) {
    return { iceServers: cachedIceServers.servers, iceCandidatePoolSize: 10 };
  }

  try {
    const res = await api.get('/auth/ice-servers');
    const servers = res.data?.data?.iceServers as RTCIceServer[] | undefined;
    if (servers && servers.length > 0) {
      cachedIceServers = {
        servers,
        expiresAt: Date.now() + 60 * 60 * 1000, // Cache for 1 hour
      };
      return { iceServers: servers, iceCandidatePoolSize: 10 };
    }
  } catch {
    // Fallback gracefully
  }

  return { iceServers: FALLBACK_ICE_SERVERS, iceCandidatePoolSize: 10 };
}

export const useVideoCall = (socket: Socket | null) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [userVideo, setUserVideo] = useState<MediaStream | null>(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [callEnded, setCallEnded] = useState(false);
  const [callUser, setCallUser] = useState<CallUser | null>(null);
  const [calleeName, setCalleeName] = useState<string>('');
  const [isCalling, setIsCalling] = useState(false);
  const [callType, setCallType] = useState<'video' | 'audio'>('video');
  const [callDuration, setCallDuration] = useState(0);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);

  const connectionRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const activePeerIdRef = useRef<string | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const iceDisconnectTimerRef = useRef<number | null>(null);
  const isInitiatorRef = useRef(false);
  const renegotiatingRef = useRef(false);
  const lastIceRestartAtRef = useRef(0);

  const { user } = useAppSelector((state) => state.auth);

  // Incoming call melodic ringtone + vibration + background notification
  useEffect(() => {
    if (!callUser?.isReceivingCall || callAccepted) return;
    showBrowserNotification(
      `Incoming ${callUser.callType === 'video' ? 'Video' : 'Audio'} Call`,
      `${callUser.name} is calling you on Oikko.me`
    );
    return startIncomingRingtone();
  }, [callUser, callAccepted]);

  // Active call duration timer
  useEffect(() => {
    if (!callAccepted || callEnded) return;
    const interval = window.setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [callAccepted, callEnded]);

  const resetCallState = useCallback(() => {
    void clearIncomingCallNotification();
    void stopNativeCallAudio();
    if (iceDisconnectTimerRef.current) {
      window.clearTimeout(iceDisconnectTimerRef.current);
      iceDisconnectTimerRef.current = null;
    }
    if (connectionRef.current) {
      connectionRef.current.ontrack = null;
      connectionRef.current.onicecandidate = null;
      connectionRef.current.oniceconnectionstatechange = null;
      connectionRef.current.close();
      connectionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    remoteStreamRef.current = null;
    pendingIceCandidatesRef.current = [];
    activePeerIdRef.current = null;
    isInitiatorRef.current = false;
    renegotiatingRef.current = false;
    lastIceRestartAtRef.current = 0;

    setStream(null);
    setUserVideo(null);
    setCallAccepted(false);
    setCallEnded(true);
    setIsCalling(false);
    setCallUser(null);
    setCalleeName('');
    setCallDuration(0);
    setIsScreenSharing(false);
    setIsSpeakerOn(false);
  }, []);

  const isCallAudioActive = isCalling || callAccepted;

  // Native Android earpiece/speaker/TWS routing + proximity sensor screen-off during calls
  useEffect(() => {
    if (!isCallAudioActive) return;
    let cancelled = false;
    void startNativeCallAudio(callType === 'video').then((state) => {
      if (!cancelled && state) {
        setIsSpeakerOn(state.speaker);
      }
    });
    const unsubscribe = onNativeAudioRouteChange((state) => {
      setIsSpeakerOn(state.speaker);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isCallAudioActive, callType]);

  // Re-apply chosen audio route after local/remote media streams attach (prevents WebView audio reset)
  useEffect(() => {
    if (!isCallAudioActive) return;
    if (!stream && !userVideo) return;
    void reapplyNativeCallAudio();
  }, [stream, userVideo, isCallAudioActive]);

  // Ensure native audio mode & proximity wake lock are released if hook unmounts
  useEffect(() => {
    return () => {
      void stopNativeCallAudio();
    };
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn((prev) => {
      const next = !prev;
      void setNativeSpeaker(next, callType === 'video');
      return next;
    });
  }, [callType]);

  // Outgoing dial ringback tone + 45s auto-timeout if unanswered
  useEffect(() => {
    if (!isCalling || callAccepted) return;
    const stopRing = startOutgoingRingtone();
    const timeoutId = window.setTimeout(() => {
      toast.info('No answer');
      const targetId = activePeerIdRef.current;
      if (socket && targetId) {
        socket.emit('end-call', { to: targetId });
      }
      resetCallState();
    }, 45_000);
    return () => {
      stopRing();
      window.clearTimeout(timeoutId);
    };
  }, [isCalling, callAccepted, resetCallState, socket]);

  const leaveCall = useCallback(
    (emitEndEvent = true) => {
      const targetId = activePeerIdRef.current || callUser?.from;
      if (emitEndEvent && socket && targetId) {
        socket.emit('end-call', { to: targetId });
      }
      resetCallState();
    },
    [callUser, resetCallState, socket]
  );

  const rejectCall = useCallback(() => {
    if (socket && callUser?.from) {
      socket.emit('reject-call', { to: callUser.from, reason: 'Call declined' });
    }
    resetCallState();
  }, [callUser, resetCallState, socket]);

  const setupMediaStream = useCallback(async (isVideo = true) => {
    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 48000,
      channelCount: 1,
    };

    const videoProfile = getAdaptiveVideoProfile();
    const videoConstraints: MediaTrackConstraints | false = !isVideo
      ? false
      : videoProfile.constraints;

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: audioConstraints,
      });
      mediaStream.getAudioTracks().forEach((track) => {
        if ('contentHint' in track) {
          track.contentHint = 'speech';
        }
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      return mediaStream;
    } catch {
      // If camera failed on a video call, fallback to audio-only so call still works
      if (isVideo) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: audioConstraints,
          });
          audioOnly.getAudioTracks().forEach((track) => {
            if ('contentHint' in track) {
              track.contentHint = 'speech';
            }
          });
          toast.info('Camera unavailable — continuing with audio only');
          streamRef.current = audioOnly;
          setStream(audioOnly);
          return audioOnly;
        } catch {
          // Fall through
        }
      }
      toast.error('Microphone or camera permission denied');
      return null;
    }
  }, []);

  const triggerIceRestart = useCallback(
    async (peer: RTCPeerConnection | null, targetUserId: string | null) => {
      if (!peer || !targetUserId || !socket || !socket.connected) return;
      if (peer.signalingState !== 'stable') return;
      if (renegotiatingRef.current) return;
      const now = Date.now();
      if (now - lastIceRestartAtRef.current < 8000) return;

      renegotiatingRef.current = true;
      lastIceRestartAtRef.current = now;
      try {
        const offer = await peer.createOffer({ iceRestart: true });
        await peer.setLocalDescription(offer);
        socket.emit('call-renegotiate', {
          to: targetUserId,
          signal: offer,
        });
      } catch {
        renegotiatingRef.current = false;
      }
    },
    [socket]
  );

  // Watchdog: detect silent/frozen inbound audio (e.g. carrier CGNAT timeout) and auto-recover via ICE restart
  useEffect(() => {
    if (!callAccepted || callEnded) return;
    let prevAudioBytes = -1;
    let stalledTicks = 0;

    const interval = window.setInterval(async () => {
      const peer = connectionRef.current;
      const peerId = activePeerIdRef.current;
      if (!peer || !peerId || typeof peer.getStats !== 'function') return;

      try {
        const stats = await peer.getStats();
        let currentAudioBytes = -1;
        stats.forEach((report) => {
          if (
            report.type === 'inbound-rtp' &&
            (report.kind === 'audio' || report.mediaType === 'audio') &&
            typeof report.bytesReceived === 'number'
          ) {
            currentAudioBytes = report.bytesReceived;
          }
        });

        if (currentAudioBytes < 0) return;

        if (prevAudioBytes >= 0 && currentAudioBytes === prevAudioBytes) {
          stalledTicks += 1;
          // 2 consecutive 4s ticks (8s) of zero incoming audio packets -> recover automatically
          if (stalledTicks >= 2) {
            stalledTicks = 0;
            void reapplyNativeCallAudio();
            void triggerIceRestart(peer, peerId);
          }
        } else {
          stalledTicks = 0;
        }
        prevAudioBytes = currentAudioBytes;
      } catch {
        // Ignore getStats failures on older WebViews
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [callAccepted, callEnded, triggerIceRestart]);

  const attachPeerHandlers = useCallback(
    (peer: RTCPeerConnection, targetUserId: string) => {
      remoteStreamRef.current = new MediaStream();

      peer.ontrack = (event) => {
        const incomingStream = event.streams?.[0];
        if (incomingStream) {
          incomingStream.getTracks().forEach((track) => {
            if (remoteStreamRef.current && !remoteStreamRef.current.getTrackById(track.id)) {
              remoteStreamRef.current.addTrack(track);
            }
          });
        } else if (event.track && remoteStreamRef.current) {
          if (!remoteStreamRef.current.getTrackById(event.track.id)) {
            remoteStreamRef.current.addTrack(event.track);
          }
        }

        if (remoteStreamRef.current) {
          setUserVideo(new MediaStream(remoteStreamRef.current.getTracks()));
        }
      };

      peer.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('ice-candidate', {
            to: targetUserId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      peer.oniceconnectionstatechange = () => {
        const state = peer.iceConnectionState;
        if (state === 'connected' || state === 'completed') {
          renegotiatingRef.current = false;
          if (iceDisconnectTimerRef.current) {
            window.clearTimeout(iceDisconnectTimerRef.current);
            iceDisconnectTimerRef.current = null;
          }
        } else if (state === 'disconnected') {
          // Recover smoothly after brief mobile Wi-Fi <-> 4G handoffs via real ICE-restart offer
          if (!iceDisconnectTimerRef.current) {
            iceDisconnectTimerRef.current = window.setTimeout(() => {
              iceDisconnectTimerRef.current = null;
              if (peer.iceConnectionState === 'disconnected') {
                void triggerIceRestart(peer, targetUserId);
              }
            }, 2500);
          }
        } else if (state === 'failed') {
          void triggerIceRestart(peer, targetUserId);
        }
      };
    },
    [socket, triggerIceRestart]
  );

  // Socket signaling listeners
  useEffect(() => {
    if (!socket) return;

    const handleIncomingCall = (data: {
      from: string;
      name: string;
      picture?: string;
      signal: RTCSessionDescriptionInit;
      callType: 'video' | 'audio';
    }) => {
      setCallEnded(false);
      setCallUser({
        isReceivingCall: true,
        from: data.from,
        name: data.name,
        picture: data.picture,
        signal: data.signal,
        callType: data.callType || 'video',
      });
      setCallType(data.callType || 'video');
    };

    const handleCallAccepted = async (signal: RTCSessionDescriptionInit) => {
      setCallAccepted(true);
      setIsCalling(false);
      setCallDuration(0);

      const peer = connectionRef.current;
      if (peer) {
        try {
          await peer.setRemoteDescription(new RTCSessionDescription(signal));
          for (const candidate of pendingIceCandidatesRef.current) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingIceCandidatesRef.current = [];
        } catch {
          // Ignore duplicate remote description errors
        }
      }
    };

    const handleIceCandidate = async (data: { candidate: RTCIceCandidateInit }) => {
      if (!data?.candidate) return;
      const peer = connectionRef.current;
      if (peer && peer.remoteDescription) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch {
          // Ignore stale candidate
        }
      } else {
        pendingIceCandidatesRef.current.push(data.candidate);
      }
    };

    const handleCallRenegotiate = async (data: {
      from: string;
      signal: RTCSessionDescriptionInit;
    }) => {
      const peer = connectionRef.current;
      if (!peer || !data?.signal || data.from !== activePeerIdRef.current) return;
      try {
        // Resolve glare: callee is polite (rolls back); caller keeps its own offer
        if (peer.signalingState !== 'stable') {
          if (isInitiatorRef.current) return;
          await peer.setLocalDescription({ type: 'rollback' });
        }
        await peer.setRemoteDescription(new RTCSessionDescription(data.signal));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('call-renegotiate-answer', {
          to: data.from,
          signal: answer,
        });
        void reapplyNativeCallAudio();
      } catch {
        // Ignore transient renegotiation race
      }
    };

    const handleCallRenegotiateAnswer = async (data: {
      from: string;
      signal: RTCSessionDescriptionInit;
    }) => {
      const peer = connectionRef.current;
      if (!peer || !data?.signal || data.from !== activePeerIdRef.current) return;
      try {
        if (peer.signalingState === 'have-local-offer') {
          await peer.setRemoteDescription(new RTCSessionDescription(data.signal));
        }
      } catch {
        // Ignore stale answer
      } finally {
        renegotiatingRef.current = false;
      }
    };

    const handleEndCall = () => {
      resetCallState();
    };

    const handleCallRejected = (data: { reason?: string }) => {
      toast.info(data?.reason || 'Call declined');
      resetCallState();
    };

    const handleCallUnavailable = (data: { reason?: string }) => {
      toast.error(data?.reason || 'User is offline');
      resetCallState();
    };

    socket.on('call-user', handleIncomingCall);
    socket.on('call-accepted', handleCallAccepted);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('call-renegotiate', handleCallRenegotiate);
    socket.on('call-renegotiate-answer', handleCallRenegotiateAnswer);
    socket.on('end-call', handleEndCall);
    socket.on('call-rejected', handleCallRejected);
    socket.on('call-unavailable', handleCallUnavailable);

    return () => {
      socket.off('call-user', handleIncomingCall);
      socket.off('call-accepted', handleCallAccepted);
      socket.off('ice-candidate', handleIceCandidate);
      socket.off('call-renegotiate', handleCallRenegotiate);
      socket.off('call-renegotiate-answer', handleCallRenegotiateAnswer);
      socket.off('end-call', handleEndCall);
      socket.off('call-rejected', handleCallRejected);
      socket.off('call-unavailable', handleCallUnavailable);
    };
  }, [resetCallState, socket]);

  const callPeer = useCallback(
    async (idToCall: string, isVideo = true, peerDisplayName = '') => {
      if (!socket || !socket.connected) {
        toast.error('Connection not ready. Please try again.');
        return;
      }
      if (!user) return;

      setIsCalling(true);
      setCallEnded(false);
      setCallType(isVideo ? 'video' : 'audio');
      setIsSpeakerOn(isVideo);
      setCalleeName(peerDisplayName);
      activePeerIdRef.current = idToCall;
      isInitiatorRef.current = true;

      const [currentStream, rtcConfig] = await Promise.all([
        streamRef.current ? Promise.resolve(streamRef.current) : setupMediaStream(isVideo),
        fetchRtcConfig(),
      ]);
      if (!currentStream) {
        resetCallState();
        return;
      }

      const peer = new RTCPeerConnection(rtcConfig);
      connectionRef.current = peer;

      const { maxBitrateBps } = getAdaptiveVideoProfile();
      currentStream.getTracks().forEach((track) => {
        const sender = peer.addTrack(track, currentStream);
        if (track.kind === 'video' && maxBitrateBps && typeof sender.getParameters === 'function') {
          try {
            const params = sender.getParameters();
            if (!params.encodings || params.encodings.length === 0) {
              params.encodings = [{}];
            }
            params.encodings[0].maxBitrate = maxBitrateBps;
            void sender.setParameters(params).catch(() => undefined);
          } catch {
            // Older WebViews without setParameters gracefully skip bitrate capping
          }
        }
      });

      attachPeerHandlers(peer, idToCall);

      try {
        const offer = await peer.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: isVideo,
        });
        await peer.setLocalDescription(offer);

        socket.emit('call-user', {
          userToCall: idToCall,
          signalData: offer,
          from: user._id,
          name: user.name,
          picture: user.picture,
          callType: isVideo ? 'video' : 'audio',
        });
      } catch {
        toast.error('Failed to initiate call');
        resetCallState();
      }
    },
    [attachPeerHandlers, resetCallState, setupMediaStream, socket, user]
  );

  const answerCall = useCallback(async () => {
    if (!socket || !callUser) return;
    void clearIncomingCallNotification();
    setCallAccepted(true);
    setCallEnded(false);
    setCallDuration(0);
    activePeerIdRef.current = callUser.from;
    isInitiatorRef.current = false;

    const isVideo = callUser.callType === 'video';
    setIsSpeakerOn(isVideo);
    const [currentStream, rtcConfig] = await Promise.all([
      streamRef.current ? Promise.resolve(streamRef.current) : setupMediaStream(isVideo),
      fetchRtcConfig(),
    ]);
    if (!currentStream) {
      resetCallState();
      return;
    }

    const peer = new RTCPeerConnection(rtcConfig);
    connectionRef.current = peer;

    currentStream.getTracks().forEach((track) => {
      peer.addTrack(track, currentStream);
    });

    attachPeerHandlers(peer, callUser.from);

    try {
      await peer.setRemoteDescription(new RTCSessionDescription(callUser.signal));
      for (const candidate of pendingIceCandidatesRef.current) {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      }
      pendingIceCandidatesRef.current = [];

      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socket.emit('answer-call', {
        signal: answer,
        to: callUser.from,
      });
    } catch {
      toast.error('Failed to answer call');
      resetCallState();
    }
  }, [attachPeerHandlers, callUser, resetCallState, setupMediaStream, socket]);

  const toggleScreenShare = useCallback(async () => {
    const peer = connectionRef.current;
    const localStream = streamRef.current;
    if (!peer || !localStream) return;

    if (isScreenSharing) {
      const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const camTrack = camStream.getVideoTracks()[0];
      const sender = peer.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) {
        await sender.replaceTrack(camTrack);
      }
      setIsScreenSharing(false);
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      const sender = peer.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
        screenTrack.onended = () => {
          setIsScreenSharing(false);
        };
        setIsScreenSharing(true);
      }
    } catch {
      // User cancelled screen share prompt
    }
  }, [isScreenSharing]);

  // Auto-execute Answer / Decline when tapped directly on Android native CallStyle banner
  useEffect(() => {
    if (!callUser?.isReceivingCall || callAccepted) return;

    const executeAction = (action: string | null) => {
      if (!action) return;
      sessionStorage.removeItem('oikko_pending_call_action');
      void clearIncomingCallNotification();
      if (action === 'answer') {
        void answerCall();
      } else if (action === 'decline') {
        rejectCall();
      }
    };

    executeAction(sessionStorage.getItem('oikko_pending_call_action'));

    const onCallAction = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      executeAction(detail);
    };

    window.addEventListener('oikko:call-action', onCallAction);
    return () => window.removeEventListener('oikko:call-action', onCallAction);
  }, [answerCall, callAccepted, callUser, rejectCall]);

  return {
    stream,
    userVideo,
    callAccepted,
    callEnded,
    callUser,
    calleeName,
    isCalling,
    callType,
    callDuration,
    isScreenSharing,
    isSpeakerOn,
    callPeer,
    answerCall,
    rejectCall,
    leaveCall,
    toggleScreenShare,
    toggleSpeaker,
  };
};
