import React, { useEffect, useState } from 'react';
import { Phone, Video, X, Mic, MicOff, VideoOff } from 'lucide-react';
import { useVideoCall } from '../hooks/useVideoCall';
import { Socket } from 'socket.io-client';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

interface VideoCallProps {
    socket: Socket | null;
    receiverId: string;
    receiverName: string;
}

const VideoCall: React.FC<VideoCallProps> = ({ socket, receiverId, receiverName }) => {
    const {
        callAccepted,
        myVideo,
        remoteVideo,
        callEnded,
        isCalling,
        callUser,
        callPeer,
        answerCall,
        leaveCall,
        stream,
        callType,
        userVideo
    } = useVideoCall(socket);

    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (callUser?.isReceivingCall && !callAccepted) {
            setIsModalOpen(true);
        }
    }, [callUser, callAccepted]);

    useEffect(() => {
        if (callAccepted) {
            setIsModalOpen(true);
        }
    }, [callAccepted]);

    // Re-attach streams when modal opens
    useEffect(() => {
        if (isModalOpen) {
            if (stream && myVideo.current) {
                myVideo.current.srcObject = stream;
            }
            if (userVideo && remoteVideo.current) {
                remoteVideo.current.srcObject = userVideo;
            }
        }
    }, [isModalOpen, stream, userVideo, myVideo, remoteVideo]);

    useEffect(() => {
        if (callEnded) {
            const timer = setTimeout(() => {
                setIsModalOpen(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [callEnded]);

    const handleStartCall = (isVideo: boolean) => {
        setIsModalOpen(true);
        callPeer(receiverId, isVideo);
    };

    const handleEndCall = () => {
        leaveCall();
        setIsModalOpen(false);
    };

    if (!isModalOpen && !isCalling) {
        return (
            <div className="flex items-center gap-1">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleStartCall(false)}
                    title="Start Voice Call"
                >
                    <Phone className="h-5 w-5" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleStartCall(true)}
                    title="Start Video Call"
                >
                    <Video className="h-5 w-5" />
                </Button>
            </div>
        );
    }

    return (
        <>
            {/* Trigger Button (hidden when modal is open but kept for structure if needed) */}
            {/* Trigger Button (hidden when modal is open but kept for structure if needed) */}
            {!isModalOpen && (
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleStartCall(false)}
                        title="Start Voice Call"
                    >
                        <Phone className="h-5 w-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleStartCall(true)}
                        title="Start Video Call"
                    >
                        <Video className="h-5 w-5" />
                    </Button>
                </div>
            )}

            {/* Video Call Modal/Overlay */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="relative w-full max-w-4xl bg-gray-900 rounded-xl overflow-hidden shadow-2xl border border-gray-800">

                        {/* Header */}
                        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent z-10 flex justify-between items-center">
                            <div className="text-white font-semibold">
                                {callAccepted ? (
                                    <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                        Connected with {receiverName}
                                    </span>
                                ) : isCalling ? (
                                    <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                                        Calling {receiverName}...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                                        Incoming {callUser?.callType === 'audio' ? 'Voice' : 'Video'} Call from {callUser?.name || 'Unknown'}
                                    </span>
                                )}
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-white hover:bg-white/20"
                                onClick={() => setIsModalOpen(false)}
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Video Area */}
                        <div className="relative aspect-video bg-black flex items-center justify-center">
                            {/* Remote Video (Main) */}
                            {callAccepted && !callEnded ? (
                                <video
                                    playsInline
                                    ref={remoteVideo}
                                    autoPlay
                                    className={`w-full h-full object-cover ${callType === 'audio' ? 'hidden' : ''}`}
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center text-gray-400">
                                    <div className="w-24 h-24 rounded-full bg-gray-800 flex items-center justify-center mb-4">
                                        {callType === 'audio' ? (
                                            <Phone className="h-10 w-10 opacity-50" />
                                        ) : (
                                            <Video className="h-10 w-10 opacity-50" />
                                        )}
                                    </div>
                                    <p>{isCalling ? 'Waiting for answer...' : 'Ready to connect'}</p>
                                </div>
                            )}

                            {/* Audio Call Avatar Overlay */}
                            {callAccepted && !callEnded && callType === 'audio' && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-white z-10">
                                    <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mb-4 animate-pulse">
                                        <span className="text-4xl font-semibold">{receiverName.charAt(0).toUpperCase()}</span>
                                    </div>
                                    <p className="text-xl font-semibold">{receiverName}</p>
                                    <p className="text-sm text-gray-400">Voice Call</p>
                                    {/* Hidden video element for audio playback */}
                                    <video
                                        playsInline
                                        ref={remoteVideo}
                                        autoPlay
                                        className="hidden"
                                    />
                                </div>
                            )}

                            {/* Local Video (PIP) */}
                            {stream && (
                                <div className="absolute bottom-4 right-4 w-48 aspect-video bg-gray-800 rounded-lg overflow-hidden border-2 border-gray-700 shadow-lg">
                                    <video
                                        playsInline
                                        muted
                                        ref={myVideo}
                                        autoPlay
                                        className={`w-full h-full object-cover transform scale-x-[-1] ${callType === 'audio' ? 'hidden' : ''}`} // Mirror effect
                                    />
                                </div>
                            )}
                        </div>

                        {/* Controls */}
                        <div className="p-6 bg-gray-900 flex justify-center items-center gap-6">
                            {callUser?.isReceivingCall && !callAccepted ? (
                                <>
                                    <Button
                                        onClick={answerCall}
                                        className="bg-green-600 hover:bg-green-700 text-white rounded-full p-4 w-16 h-16 flex items-center justify-center"
                                    >
                                        <Phone className="h-8 w-8" />
                                    </Button>
                                    <Button
                                        onClick={handleEndCall}
                                        className="bg-red-600 hover:bg-red-700 text-white rounded-full p-4 w-16 h-16 flex items-center justify-center"
                                    >
                                        <Phone className="h-8 w-8 transform rotate-[135deg]" />
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    onClick={handleEndCall}
                                    className="bg-red-600 hover:bg-red-700 text-white rounded-full p-4 w-16 h-16 flex items-center justify-center"
                                >
                                    <Phone className="h-8 w-8 transform rotate-[135deg]" />
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default VideoCall;
