import { useState } from 'react';
import { Check, Users } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../config/api';
import UserAvatar from '../ui/UserAvatar';
import GlassModal from '../ui/GlassModal';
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
    <GlassModal
      open={isOpen}
      onClose={onClose}
      title="New Group Chat"
      subtitle="End-to-end encrypted for every member"
      icon={<Users className="h-5 w-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#8895a1]">Group Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Product Launch Team"
            maxLength={100}
            className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#8895a1]">Description (optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this group about?"
            maxLength={200}
            className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-[#8895a1]">
            Select Members ({selectedIds.length})
          </label>
          <div className="max-h-52 space-y-1 overflow-y-auto rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2">
            {friends.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8895a1]">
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
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                      selected
                        ? 'oikko-row-active text-[#eef3f6]'
                        : 'text-[#eef3f6]/85 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar
                        src={friend.picture}
                        name={friend.name}
                        className="h-9 w-9"
                        textClassName="text-xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{friend.name}</p>
                        <p className="truncate text-[11px] text-[#8895a1]">@{friend.username}</p>
                      </div>
                    </div>
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-md border ${
                        selected
                          ? 'border-[var(--ac)] bg-[var(--ac)] text-[#03140d]'
                          : 'border-white/20'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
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
            className="oikko-btn-ghost cursor-pointer rounded-2xl px-4 py-2.5 text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !name.trim() || selectedIds.length === 0}
            className="oikko-btn-primary cursor-pointer rounded-2xl px-5 py-2.5 text-xs disabled:opacity-40"
          >
            {loading ? 'Creating…' : 'Create Group'}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
