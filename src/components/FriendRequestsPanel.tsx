import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { getOnlineFriends, acceptFriendRequest, rejectFriendRequest } from '../store/slices/friendsSlice';
import { getMe } from '../store/slices/authSlice';
import { Button } from './ui/button';
import { Check, X, Users } from 'lucide-react';

export const FriendRequestsPanel = () => {
  const dispatch = useAppDispatch();
  const { friendRequests, loading } = useAppSelector((state) => state.friends);

  const handleAccept = async (senderId: string) => {
    try {
      await dispatch(acceptFriendRequest(senderId)).unwrap();
      // Refresh user data to update friend requests and friends list
      await dispatch(getMe()).unwrap();
      // Refresh online friends after accepting
      dispatch(getOnlineFriends());
    } catch (error) {
      console.error('Failed to accept friend request:', error);
    }
  };

  const handleReject = async (senderId: string) => {
    try {
      await dispatch(rejectFriendRequest(senderId)).unwrap();
      // Refresh user data to update friend requests list
      await dispatch(getMe()).unwrap();
    } catch (error) {
      console.error('Failed to reject friend request:', error);
    }
  };

  if (friendRequests.received.length === 0 && friendRequests.sent.length === 0) {
    return null;
  }

  return (
    <div className="border-b border-gray-200 p-3 md:p-4">
      {/* Received Friend Requests */}
      {friendRequests.received.length > 0 && (
        <div className="mb-3 md:mb-4">
          <h3 className="text-xs md:text-sm font-semibold text-gray-600 mb-2 flex items-center gap-2">
            <Users className="w-3 h-3 md:w-4 md:h-4" />
            Friend Requests ({friendRequests.received.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.received.map((user) => (
              <div
                key={user._id}
                className="flex items-center justify-between p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                  <div className="relative shrink-0">
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-xs md:text-sm">
                      {user.name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 text-sm md:text-base truncate">{user.name || user.username}</p>
                    <p className="text-xs text-gray-500 truncate">@{user.username}</p>
                  </div>
                </div>
                <div className="flex gap-1 md:gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleAccept(user._id)}
                    disabled={loading}
                    className="bg-green-600 hover:bg-green-700 h-7 w-7 md:h-8 md:w-8 p-0"
                  >
                    <Check className="w-3 h-3 md:w-4 md:h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleReject(user._id)}
                    disabled={loading}
                    className="h-7 w-7 md:h-8 md:w-8 p-0"
                  >
                    <X className="w-3 h-3 md:w-4 md:h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sent Friend Requests */}
      {friendRequests.sent.length > 0 && (
        <div>
          <h3 className="text-xs md:text-sm font-semibold text-gray-600 mb-2">
            Sent Requests ({friendRequests.sent.length})
          </h3>
          <div className="space-y-2">
            {friendRequests.sent.map((user) => (
              <div
                key={user._id}
                className="flex items-center justify-between p-2 rounded-lg bg-gray-50"
              >
                <div className="flex items-center gap-2 md:gap-3 min-w-0">
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-xs md:text-sm shrink-0">
                    {user.name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 text-sm md:text-base truncate">{user.name || user.username}</p>
                    <p className="text-xs text-gray-500">Pending...</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
