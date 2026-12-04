import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  FileText,
  Image as ImageIcon,
  Link2,
  LogOut,
  Pencil,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../config/api';
import type { IConversation, IMessage, IUser } from '../../types';
import UserAvatar from '../ui/UserAvatar';

interface ChatInfoDrawerProps {
  isOpen: boolean;
  darkMode: boolean;
  isActiveGroup: boolean;
  activeConvObj: IConversation | null;
  activeDirectFriend: IUser | null;
  currentUserId: string;
  friends: IUser[];
  messages: IMessage[];
  isE2eeActive: boolean;
  safetyNumber: string | null;
  onClose: () => void;
  onGroupUpdated: (conv: IConversation) => void;
  onLeaveGroup: () => void;
  onOpenLightbox: (media: { url: string; type: 'image' | 'video'; name?: string }) => void;
}

function getParticipantUser(p: string | IUser): IUser | null {
  return typeof p === 'object' && p !== null ? p : null;
}

export default function ChatInfoDrawer({
  isOpen,
  darkMode,
  isActiveGroup,
  activeConvObj,
  activeDirectFriend,
  currentUserId,
  friends,
  messages,
  isE2eeActive,
  safetyNumber,
  onClose,
  onGroupUpdated,
  onLeaveGroup,
  onOpenLightbox,
}: ChatInfoDrawerProps) {
  const [drawerTab, setDrawerTab] = useState<'info' | 'media' | 'files'>('info');
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [groupNameDraft, setGroupNameDraft] = useState('');
  const [groupDescDraft, setGroupDescDraft] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const isCurrentUserAdmin = Boolean(
    isActiveGroup && activeConvObj?.admins?.includes(currentUserId)
  );

  const mediaMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          !m.isDeletedForEveryone &&
          m.fileUrl &&
          (m.messageType === 'IMAGE' || m.messageType === 'VIDEO')
      ),
    [messages]
  );

  const fileMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          !m.isDeletedForEveryone &&
          m.fileUrl &&
          (m.messageType === 'FILE' || m.messageType === 'AUDIO')
      ),
    [messages]
  );

  const addableFriends = useMemo(() => {
    if (!activeConvObj) return [];
    const existingIds = new Set(
      activeConvObj.participants.map((p) => (typeof p === 'string' ? p : p._id))
    );
    return friends.filter((f) => !existingIds.has(f._id));
  }, [activeConvObj, friends]);

  if (!isOpen) return null;

  const handleSaveGroupEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvObj || !groupNameDraft.trim()) return;
    setBusyAction(true);
    try {
      const res = await api.patch(`/conversation/group/${activeConvObj._id}`, {
        name: groupNameDraft.trim(),
        description: groupDescDraft.trim(),
      });
      onGroupUpdated(res.data.data);
      setIsEditingGroup(false);
      toast.success('Group info updated');
    } catch {
      toast.error('Failed to update group');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddMember = async (memberId: string, memberName: string) => {
    if (!activeConvObj) return;
    setBusyAction(true);
    try {
      const res = await api.post(`/conversation/group/${activeConvObj._id}/members`, {
        memberIds: [memberId],
      });
      onGroupUpdated(res.data.data);
      toast.success(`Added ${memberName} to group`);
    } catch {
      toast.error('Failed to add member');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!activeConvObj) return;
    if (!window.confirm(`Remove ${memberName} from this group?`)) return;
    setBusyAction(true);
    try {
      const res = await api.delete(`/conversation/group/${activeConvObj._id}/members/${memberId}`);
      onGroupUpdated(res.data.data);
      toast.info(`Removed ${memberName}`);
    } catch {
      toast.error('Failed to remove member');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSetDisappearing = async (seconds: number) => {
    if (!activeConvObj) return;
    setBusyAction(true);
    try {
      const res = await api.patch(`/conversation/${activeConvObj._id}/disappearing`, {
        disappearingSeconds: seconds,
      });
      onGroupUpdated(res.data.data);
      toast.success(
        seconds === 0
          ? 'Disappearing messages turned off'
          : seconds === 86400
            ? 'New messages will disappear after 24 hours'
            : 'New messages will disappear after 7 days'
      );
    } catch {
      toast.error('Failed to update disappearing timer');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCopyGroupInvite = async () => {
    if (!activeConvObj) return;
    setBusyAction(true);
    try {
      const res = await api.post(`/conversation/group/${activeConvObj._id}/invite-code`);
      const code = res.data?.data?.inviteCode;
      if (code) {
        const url = `${window.location.origin}/join/${code}`;
        await navigator.clipboard.writeText(url);
        toast.success('Group invite link copied!');
      }
    } catch {
      toast.error('Failed to generate invite link');
    } finally {
      setBusyAction(false);
    }
  };

  const bgSurface = darkMode ? 'bg-[#131720] text-zinc-100' : 'bg-white text-zinc-900';
  const borderCol = darkMode ? 'border-zinc-800/90' : 'border-zinc-200';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const hoverItem = darkMode ? 'hover:bg-zinc-800/60' : 'hover:bg-zinc-100';
  const inputBg = darkMode
    ? 'bg-[#0B0E14] border-zinc-700 text-zinc-100'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900';

  return (
    <>
      {/* Mobile / Tablet backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/55 backdrop-blur-xs xl:hidden"
      />

      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-80 max-w-[90vw] flex-col border-l shadow-2xl xl:static xl:z-auto xl:shadow-none ${bgSurface} ${borderCol}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-4 py-3.5 ${borderCol}`}>
          <h3 className="text-sm font-semibold">
            {isActiveGroup ? 'Group Info' : 'Contact Info'}
          </h3>
          <button type="button" onClick={onClose} className={`rounded-lg p-1 ${hoverItem}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div className={`grid grid-cols-3 border-b px-3 pt-2 ${borderCol}`}>
          {(
            [
              { id: 'info', label: 'Info' },
              { id: 'media', label: `Media (${mediaMessages.length})` },
              { id: 'files', label: `Files (${fileMessages.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDrawerTab(t.id)}
              className={`border-b-2 pb-2 text-xs font-medium transition ${
                drawerTab === t.id
                  ? 'border-emerald-500 text-emerald-500'
                  : `border-transparent ${mutedText}`
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {drawerTab === 'info' && (
            <>
              <div className="flex flex-col items-center text-center">
                {isActiveGroup ? (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                    <Users className="h-7 w-7" />
                  </div>
                ) : (
                  <UserAvatar
                    src={activeDirectFriend?.picture}
                    name={activeDirectFriend?.name}
                    className="h-16 w-16 rounded-2xl"
                    textClassName="text-lg"
                  />
                )}

                {!isEditingGroup ? (
                  <>
                    <div className="mt-3 flex items-center gap-1.5">
                      <h4 className="text-base font-semibold">
                        {isActiveGroup ? activeConvObj?.name : activeDirectFriend?.name}
                      </h4>
                      {isCurrentUserAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setGroupNameDraft(activeConvObj?.name || '');
                            setGroupDescDraft(activeConvObj?.description || '');
                            setIsEditingGroup(true);
                          }}
                          className={`rounded-md p-1 ${mutedText} ${hoverItem}`}
                          title="Edit group info"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className={`mt-0.5 text-xs ${mutedText}`}>
                      {isActiveGroup
                        ? activeConvObj?.description ||
                          `${activeConvObj?.participants.length || 0} members`
                        : `@${activeDirectFriend?.username || ''}`}
                    </p>
                  </>
                ) : (
                  <form onSubmit={handleSaveGroupEdit} className="mt-3 w-full space-y-2 text-left">
                    <input
                      type="text"
                      value={groupNameDraft}
                      onChange={(e) => setGroupNameDraft(e.target.value)}
                      placeholder="Group name"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                    <input
                      type="text"
                      value={groupDescDraft}
                      onChange={(e) => setGroupDescDraft(e.target.value)}
                      placeholder="Description (optional)"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsEditingGroup(false)}
                        className={`rounded-lg border px-2.5 py-1 text-xs ${borderCol}`}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3 w-3" /> Save
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Encryption Card */}
              <div className={`mt-5 rounded-xl border p-3.5 ${borderCol}`}>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
                  <ShieldCheck className="h-4 w-4" />
                  <span>End-to-End Encryption</span>
                </div>
                <p className={`mt-1.5 text-[11px] leading-relaxed ${mutedText}`}>
                  {isE2eeActive
                    ? 'Messages in this chat are secured with AES-256-GCM. Only participants hold the keys.'
                    : 'Encryption activates automatically once both participants sign in on an updated client.'}
                </p>
                {safetyNumber && (
                  <div className="mt-3 rounded-lg bg-black/20 p-2.5 font-mono text-[11px] tracking-wider text-zinc-300 break-words">
                    {safetyNumber}
                  </div>
                )}
              </div>

              {/* Disappearing Messages Timer */}
              {activeConvObj && (
                <div className={`mt-4 rounded-xl border p-3.5 ${borderCol}`}>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Clock className="h-4 w-4 text-emerald-500" />
                    <span>Disappearing Messages</span>
                  </div>
                  <p className={`mt-1 text-[11px] ${mutedText}`}>
                    Auto-delete new messages after a set time
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {[
                      { label: 'Off', sec: 0 },
                      { label: '24h', sec: 86400 },
                      { label: '7d', sec: 604800 },
                    ].map((opt) => {
                      const active = (activeConvObj.disappearingSeconds || 0) === opt.sec;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={busyAction}
                          onClick={() => handleSetDisappearing(opt.sec)}
                          className={`rounded-lg py-1.5 text-xs font-medium transition ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : `border ${borderCol} ${mutedText} ${hoverItem}`
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Shareable Group Invite Link */}
              {isActiveGroup && activeConvObj && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleCopyGroupInvite}
                  className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy Group Invite Link</span>
                </button>
              )}

              {/* Group Members & Admin Controls */}
              {isActiveGroup && activeConvObj && (
                <div className="mt-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h5 className={`text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
                      Members ({activeConvObj.participants.length})
                    </h5>
                    {isCurrentUserAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowAddMember((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/25"
                      >
                        <UserPlus className="h-3 w-3" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>

                  {/* Add Member Picker */}
                  {showAddMember && isCurrentUserAdmin && (
                    <div className={`space-y-1 rounded-xl border p-2 ${borderCol}`}>
                      {addableFriends.length === 0 ? (
                        <p className={`py-2 text-center text-[11px] ${mutedText}`}>
                          All friends are already in this group
                        </p>
                      ) : (
                        addableFriends.map((f) => (
                          <button
                            key={f._id}
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleAddMember(f._id, f.name)}
                            className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition ${hoverItem}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <UserAvatar src={f.picture} name={f.name} className="h-6 w-6" textClassName="text-[9px]" />
                              <span className="truncate text-xs">{f.name}</span>
                            </div>
                            <UserPlus className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {/* Members List */}
                  <div className="space-y-1">
                    {activeConvObj.participants.map((p) => {
                      const member = getParticipantUser(p);
                      if (!member) return null;
                      const isAdmin = activeConvObj.admins?.includes(member._id);
                      const isSelf = member._id === currentUserId;
                      return (
                        <div
                          key={member._id}
                          className="flex items-center justify-between rounded-lg px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <UserAvatar
                              src={member.picture}
                              name={member.name}
                              className="h-7 w-7"
                              textClassName="text-[10px]"
                            />
                            <span className="truncate text-xs font-medium">
                              {member.name} {isSelf && '(You)'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {isAdmin && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-500">
                                Admin
                              </span>
                            )}
                            {isCurrentUserAdmin && !isSelf && (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleRemoveMember(member._id, member.name)}
                                className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                                title="Remove member"
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={onLeaveGroup}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave Group
                  </button>
                </div>
              )}
            </>
          )}

          {drawerTab === 'media' && (
            <div>
              {mediaMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ImageIcon className={`h-8 w-8 ${mutedText} opacity-50`} />
                  <p className={`mt-2 text-xs ${mutedText}`}>No shared photos or videos yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {mediaMessages.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() =>
                        onOpenLightbox({
                          url: m.fileUrl!,
                          type: m.messageType === 'VIDEO' ? 'video' : 'image',
                          name: m.fileName,
                        })
                      }
                      className="aspect-square overflow-hidden rounded-lg border border-white/10 bg-black/30"
                    >
                      {m.messageType === 'VIDEO' ? (
                        <video src={m.fileUrl} className="h-full w-full object-cover" />
                      ) : (
                        <img
                          src={m.fileUrl}
                          alt={m.fileName || 'Shared media'}
                          className="h-full w-full object-cover transition hover:scale-105"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {drawerTab === 'files' && (
            <div className="space-y-2">
              {fileMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <FileText className={`h-8 w-8 ${mutedText} opacity-50`} />
                  <p className={`mt-2 text-xs ${mutedText}`}>No shared documents or voice notes yet</p>
                </div>
              ) : (
                fileMessages.map((m) => (
                  <a
                    key={m._id}
                    href={m.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${borderCol} ${hoverItem}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {m.fileName || (m.messageType === 'AUDIO' ? 'Voice Note' : 'File')}
                        </p>
                        <p className={`text-[10px] ${mutedText}`}>
                          {new Date(m.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Download className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                  </a>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
