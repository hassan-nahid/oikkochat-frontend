import type { FC } from 'react';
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

export const FriendRequestsPanel: FC<FriendRequestsPanelProps> = () => {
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

  if (friendRequests.received.length === 0 && friendRequests.sent.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-[20px] bg-white/[0.06] text-[#8895a1]">
          <Users className="h-6 w-6" />
        </div>
        <p className="mt-3.5 text-sm font-bold text-[#eef3f6]">No pending requests</p>
        <p className="mt-1 text-xs text-[#8895a1]">
          Incoming and outgoing friend requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-2">
      {friendRequests.received.length > 0 && (
        <div>
          <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#8895a1]">
            Incoming ({friendRequests.received.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.received.map((reqUser) => {
              const displayName = reqUser.name || reqUser.username;
              return (
                <div
                  key={reqUser._id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 transition hover:bg-white/[0.06]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <UserAvatar
                      src={reqUser.picture}
                      name={displayName}
                      className="h-10 w-10"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#eef3f6]">{displayName}</p>
                      <p className="truncate text-xs text-[#8895a1]">@{reqUser.username}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAccept(reqUser._id, displayName)}
                      disabled={loading}
                      className="oikko-btn-primary grid h-9 w-9 cursor-pointer place-items-center rounded-xl disabled:opacity-50"
                      title="Accept"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(reqUser._id)}
                      disabled={loading}
                      className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-[#ff6b7d]/30 bg-[#ff6b7d]/10 text-[#ff6b7d] transition hover:bg-[#ff6b7d]/20 disabled:opacity-50"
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

      {friendRequests.sent.length > 0 && (
        <div>
          <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#8895a1]">
            Sent ({friendRequests.sent.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.sent.map((sentUser) => {
              const displayName = sentUser.name || sentUser.username;
              return (
                <div
                  key={sentUser._id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      src={sentUser.picture}
                      name={displayName}
                      className="h-10 w-10"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#eef3f6]">{displayName}</p>
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-[#ffb86b]">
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
