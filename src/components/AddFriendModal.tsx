import { useEffect, useState } from 'react';
import {
  X,
  Search,
  UserPlus,
  Loader2,
  UserCheck,
  Clock,
  Ban,
  UserMinus,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import {
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  clearSearchResults,
  blockUser,
  removeFriend,
} from '../store/slices/friendsSlice';
import { getMe } from '../store/slices/authSlice';
import UserAvatar from './ui/UserAvatar';
import GlassModal from './ui/GlassModal';

interface AddFriendModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  onClose: () => void;
}

export default function AddFriendModal({ isOpen, onClose }: AddFriendModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);

  const dispatch = useAppDispatch();
  const { searchResults, loading } = useAppSelector((state) => state.friends);
  const { user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      dispatch(clearSearchResults());
      return;
    }

    const timer = window.setTimeout(() => {
      setHasSearched(true);
      dispatch(searchUsers(trimmed));
    }, 300);

    return () => window.clearTimeout(timer);
  }, [dispatch, isOpen, searchQuery]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setHasSearched(true);
    await dispatch(searchUsers(trimmed));
  };

  const refreshAfterAction = async () => {
    await dispatch(getMe());
    if (searchQuery.trim()) {
      await dispatch(searchUsers(searchQuery.trim()));
    }
  };

  const handleSendRequest = async (receiverId: string, name: string) => {
    setLoadingUserId(receiverId);
    try {
      await dispatch(sendFriendRequest(receiverId)).unwrap();
      toast.success(`Friend request sent to ${name}`);
      await refreshAfterAction();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to send request');
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleAcceptRequest = async (senderId: string, name: string) => {
    setLoadingUserId(senderId);
    try {
      await dispatch(acceptFriendRequest(senderId)).unwrap();
      toast.success(`You and ${name} are now friends`);
      await refreshAfterAction();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to accept request');
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleRemoveFriend = async (friendId: string, name: string) => {
    setLoadingUserId(friendId);
    try {
      await dispatch(removeFriend(friendId)).unwrap();
      toast.info(`Removed ${name} from friends`);
      await refreshAfterAction();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to remove friend');
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleBlockUser = async (blockUserId: string, name: string) => {
    if (!window.confirm(`Block ${name}? They will no longer be able to message you.`)) return;
    setLoadingUserId(blockUserId);
    try {
      await dispatch(blockUser(blockUserId)).unwrap();
      toast.info(`Blocked ${name}`);
      await refreshAfterAction();
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to block user');
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setHasSearched(false);
    dispatch(clearSearchResults());
    onClose();
  };

  return (
    <GlassModal
      open={isOpen}
      onClose={handleClose}
      title="Add friends"
      subtitle="Find people by name or @username"
      icon={<UserPlus className="h-5 w-5" />}
    >
      <form onSubmit={handleSearchSubmit} className="px-4 pb-1 pt-3.5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3.5 text-[#8895a1] focus-within:border-[var(--ac)]/40">
          <Search className="h-4 w-4 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (!val.trim()) setHasSearched(false);
            }}
            placeholder="Type a name or @username…"
            autoFocus
            className="w-full bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none"
          />
          {loading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--ac)]" />
          ) : (
            searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setHasSearched(false);
                  dispatch(clearSearchResults());
                }}
                className="cursor-pointer rounded-lg p-1 text-[#8895a1] hover:text-[#eef3f6]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>
      </form>

      <div className="max-h-[54vh] min-h-[210px] overflow-y-auto px-3 pb-4 pt-2">
        {loading && searchResults.length === 0 ? (
          <div className="space-y-2 px-1 pt-1">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3"
              >
                <div className="h-10 w-10 rounded-full bg-white/[0.08]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded bg-white/[0.08]" />
                  <div className="h-2.5 w-20 rounded bg-white/[0.06]" />
                </div>
              </div>
            ))}
          </div>
        ) : searchResults.length === 0 ? (
          <div className="px-4 py-9 text-center text-[#8895a1]">
            <div className="mx-auto mb-3.5 grid h-14 w-14 place-items-center rounded-[20px] bg-white/[0.06] text-[#eef3f6]">
              {hasSearched ? <Search className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
            </div>
            <p className="text-sm font-bold text-[#eef3f6]">
              {hasSearched ? `No one found for “${searchQuery.trim()}”` : 'Find people to chat with'}
            </p>
            <p className="mt-1 text-xs">
              {hasSearched
                ? 'Check the spelling or try their @username.'
                : 'Search by name or @username.'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {searchResults.map((searchUser) => {
              const isSelf = searchUser._id === user?._id;
              const isBusy = loadingUserId === searchUser._id;
              const relationshipStatus = searchUser.relationshipStatus || 'none';
              const displayName = searchUser.name || searchUser.username;

              return (
                <div
                  key={searchUser._id}
                  className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-white/[0.05]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <UserAvatar
                      src={searchUser.picture}
                      name={displayName}
                      className="h-11 w-11"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#eef3f6]">{displayName}</p>
                      <p className="truncate text-xs text-[#8895a1]">@{searchUser.username}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isSelf ? (
                      <span className="rounded-xl border border-white/[0.09] px-3 py-1 text-xs font-semibold text-[#8895a1]">
                        You
                      </span>
                    ) : relationshipStatus === 'friend' ? (
                      <>
                        <span
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[var(--ac)]"
                          style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Friends</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(searchUser._id, displayName)}
                          disabled={isBusy}
                          title="Remove friend"
                          className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/[0.09] text-[#8895a1] transition hover:border-[#ff6b7d]/40 hover:bg-[#ff6b7d]/10 hover:text-[#ff6b7d] disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserMinus className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </>
                    ) : relationshipStatus === 'blocked' ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#ff6b7d]/15 px-2.5 py-1.5 text-xs font-bold text-[#ff6b7d]">
                        <Ban className="h-3.5 w-3.5" />
                        <span>Blocked</span>
                      </span>
                    ) : relationshipStatus === 'request_sent' ? (
                      <span className="oikko-btn-ghost inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs text-[#ffb86b]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Request sent</span>
                      </span>
                    ) : relationshipStatus === 'request_received' ? (
                      <button
                        type="button"
                        onClick={() => handleAcceptRequest(searchUser._id, displayName)}
                        disabled={isBusy}
                        className="oikko-btn-primary inline-flex cursor-pointer items-center gap-1 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>Accept</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSendRequest(searchUser._id, displayName)}
                          disabled={isBusy}
                          className="oikko-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="h-3.5 w-3.5" />
                          )}
                          <span>Add friend</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlockUser(searchUser._id, displayName)}
                          disabled={isBusy}
                          title="Block user"
                          className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/[0.09] text-[#8895a1] transition hover:border-[#ff6b7d]/40 hover:bg-[#ff6b7d]/10 hover:text-[#ff6b7d] disabled:opacity-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </GlassModal>
  );
}
