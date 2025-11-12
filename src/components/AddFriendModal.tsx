import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { searchUsers, sendFriendRequest, clearSearchResults, blockUser, removeFriend } from '../store/slices/friendsSlice';
import { getMe } from '../store/slices/authSlice';
import { Button } from './ui/button';
import { X, Search, UserPlus, Loader2, UserCheck, Clock, Ban, UserMinus } from 'lucide-react';

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddFriendModal({ isOpen, onClose }: AddFriendModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const dispatch = useAppDispatch();
  const { searchResults, loading } = useAppSelector((state) => state.friends);
  const { user } = useAppSelector((state) => state.auth);
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      await dispatch(searchUsers(searchQuery));
    }
  };

  const handleSendRequest = async (receiverId: string) => {
    setLoadingUserId(receiverId);
    try {
      await dispatch(sendFriendRequest(receiverId)).unwrap();
      // Refresh user data to update sent requests list immediately
      await dispatch(getMe()).unwrap();
      // Refresh search to update relationship status
      if (searchQuery.trim()) {
        await dispatch(searchUsers(searchQuery));
      }
    } catch (error) {
      console.error('Failed to send friend request:', error);
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    setLoadingUserId(friendId);
    try {
      await dispatch(removeFriend(friendId)).unwrap();
      // Refresh user data to update friends list immediately
      await dispatch(getMe()).unwrap();
      // Refresh search
      if (searchQuery.trim()) {
        await dispatch(searchUsers(searchQuery));
      }
    } catch (error) {
      console.error('Failed to remove friend:', error);
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleBlockUser = async (blockUserId: string) => {
    if (confirm('Are you sure you want to block this user?')) {
      setLoadingUserId(blockUserId);
      try {
        await dispatch(blockUser(blockUserId)).unwrap();
        // Refresh user data to update blocked users list immediately
        await dispatch(getMe()).unwrap();
        // Refresh search
        if (searchQuery.trim()) {
          await dispatch(searchUsers(searchQuery));
        }
      } catch (error) {
        console.error('Failed to block user:', error);
      } finally {
        setLoadingUserId(null);
      }
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    dispatch(clearSearchResults());
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md p-4 md:p-6 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl md:text-2xl font-bold">Add Friend</h2>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-700">
            <X className="h-5 w-5 md:h-6 md:w-6" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mb-4">
          <div className="flex space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 md:h-5 md:w-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or username..."
                className="w-full pl-9 md:pl-10 pr-3 md:pr-4 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <Button type="submit" disabled={loading} className="shrink-0">
              {loading ? <Loader2 className="h-4 w-4 md:h-5 md:w-5 animate-spin" /> : <Search className="h-4 w-4 md:h-5 md:w-5" />}
            </Button>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto">
          {searchResults.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm md:text-base">
              {loading ? 'Searching...' : 'Search for users to add as friends'}
            </div>
          ) : (
            <div className="space-y-3">
              {searchResults.map((searchUser) => {
                const isSelf = searchUser._id === user?._id;
                const isLoading = loadingUserId === searchUser._id;
                const relationshipStatus = searchUser.relationshipStatus || 'none';

                return (
                  <div
                    key={searchUser._id}
                    className="flex items-center justify-between p-2 md:p-3 border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-center space-x-2 md:space-x-3 min-w-0 flex-1">
                      {searchUser.picture ? (
                        <img
                          src={searchUser.picture}
                          alt={searchUser.name}
                          className="h-10 w-10 md:h-12 md:w-12 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                          {searchUser.name?.charAt(0).toUpperCase() || searchUser.username?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 text-sm md:text-base truncate">{searchUser.name || searchUser.username}</p>
                        <p className="text-xs md:text-sm text-gray-500 truncate">@{searchUser.username}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 md:gap-2 shrink-0">
                      {isSelf ? (
                        <span className="text-xs md:text-sm text-gray-500">You</span>
                      ) : relationshipStatus === 'friend' ? (
                        <>
                          <span className="text-xs md:text-sm text-green-600 flex items-center gap-1">
                            <UserCheck className="h-3 w-3 md:h-4 md:w-4" />
                            <span className="hidden sm:inline">Friend</span>
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemoveFriend(searchUser._id)}
                            disabled={isLoading}
                            className="h-7 md:h-8 px-2"
                          >
                            <UserMinus className="h-3 w-3 md:h-4 md:w-4" />
                          </Button>
                        </>
                      ) : relationshipStatus === 'blocked' ? (
                        <span className="text-xs md:text-sm text-red-600 flex items-center gap-1">
                          <Ban className="h-3 w-3 md:h-4 md:w-4" />
                          <span className="hidden sm:inline">Blocked</span>
                        </span>
                      ) : relationshipStatus === 'request_sent' ? (
                        <span className="text-xs md:text-sm text-blue-600 flex items-center gap-1">
                          <Clock className="h-3 w-3 md:h-4 md:w-4" />
                          <span className="hidden sm:inline">Pending</span>
                        </span>
                      ) : relationshipStatus === 'request_received' ? (
                        <span className="text-xs md:text-sm text-orange-600">Wants to be friends</span>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleSendRequest(searchUser._id)}
                            disabled={isLoading}
                            className="h-7 md:h-8 px-2"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin" />
                            ) : (
                              <>
                                <UserPlus className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                                <span className="hidden sm:inline">Add</span>
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleBlockUser(searchUser._id)}
                            disabled={isLoading}
                            className="h-7 md:h-8 px-2"
                          >
                            <Ban className="h-3 w-3 md:h-4 md:w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
