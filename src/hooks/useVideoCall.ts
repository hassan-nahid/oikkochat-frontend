import { useEffect, useRef, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { useAppSelector } from './useRedux';

export interface CallUser {
    isReceivingCall: boolean;
    from: string;
    name: string;
    signal: any;
    callType: 'video' | 'audio';
}

export const useVideoCall = (socket: Socket | null) => {
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [userVideo, setUserVideo] = useState<MediaStream | null>(null);
    const [callAccepted, setCallAccepted] = useState(false);
    const [callEnded, setCallEnded] = useState(false);
    const [callUser, setCallUser] = useState<CallUser | null>(null);
    const [isCalling, setIsCalling] = useState(false);
    const [callType, setCallType] = useState<'video' | 'audio'>('video');

    const ringtoneAudio = useRef<HTMLAudioElement | null>(null);
    const incomingCallAudio = useRef<HTMLAudioElement | null>(null);

    const myVideo = useRef<HTMLVideoElement>(null);
    const remoteVideo = useRef<HTMLVideoElement>(null);
    const connectionRef = useRef<RTCPeerConnection | null>(null);
    const { user } = useAppSelector((state) => state.auth);

    // ICE servers configuration with TURN for cross-network connectivity
    const rtcConfig = {
        iceServers: [
            // STUN servers for NAT traversal
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' },
            // Free TURN servers for relaying when direct connection fails
            {
                urls: 'turn:openrelay.metered.ca:80',
                username: 'openrelayproject',
                credential: 'openrelayproject',
            },
            {
                urls: 'turn:openrelay.metered.ca:443',
                username: 'openrelayproject',
                credential: 'openrelayproject',
            },
            {
                urls: 'turn:openrelay.metered.ca:443?transport=tcp',
                username: 'openrelayproject',
                credential: 'openrelayproject',
            },
        ],
        iceCandidatePoolSize: 10,
    };

    // Initialize audio
    useEffect(() => {
        ringtoneAudio.current = new Audio('/sounds/ringtone.mp3');
        ringtoneAudio.current.loop = true;
        incomingCallAudio.current = new Audio('/sounds/call_incoming.mp3');
        incomingCallAudio.current.loop = true;
    }, []);

    // Handle sounds
    useEffect(() => {
        if (isCalling && !callAccepted) {
            ringtoneAudio.current?.play().catch(e => console.log('Audio play failed', e));
        } else {
            ringtoneAudio.current?.pause();
            if (ringtoneAudio.current) ringtoneAudio.current.currentTime = 0;
        }
    }, [isCalling, callAccepted]);

    useEffect(() => {
        if (callUser?.isReceivingCall && !callAccepted) {
            incomingCallAudio.current?.play().catch(e => console.log('Audio play failed', e));
        } else {
            incomingCallAudio.current?.pause();
            if (incomingCallAudio.current) incomingCallAudio.current.currentTime = 0;
        }
    }, [callUser, callAccepted]);

    useEffect(() => {
        if (!socket) return;

        socket.on('call-user', (data: { from: string; name: string; signal: any; callType: 'video' | 'audio' }) => {
            console.log('📞 Incoming call from:', data.name);
            setCallUser({
                isReceivingCall: true,
                from: data.from,
                name: data.name,
                signal: data.signal,
                callType: data.callType || 'video'
            });
            setCallType(data.callType || 'video');
        });

        socket.on('end-call', () => {
            leaveCall(false);
        });

        return () => {
            socket.off('call-user');
            socket.off('end-call');
        };
    }, [socket]);

    const setupMediaStream = useCallback(async (isVideo: boolean = true) => {
        try {
            const constraints = {
                video: isVideo,
                audio: true
            };
            const currentStream = await navigator.mediaDevices.getUserMedia(constraints);
            setStream(currentStream);
            if (myVideo.current) {
                myVideo.current.srcObject = currentStream;
            }
            return currentStream;
        } catch (err) {
            console.error('Error accessing media devices:', err);
            return null;
        }
    }, []);

    // Attach stream to video element when it becomes available or ref changes
    useEffect(() => {
        if (stream && myVideo.current) {
            myVideo.current.srcObject = stream;
        }
    }, [stream, myVideo.current]);

    useEffect(() => {
        if (userVideo && remoteVideo.current) {
            remoteVideo.current.srcObject = userVideo;
        }
    }, [userVideo, remoteVideo.current]);

    const callPeer = async (idToCall: string, isVideo: boolean = true) => {
        setIsCalling(true);
        setCallEnded(false);
        setCallType(isVideo ? 'video' : 'audio');

        const currentStream = stream || await setupMediaStream(isVideo);
        if (!currentStream) return;

        const peer = new RTCPeerConnection(rtcConfig);
        connectionRef.current = peer;

        // Add local tracks to peer connection
        currentStream.getTracks().forEach(track => {
            peer.addTrack(track, currentStream);
        });

        // Handle incoming remote stream
        peer.ontrack = (event) => {
            setUserVideo(event.streams[0]);
            if (remoteVideo.current) {
                remoteVideo.current.srcObject = event.streams[0];
            }
        };

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
            if (event.candidate) {
                socket?.emit('ice-candidate', {
                    to: idToCall,
                    candidate: event.candidate
                });
            }
        };

        // Create offer
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);

        socket?.emit('call-user', {
            userToCall: idToCall,
            signalData: offer,
            from: user?._id,
            name: user?.name,
            callType: isVideo ? 'video' : 'audio'
        });
        console.log('📞 Call offer sent to:', idToCall);

        socket?.on('call-accepted', async (signal) => {
            console.log('✅ Call accepted by peer');
            setCallAccepted(true);
            await peer.setRemoteDescription(new RTCSessionDescription(signal));
        });

        socket?.on('ice-candidate', async (data) => {
            try {
                await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (e) {
                console.error('Error adding received ice candidate', e);
            }
        });
    };

    const answerCall = async () => {
        setCallAccepted(true);

        const isVideo = callUser?.callType === 'video';
        const currentStream = stream || await setupMediaStream(isVideo);
        if (!currentStream) return;

        const peer = new RTCPeerConnection(rtcConfig);
        connectionRef.current = peer;

        // Add local tracks
        currentStream.getTracks().forEach(track => {
            peer.addTrack(track, currentStream);
        });

        // Handle incoming remote stream
        peer.ontrack = (event) => {
            setUserVideo(event.streams[0]);
            if (remoteVideo.current) {
                remoteVideo.current.srcObject = event.streams[0];
            }
        };

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
            if (event.candidate && callUser) {
                socket?.emit('ice-candidate', {
                    to: callUser.from,
                    candidate: event.candidate
                });
            }
        };

        // Set remote description (offer)
        if (callUser?.signal) {
            await peer.setRemoteDescription(new RTCSessionDescription(callUser.signal));
        }

        // Create answer
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        if (callUser) {
            socket?.emit('answer-call', {
                signal: answer,
                to: callUser.from
            });
            console.log('✅ Answer sent to:', callUser.from);
        }

        socket?.on('ice-candidate', async (data) => {
            try {
                await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (e) {
                console.error('Error adding received ice candidate', e);
            }
        });
    };

    const leaveCall = (emitEvent: boolean = true) => {
        setCallEnded(true);
        setCallAccepted(false);
        setIsCalling(false);
        setCallUser(null);
        setUserVideo(null);

        if (connectionRef.current) {
            connectionRef.current.close();
            connectionRef.current = null;
        }

        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }

        // Notify other user
        if (emitEvent && callAccepted && callUser) {
            socket?.emit('end-call', { to: callUser.from });
        }
    };

    return {
        callAccepted,
        myVideo,
        userVideo,
        remoteVideo,
        stream,
        callEnded,
        isCalling,
        callUser,
        callPeer,
        answerCall,
        leaveCall,
        setupMediaStream,
        callType
    };
};
