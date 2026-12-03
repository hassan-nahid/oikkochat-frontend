import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Users,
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

interface AddFriendModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  onClose: () => void;
}

export default function AddFriendModal({
  isOpen,
  darkMode = true,
  onClose,
}: AddFriendModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);

  const dispatch = useAppDispatch();
  const { searchResults, loading } = useAppSelector((state) => state.friends);
  const { user } = useAppSelector((state) => state.auth);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchQuery('');
        setHasSearched(false);
        dispatch(clearSearchResults());
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, isOpen, onClose]);

  // Debounced live search as user types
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

  // Theme tokens
  const panelBg = darkMode
    ? 'bg-[#131720] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-900';
  const borderCol = darkMode ? 'border-zinc-800' : 'border-zinc-200';
  const inputBg = darkMode
    ? 'bg-[#0B0E14] border-zinc-700/80 text-zinc-100 placeholder-zinc-500'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400';
  const cardBg = darkMode
    ? 'bg-[#0B0E14]/80 border-zinc-800/90 hover:border-zinc-700'
    : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl ${panelBg}`}
          >
            {/* Header */}
            <div className={`flex items-center justify-between border-b px-5 py-4 ${borderCol}`}>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <UserPlus className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Add Friends</h2>
                  <p className={`text-[11px] ${mutedText}`}>
                    Find people by name or @username
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className={`rounded-lg p-1.5 transition ${mutedText} ${
                  darkMode ? 'hover:bg-zinc-800 hover:text-zinc-100' : 'hover:bg-zinc-100 hover:text-zinc-900'
                }`}
                aria-label="Close modal"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className={`border-b px-5 py-3.5 ${borderCol}`}>
              <div className="relative flex items-center">
                <Search className={`pointer-events-none absolute left-3.5 h-4 w-4 ${mutedText}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (!val.trim()) setHasSearched(false);
                  }}
                  placeholder="Type a name or @username..."
                  autoFocus
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-emerald-500 ${inputBg}`}
                />
                {loading ? (
                  <Loader2 className="absolute right-3.5 h-4 w-4 animate-spin text-emerald-500" />
                ) : (
                  searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setHasSearched(false);
                        dispatch(clearSearchResults());
                      }}
                      className={`absolute right-3 rounded-md p-0.5 ${mutedText} hover:text-emerald-400`}
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )
                )}
              </div>
            </form>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto p-4">
              {loading && searchResults.length === 0 ? (
                <div className="space-y-2.5">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className={`flex items-center gap-3 rounded-xl border p-3 animate-pulse ${borderCol}`}
                    >
                      <div className={`h-10 w-10 rounded-full ${darkMode ? 'bg-zinc-800' : 'bg-zinc-200'}`} />
                      <div className="flex-1 space-y-2">
                        <div className={`h-3 w-28 rounded ${darkMode ? 'bg-zinc-800' : 'bg-zinc-200'}`} />
                        <div className={`h-2.5 w-20 rounded ${darkMode ? 'bg-zinc-800/70' : 'bg-zinc-200/70'}`} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${borderCol} ${
                      darkMode ? 'bg-[#0B0E14]' : 'bg-zinc-50'
                    }`}
                  >
                    <Users className={`h-5 w-5 ${mutedText}`} />
                  </div>
                  <p className="mt-3 text-sm font-medium">
                    {hasSearched ? 'No users found' : 'Search for users to add as friends'}
                  </p>
                  <p className={`mt-1 max-w-xs text-xs ${mutedText}`}>
                    {hasSearched
                      ? `No accounts matched "${searchQuery.trim()}". Try another name or username.`
                      : 'Start typing a name or username above to find people on Oikko.me.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((searchUser) => {
                    const isSelf = searchUser._id === user?._id;
                    const isBusy = loadingUserId === searchUser._id;
                    const relationshipStatus = searchUser.relationshipStatus || 'none';
                    const displayName = searchUser.name || searchUser.username;

                    return (
                      <div
                        key={searchUser._id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${cardBg}`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <UserAvatar
                            src={searchUser.picture}
                            name={displayName}
                            className="h-10 w-10"
                            textClassName="text-xs"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{displayName}</p>
                            <p className={`truncate text-xs ${mutedText}`}>
                              @{searchUser.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isSelf ? (
                            <span
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${borderCol} ${mutedText}`}
                            >
                              You
                            </span>
                          ) : relationshipStatus === 'friend' ? (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Friends</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFriend(searchUser._id, displayName)}
                                disabled={isBusy}
                                title="Remove friend"
                                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${mutedText} hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50`}
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <UserMinus className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </>
                          ) : relationshipStatus === 'blocked' ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-[11px] font-medium text-red-400">
                              <Ban className="h-3.5 w-3.5" />
                              <span>Blocked</span>
                            </span>
                          ) : relationshipStatus === 'request_sent' ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-400">
                              <Clock className="h-3.5 w-3.5" />
                              <span>Pending</span>
                            </span>
                          ) : relationshipStatus === 'request_received' ? (
                            <button
                              type="button"
                              onClick={() => handleAcceptRequest(searchUser._id, displayName)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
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
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <UserPlus className="h-3.5 w-3.5" />
                                )}
                                <span>Add</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBlockUser(searchUser._id, displayName)}
                                disabled={isBusy}
                                title="Block user"
                                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${mutedText} hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50`}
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
