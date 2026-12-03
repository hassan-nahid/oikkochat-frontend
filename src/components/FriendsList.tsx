import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { getOnlineFriends } from '../store/slices/friendsSlice';
import { Circle } from 'lucide-react';

interface FriendsListProps {
  onConversationClick: (userId: string) => void;
  activeConversation: string | null;
  searchQuery: string;
}

export default function FriendsList({ onConversationClick, activeConversation, searchQuery }: FriendsListProps) {
  const dispatch = useAppDispatch();
  const { friends } = useAppSelector((state) => state.friends);
  const { onlineUsers, conversations, messages, typingUsers } = useAppSelector((state) => state.chat);

  useEffect(() => {
    // Refresh online friends status periodically
    const interval = setInterval(() => {
      if (friends.length > 0) {
        dispatch(getOnlineFriends());
      }
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [dispatch, friends.length]);

  const filteredFriends = friends.filter((friend) =>
    friend.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friend.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (friends.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 p-4">
        <p className="text-center">No friends yet. Add some friends to start chatting!</p>
      </div>
    );
  }

  return (
    <div>
      {filteredFriends.map((friend) => {
        const isOnline = friend.isOnline || onlineUsers.includes(friend._id);
        const isActive = activeConversation === friend._id;
        const isTyping = typingUsers[friend._id];
        
        // Get last message from this friend
        const friendMessages = messages[friend._id] || [];
        const lastMessage = friendMessages[friendMessages.length - 1];
        
        // Find conversation for unread count
        const conversation = conversations.find(c => 
          Array.isArray(c.participants) && c.participants.includes(friend._id)
        );
        const unreadCount = conversation?.unreadCount || 0;
        
        // Format last message timestamp
        const getTimeDisplay = (date: Date) => {
          const now = new Date();
          const msgDate = new Date(date);
          const diffMs = now.getTime() - msgDate.getTime();
          const diffMins = Math.floor(diffMs / 60000);
          const diffHours = Math.floor(diffMs / 3600000);
          const diffDays = Math.floor(diffMs / 86400000);
          
          if (diffMins < 1) return 'Just now';
          if (diffMins < 60) return `${diffMins}m`;
          if (diffHours < 24) return `${diffHours}h`;
          if (diffDays < 7) return `${diffDays}d`;
          return msgDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        };

        return (
          <div
            key={friend._id}
            onClick={() => onConversationClick(friend._id)}
            className={`p-3 md:p-4 cursor-pointer hover:bg-gray-50 transition ${
              isActive ? 'bg-blue-50 border-l-4 border-blue-600' : ''
            }`}
          >
            <div className="flex items-center space-x-2 md:space-x-3">
              <div className="relative shrink-0">
                {friend.picture ? (
                  <img
                    src={friend.picture}
                    alt={friend.name}
                    className="h-10 w-10 md:h-12 md:w-12 rounded-full"
                  />
                ) : (
                  <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                    {friend.name?.charAt(0).toUpperCase() || friend.username?.charAt(0).toUpperCase()}
                  </div>
                )}
                {isOnline && (
                  <Circle className="absolute bottom-0 right-0 h-2.5 w-2.5 md:h-3 md:w-3 bg-green-500 border-2 border-white rounded-full fill-green-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm md:text-base text-gray-900 truncate">{friend.name || friend.username}</h4>
                  {lastMessage && (
                    <span className="text-xs text-gray-500 ml-2 shrink-0">
                      {getTimeDisplay(new Date(lastMessage.createdAt))}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs md:text-sm text-gray-500 truncate">
                    {isTyping ? (
                      <span className="text-blue-600 italic">typing...</span>
                    ) : lastMessage ? (
                      <span className={unreadCount > 0 && !isActive ? 'font-semibold text-gray-900' : ''}>
                        {lastMessage.content}
                      </span>
                    ) : (
                      <span className="text-gray-400">No messages yet</span>
                    )}
                  </p>
                  {unreadCount > 0 && !isActive && (
                    <span className="ml-2 bg-blue-600 text-white text-xs font-semibold px-1.5 md:px-2 py-0.5 md:py-1 rounded-full shrink-0">
                      {unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
