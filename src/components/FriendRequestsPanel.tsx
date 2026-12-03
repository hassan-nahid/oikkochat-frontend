import { Check, X, Users, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import {
  getOnlineFriends,
  acceptFriendRequest,
  rejectFriendRequest,
} from '../store/slices/friendsSlice';
import { getMe } from '../store/slices/authSlice';
import UserAvatar from './ui/UserAvatar';

interface FriendRequestsPanelProps {
  darkMode?: boolean;
}

export const FriendRequestsPanel = ({ darkMode = true }: FriendRequestsPanelProps) => {
  const dispatch = useAppDispatch();
  const { friendRequests, loading } = useAppSelector((state) => state.friends);

  const handleAccept = async (senderId: string, name: string) => {
    try {
      await dispatch(acceptFriendRequest(senderId)).unwrap();
      await dispatch(getMe()).unwrap();
      dispatch(getOnlineFriends());
      toast.success(`Accepted ${name}'s friend request`);
    } catch {
      toast.error('Failed to accept friend request');
    }
  };

  const handleReject = async (senderId: string) => {
    try {
      await dispatch(rejectFriendRequest(senderId)).unwrap();
      await dispatch(getMe()).unwrap();
      toast.info('Friend request declined');
    } catch {
      toast.error('Failed to decline friend request');
    }
  };

  const cardBg = darkMode
    ? 'bg-[#0B0E14]/80 border-zinc-800 hover:border-zinc-700'
    : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';

  if (friendRequests.received.length === 0 && friendRequests.sent.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <Users className={`h-8 w-8 ${mutedText} opacity-50`} />
        <p className="mt-3 text-sm font-medium">No pending requests</p>
        <p className={`mt-1 text-xs ${mutedText}`}>
          Incoming and outgoing friend requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-2">
      {/* Received Friend Requests */}
      {friendRequests.received.length > 0 && (
        <div>
          <h3 className={`mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
            Incoming ({friendRequests.received.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.received.map((reqUser) => {
              const displayName = reqUser.name || reqUser.username;
              return (
                <div
                  key={reqUser._id}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition ${cardBg}`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <UserAvatar
                      src={reqUser.picture}
                      name={displayName}
                      className="h-9 w-9"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{displayName}</p>
                      <p className={`truncate text-xs ${mutedText}`}>@{reqUser.username}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAccept(reqUser._id, displayName)}
                      disabled={loading}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:opacity-50"
                      title="Accept"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(reqUser._id)}
                      disabled={loading}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                      title="Decline"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sent Friend Requests */}
      {friendRequests.sent.length > 0 && (
        <div>
          <h3 className={`mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
            Sent ({friendRequests.sent.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.sent.map((sentUser) => {
              const displayName = sentUser.name || sentUser.username;
              return (
                <div
                  key={sentUser._id}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 ${cardBg}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      src={sentUser.picture}
                      name={displayName}
                      className="h-9 w-9"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{displayName}</p>
                      <p className={`flex items-center gap-1 text-[11px] text-amber-400`}>
                        <Clock className="h-3 w-3" /> Pending
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
