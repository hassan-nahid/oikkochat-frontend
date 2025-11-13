import { useState } from 'react';
import { X, UserMinus, Ban, AlertTriangle } from 'lucide-react';
import { useAppDispatch } from '../hooks/useRedux';
import { removeFriend, blockUser, unblockUser, reportFriend } from '../store/slices/friendsSlice';
import { getMe } from '../store/slices/authSlice';
import { fetchConversations } from '../store/slices/chatSlice';
import { Button } from './ui/button';

interface FriendProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  friend: {
    _id: string;
    name: string;
    username: string;
    picture?: string;
    email?: string;
    isOnline?: boolean;
    lastSeen?: Date;
    relationshipStatus?: string;
  } | null;
}

export default function FriendProfileModal({ isOpen, onClose, friend }: FriendProfileModalProps) {
  const dispatch = useAppDispatch();
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  if (!isOpen || !friend) return null;

  const handleRemoveFriend = async () => {
    if (!window.confirm(`Remove ${friend.name} from your friends?`)) return;
    setActionLoading(true);
    try {
      await dispatch(removeFriend(friend._id)).unwrap();
      // Refresh user data and conversations
      await dispatch(getMe()).unwrap();
      dispatch(fetchConversations());
      onClose();
    } catch (error) {
      console.error('Failed to remove friend:', error);
      alert('Failed to remove friend');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlockUser = async () => {
    if (!window.confirm(`Block ${friend.name}? This will also remove them from your friends.`)) return;
    setActionLoading(true);
    try {
      await dispatch(blockUser(friend._id)).unwrap();
      // Refresh user data and conversations
      await dispatch(getMe()).unwrap();
      dispatch(fetchConversations());
      onClose();
    } catch (error) {
      console.error('Failed to block user:', error);
      alert('Failed to block user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblockUser = async () => {
    setActionLoading(true);
    try {
      await dispatch(unblockUser(friend._id)).unwrap();
      // Refresh user data
      await dispatch(getMe()).unwrap();
      onClose();
    } catch (error) {
      console.error('Failed to unblock user:', error);
      alert('Failed to unblock user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReportUser = async () => {
    if (!reportReason.trim()) {
      alert('Please provide a reason for reporting');
      return;
    }
    setActionLoading(true);
    try {
      await dispatch(reportFriend({ userId: friend._id, reason: reportReason })).unwrap();
      // Refresh user data
      await dispatch(getMe()).unwrap();
      alert('User reported successfully');
      setShowReportDialog(false);
      setReportReason('');
      onClose();
    } catch (error) {
      console.error('Failed to report user:', error);
      alert('Failed to report user');
    } finally {
      setActionLoading(false);
    }
  };

  const isBlocked = friend.relationshipStatus === 'blocked';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-6 w-6" />
        </button>

        {/* Profile Header */}
        <div className="flex flex-col items-center mb-6">
          {friend.picture ? (
            <img
              src={friend.picture}
              alt={friend.name}
              className="h-24 w-24 rounded-full object-cover mb-3"
            />
          ) : (
            <div className="h-24 w-24 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-semibold mb-3">
              {friend.name?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
          <h2 className="text-2xl font-bold text-gray-900">{friend.name}</h2>
          <p className="text-gray-500">@{friend.username}</p>
          <div className="flex items-center mt-2">
            <div className={`h-2 w-2 rounded-full mr-2 ${friend.isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
            <span className="text-sm text-gray-600">
              {friend.isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Actions */}
        {!showReportDialog ? (
          <div className="space-y-3">
            <Button
              onClick={handleRemoveFriend}
              variant="outline"
              className="w-full flex items-center justify-center space-x-2"
              disabled={actionLoading || isBlocked}
            >
              <UserMinus className="h-4 w-4" />
              <span>Remove Friend</span>
            </Button>

            {isBlocked ? (
              <Button
                onClick={handleUnblockUser}
                variant="outline"
                className="w-full flex items-center justify-center space-x-2 text-green-600 border-green-600 hover:bg-green-50"
                disabled={actionLoading}
              >
                <Ban className="h-4 w-4" />
                <span>Unblock User</span>
              </Button>
            ) : (
              <Button
                onClick={handleBlockUser}
                variant="outline"
                className="w-full flex items-center justify-center space-x-2 text-red-600 border-red-600 hover:bg-red-50"
                disabled={actionLoading}
              >
                <Ban className="h-4 w-4" />
                <span>Block User</span>
              </Button>
            )}

            <Button
              onClick={() => setShowReportDialog(true)}
              variant="outline"
              className="w-full flex items-center justify-center space-x-2 text-orange-600 border-orange-600 hover:bg-orange-50"
              disabled={actionLoading}
            >
              <AlertTriangle className="h-4 w-4" />
              <span>Report User</span>
            </Button>

            <Button
              onClick={onClose}
              variant="ghost"
              className="w-full"
            >
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900">Report User</h3>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Please describe the reason for reporting this user..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={4}
            />
            <div className="flex space-x-2">
              <Button
                onClick={handleReportUser}
                className="flex-1"
                disabled={actionLoading || !reportReason.trim()}
              >
                Submit Report
              </Button>
              <Button
                onClick={() => {
                  setShowReportDialog(false);
                  setReportReason('');
                }}
                variant="outline"
                className="flex-1"
                disabled={actionLoading}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
