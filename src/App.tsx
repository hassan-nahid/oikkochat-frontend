import { useEffect } from 'react';
import { useSocket } from './hooks/useSocket';
import { useAppDispatch, useAppSelector } from './hooks/useRedux';
import { getMe } from './store/slices/authSlice';
import { updateFriendsList, updateReceivedRequests, updateSentRequests, updateFriendOnlineStatus } from './store/slices/friendsSlice';
import { addOnlineUser, removeOnlineUser, setOnlineUsers } from './store/slices/chatSlice';
import { getSocket } from './config/socket';
import type { IUser } from './types';

const App = () => {
  useSocket();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    // Always fetch fresh user data when token exists, regardless of isAuthenticated state
    // (isAuthenticated can be true from localStorage but data might be stale)
    if (token) {
      dispatch(getMe()).then((result) => {
        if (result.meta.requestStatus === 'fulfilled' && result.payload) {
          const userData = result.payload as IUser;
          
          // Update friends list from user data (check if populated)
          if (userData.friends && userData.friends.length > 0) {
            const firstFriend = userData.friends[0];
            if (typeof firstFriend === 'object' && firstFriend._id) {
              // Friends are populated
              dispatch(updateFriendsList(userData.friends as IUser[]));
            }
          }
          
          // Update friend requests (check if populated)
          if (userData.pendingRequests && userData.pendingRequests.length > 0) {
            const firstRequest = userData.pendingRequests[0];
            if (typeof firstRequest === 'object' && firstRequest._id) {
              dispatch(updateReceivedRequests(userData.pendingRequests as IUser[]));
            }
          }
          
          if (userData.sentRequests && userData.sentRequests.length > 0) {
            const firstRequest = userData.sentRequests[0];
            if (typeof firstRequest === 'object' && firstRequest._id) {
              dispatch(updateSentRequests(userData.sentRequests as IUser[]));
            }
          }
        }
      });
    }
  }, [dispatch]);

  // Global socket event listeners for online status
  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = getSocket();
    if (!socket) return;

    // Listen for initial online friends list
    const handleOnlineFriendsList = (data: { onlineFriends: string[] }) => {
      dispatch(setOnlineUsers(data.onlineFriends));
      
      // Update each friend's online status
      data.onlineFriends.forEach((userId: string) => {
        dispatch(updateFriendOnlineStatus({ userId, isOnline: true }));
      });
    };

    // Listen for friend coming online
    const handleUserOnline = (data: { userId: string; timestamp: Date }) => {
      dispatch(addOnlineUser(data.userId));
      dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: true }));
    };

    // Listen for friend going offline
    const handleUserOffline = (data: { userId: string; lastSeen: Date }) => {
      dispatch(removeOnlineUser(data.userId));
      dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: false }));
    };

    socket.on('online-friends-list', handleOnlineFriendsList);
    socket.on('user-online', handleUserOnline);
    socket.on('user-offline', handleUserOffline);

    return () => {
      socket.off('online-friends-list', handleOnlineFriendsList);
      socket.off('user-online', handleUserOnline);
      socket.off('user-offline', handleUserOffline);
    };
  }, [isAuthenticated, dispatch]);

  return null;
}
export default App