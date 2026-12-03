import { useState } from 'react';
import { Check, Lock, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../config/api';
import UserAvatar from '../ui/UserAvatar';
import type { IConversation, IEncryptedGroupKeyEntry, IUser } from '../../types';
import {
  generateGroupKey,
  getLocalPublicKeyBase64,
  isWebCryptoSupported,
  wrapGroupKeyForMember,
} from '../../lib/crypto/e2ee';

interface CreateGroupModalProps {
  isOpen: boolean;
  currentUserId: string;
  friends: IUser[];
  onClose: () => void;
  onGroupCreated: (conversation: IConversation) => void;
}

export default function CreateGroupModal({
  isOpen,
  currentUserId,
  friends,
  onClose,
  onGroupCreated,
}: CreateGroupModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Enter a group name');
      return;
    }
    if (selectedIds.length === 0) {
      toast.error('Select at least 1 friend');
      return;
    }

    setLoading(true);
    try {
      let encryptedGroupKeys: Record<string, IEncryptedGroupKeyEntry> | undefined;

      if (isWebCryptoSupported()) {
        try {
          const myPubKey = await getLocalPublicKeyBase64(currentUserId);
          if (myPubKey) {
            const { rawBase64 } = await generateGroupKey();
            const keysMap: Record<string, IEncryptedGroupKeyEntry> = {};
            keysMap[currentUserId] = await wrapGroupKeyForMember(currentUserId, myPubKey, rawBase64, 1);

            for (const memberId of selectedIds) {
              const friend = friends.find((f) => f._id === memberId);
              let peerKey = friend?.e2eePublicKey;
              if (!peerKey) {
                try {
                  const res = await api.get(`/user/e2ee/public-key/${memberId}`);
                  peerKey = res.data?.data?.e2eePublicKey;
                } catch {
                  // Member hasn't initialized E2EE yet
                }
              }
              if (peerKey) {
                keysMap[memberId] = await wrapGroupKeyForMember(currentUserId, peerKey, rawBase64, 1);
              }
            }
            encryptedGroupKeys = keysMap;
          }
        } catch {
          // Proceed even if E2EE key wrapping fails for a member
        }
      }

      const response = await api.post('/conversation/group', {
        name: name.trim(),
        description: description.trim() || undefined,
        participantIds: selectedIds,
        encryptedGroupKeys,
      });

      const created = response.data.data as IConversation;
      toast.success(`Group "${created.name}" created`);
      setName('');
      setDescription('');
      setSelectedIds([]);
      onGroupCreated(created);
      onClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-[#131720] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">New Group Chat</h3>
              <p className="flex items-center gap-1 text-[11px] text-emerald-400">
                <Lock className="h-3 w-3" /> End-to-End Encrypted
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Group Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product Launch Team"
              maxLength={100}
              className="w-full rounded-xl border border-zinc-700 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Description (optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this group about?"
              maxLength={200}
              className="w-full rounded-xl border border-zinc-700 bg-[#0B0E14] px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">
                Select Members ({selectedIds.length})
              </label>
            </div>
            <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-zinc-800 bg-[#0B0E14] p-2">
              {friends.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Add friends first to create a group
                </p>
              ) : (
                friends.map((friend) => {
                  const selected = selectedIds.includes(friend._id);
                  return (
                    <button
                      key={friend._id}
                      type="button"
                      onClick={() => toggleMember(friend._id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                        selected ? 'bg-emerald-500/15 text-emerald-300' : 'hover:bg-zinc-800/70 text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          src={friend.picture}
                          name={friend.name}
                          className="h-8 w-8"
                          textClassName="text-[11px]"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">{friend.name}</p>
                          <p className="truncate text-[11px] text-zinc-500">@{friend.username}</p>
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-zinc-700'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim() || selectedIds.length === 0}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
