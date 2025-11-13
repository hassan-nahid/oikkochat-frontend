import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import api from '../../config/api';
import type { FriendsState, IUser } from '../../types';
import { getMe } from './authSlice';

const initialState: FriendsState = {
  friends: [],
  friendRequests: {
    sent: [],
    received: [],
  },
  searchResults: [],
  loading: false,
  error: null,
};

// Async thunks
export const searchUsers = createAsyncThunk(
  'friends/searchUsers',
  async (query: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/user/search?query=${query}`);
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to search users');
    }
  }
);

export const sendFriendRequest = createAsyncThunk(
  'friends/sendFriendRequest',
  async (receiverId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/friend-request/send', { receiverId });
      return { receiverId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to send friend request');
    }
  }
);

export const acceptFriendRequest = createAsyncThunk(
  'friends/acceptFriendRequest',
  async (senderId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/friend-request/accept', { senderId });
      return { senderId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to accept friend request');
    }
  }
);

export const rejectFriendRequest = createAsyncThunk(
  'friends/rejectFriendRequest',
  async (senderId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/friend-request/reject', { senderId });
      return { senderId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to reject friend request');
    }
  }
);

export const removeFriend = createAsyncThunk(
  'friends/removeFriend',
  async (friendId: string, { rejectWithValue }) => {
    try {
      const response = await api.delete('/user/friend/remove', { data: { friendId } });
      return { friendId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to remove friend');
    }
  }
);

export const blockUser = createAsyncThunk(
  'friends/blockUser',
  async (blockUserId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/block', { blockUserId });
      return { blockUserId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to block user');
    }
  }
);

export const unblockUser = createAsyncThunk(
  'friends/unblockUser',
  async (blockedUserId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/unblock', { blockedUserId });
      return { blockedUserId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to unblock user');
    }
  }
);

export const reportFriend = createAsyncThunk(
  'friends/reportFriend',
  async ({ userId, reason }: { userId: string; reason: string }, { rejectWithValue }) => {
    try {
      const response = await api.post('/user/report', { reportedUserId: userId, reason });
      return { userId, message: response.data.message };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to report user');
    }
  }
);

export const getOnlineFriends = createAsyncThunk(
  'friends/getOnlineFriends',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/user/online-friends');
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch online friends');
    }
  }
);

export const getUserById = createAsyncThunk(
  'friends/getUserById',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/user/${userId}`);
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch user');
    }
  }
);

const friendsSlice = createSlice({
  name: 'friends',
  initialState,
  reducers: {
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    addFriendRequest: (state, action: PayloadAction<IUser>) => {
      state.friendRequests.received.push(action.payload);
    },
    removeFriendRequest: (state, action: PayloadAction<string>) => {
      state.friendRequests.received = state.friendRequests.received.filter(
        (user) => user._id !== action.payload
      );
    },
    updateFriendsList: (state, action: PayloadAction<IUser[]>) => {
      state.friends = action.payload;
    },
    updateSentRequests: (state, action: PayloadAction<IUser[]>) => {
      state.friendRequests.sent = action.payload;
    },
    updateReceivedRequests: (state, action: PayloadAction<IUser[]>) => {
      state.friendRequests.received = action.payload;
    },
    updateFriendOnlineStatus: (state, action: PayloadAction<{ userId: string; isOnline: boolean }>) => {
      const friend = state.friends.find(f => f._id === action.payload.userId);
      if (friend) {
        friend.isOnline = action.payload.isOnline;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Search users
      .addCase(searchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Send friend request
      .addCase(sendFriendRequest.pending, (state) => {
        state.loading = true;
      })
      .addCase(sendFriendRequest.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(sendFriendRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Accept friend request
      .addCase(acceptFriendRequest.pending, (state) => {
        state.loading = true;
      })
      .addCase(acceptFriendRequest.fulfilled, (state, action) => {
        state.loading = false;
        // Remove from received requests
        state.friendRequests.received = state.friendRequests.received.filter(
          (user) => user._id !== action.payload.senderId
        );
      })
      .addCase(acceptFriendRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Reject friend request
      .addCase(rejectFriendRequest.pending, (state) => {
        state.loading = true;
      })
      .addCase(rejectFriendRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.friendRequests.received = state.friendRequests.received.filter(
          (user) => user._id !== action.payload.senderId
        );
      })
      .addCase(rejectFriendRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Remove friend
      .addCase(removeFriend.pending, (state) => {
        state.loading = true;
      })
      .addCase(removeFriend.fulfilled, (state, action) => {
        state.loading = false;
        state.friends = state.friends.filter((user) => user._id !== action.payload.friendId);
      })
      .addCase(removeFriend.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Block user
      .addCase(blockUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(blockUser.fulfilled, (state, action) => {
        state.loading = false;
        // Remove from friends if they were a friend
        state.friends = state.friends.filter((user) => user._id !== action.payload.blockUserId);
        // Remove from search results
        state.searchResults = state.searchResults.filter((user) => user._id !== action.payload.blockUserId);
      })
      .addCase(blockUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Unblock user
      .addCase(unblockUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(unblockUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(unblockUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Report user
      .addCase(reportFriend.pending, (state) => {
        state.loading = true;
      })
      .addCase(reportFriend.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(reportFriend.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Get online friends
      .addCase(getOnlineFriends.pending, (state) => {
        state.loading = true;
      })
      .addCase(getOnlineFriends.fulfilled, (state, action) => {
        state.loading = false;
        // Update friends list with online status
        state.friends = state.friends.map(friend => ({
          ...friend,
          isOnline: action.payload.some((onlineFriend: IUser) => onlineFriend._id === friend._id)
        }));
      })
      .addCase(getOnlineFriends.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Listen to auth/getMe to update friends list and requests
      .addCase(getMe.fulfilled, (state, action) => {
        const user = action.payload;
        
        // Update friends list
        if (user.friends && Array.isArray(user.friends)) {
          state.friends = user.friends.filter((f: string | IUser): f is IUser => typeof f === 'object' && f !== null);
        }
        
        // Update sent requests
        if (user.sentRequests && Array.isArray(user.sentRequests)) {
          state.friendRequests.sent = user.sentRequests.filter((f: string | IUser): f is IUser => typeof f === 'object' && f !== null);
        }
        
        // Update received requests
        if (user.pendingRequests && Array.isArray(user.pendingRequests)) {
          state.friendRequests.received = user.pendingRequests.filter((f: string | IUser): f is IUser => typeof f === 'object' && f !== null);
        }
      });
  },
});

export const { 
  clearSearchResults, 
  addFriendRequest, 
  removeFriendRequest, 
  updateFriendsList,
  updateSentRequests,
  updateReceivedRequests,
  updateFriendOnlineStatus
} = friendsSlice.actions;

export default friendsSlice.reducer;
