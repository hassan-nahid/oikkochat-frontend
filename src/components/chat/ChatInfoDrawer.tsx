import { useMemo, useState, type CSSProperties } from 'react';
import {
  Check,
  Clock,
  Download,
  FileText,
  Image as ImageIcon,
  Link2,
  LogOut,
  Pencil,
  Phone,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import api from '../../config/api';
import type { IConversation, IMessage, IUser } from '../../types';
import UserAvatar from '../ui/UserAvatar';
import SafetyCodeGrid from './SafetyCodeGrid';
import ChatThemePicker from './ChatThemePicker';
import { useAccentTheme } from '../../context/AccentThemeContext';

interface ChatInfoDrawerProps {
  isOpen: boolean;
  chatId?: string | null;
  darkMode?: boolean;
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
  onStartAudioCall?: () => void;
  onStartVideoCall?: () => void;
}

function getParticipantUser(p: string | IUser): IUser | null {
  return typeof p === 'object' && p !== null ? p : null;
}

export default function ChatInfoDrawer({
  isOpen,
  chatId,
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
  onStartAudioCall,
  onStartVideoCall,
}: ChatInfoDrawerProps) {
  const [drawerTab, setDrawerTab] = useState<'info' | 'media' | 'files'>('info');
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [groupNameDraft, setGroupNameDraft] = useState('');
  const [groupDescDraft, setGroupDescDraft] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const { getChatTheme } = useAccentTheme();
  const scopedTheme = getChatTheme(chatId);
  const scopedStyle = {
    '--ac': scopedTheme.primary,
    '--ac2': scopedTheme.secondary,
  } as CSSProperties;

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

  const displayName = isActiveGroup
    ? activeConvObj?.name || 'Group'
    : activeDirectFriend?.name || 'Contact';
  const peerFirstName = displayName.split(' ')[0] || displayName;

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
        const publicOrigin = Capacitor.isNativePlatform()
          ? 'https://oikkochat.vercel.app'
          : window.location.origin;
        const url = `${publicOrigin}/join/${code}`;
        await navigator.clipboard.writeText(url);
        toast.success('Group invite link copied!');
      }
    } catch {
      toast.error('Failed to generate invite link');
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <>
      {/* Backdrop for tablet/mobile */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-[#020507]/65 backdrop-blur-sm xl:hidden"
      />

      <aside
        style={scopedStyle}
        className="oikko-glass-strong xl:oikko-glass fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden pt-[max(10px,env(safe-area-inset-top,0px))] pb-[env(safe-area-inset-bottom,0px)] text-[#eef3f6] sm:inset-y-3.5 sm:left-auto sm:right-3.5 sm:h-auto sm:w-[320px] sm:rounded-[30px] sm:pt-0 sm:pb-0 xl:static xl:z-auto xl:h-auto xl:w-[312px] xl:shrink-0 xl:rounded-[30px]"
      >
        {/* Close & Tabs Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3.5">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'info', label: 'Details' },
                { id: 'media', label: `Media (${mediaMessages.length})` },
                { id: 'files', label: `Files (${fileMessages.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDrawerTab(t.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
                  drawerTab === t.id
                    ? 'bg-white text-[#06130e]'
                    : 'text-[#8895a1] hover:bg-white/[0.06] hover:text-[#eef3f6]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-[12px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6">
          {drawerTab === 'info' && (
            <>
              {/* Profile Header */}
              <div className="flex flex-col items-center text-center">
                {isActiveGroup ? (
                  <div
                    className="grid h-[88px] w-[88px] place-items-center rounded-full text-[var(--ac)]"
                    style={{ background: 'color-mix(in srgb, var(--ac) 14%, transparent)' }}
                  >
                    <Users className="h-9 w-9" />
                  </div>
                ) : (
                  <UserAvatar
                    src={activeDirectFriend?.picture}
                    name={activeDirectFriend?.name}
                    className="h-[88px] w-[88px]"
                    textClassName="text-[28px]"
                  />
                )}

                {!isEditingGroup ? (
                  <>
                    <div className="mt-3 flex items-center gap-1.5">
                      <h3 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#eef3f6]">
                        {displayName}
                      </h3>
                      {isCurrentUserAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setGroupNameDraft(activeConvObj?.name || '');
                            setGroupDescDraft(activeConvObj?.description || '');
                            setIsEditingGroup(true);
                          }}
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
                          title="Edit group info"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#8895a1]">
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
                      className="w-full rounded-xl border border-white/[0.1] bg-white/[0.05] px-3 py-2 text-xs text-[#eef3f6] outline-none focus:border-[var(--ac)]"
                    />
                    <input
                      type="text"
                      value={groupDescDraft}
                      onChange={(e) => setGroupDescDraft(e.target.value)}
                      placeholder="Description (optional)"
                      className="w-full rounded-xl border border-white/[0.1] bg-white/[0.05] px-3 py-2 text-xs text-[#eef3f6] outline-none focus:border-[var(--ac)]"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsEditingGroup(false)}
                        className="oikko-btn-ghost cursor-pointer rounded-xl px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="oikko-btn-primary inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
                      >
                        <Check className="h-3 w-3" /> Save
                      </button>
                    </div>
                  </form>
                )}

                {/* Quick Call Actions */}
                {!isActiveGroup && (onStartAudioCall || onStartVideoCall) && (
                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    {onStartAudioCall && (
                      <button
                        type="button"
                        onClick={onStartAudioCall}
                        aria-label="Voice call"
                        title="Voice call"
                        className="grid h-12 w-12 cursor-pointer place-items-center rounded-2xl bg-white/[0.06] text-[#eef3f6] transition hover:bg-white/[0.12] hover:text-[var(--ac)]"
                      >
                        <Phone className="h-5 w-5" />
                      </button>
                    )}
                    {onStartVideoCall && (
                      <button
                        type="button"
                        onClick={onStartVideoCall}
                        aria-label="Video call"
                        title="Video call"
                        className="grid h-12 w-12 cursor-pointer place-items-center rounded-2xl bg-white/[0.06] text-[#eef3f6] transition hover:bg-white/[0.12] hover:text-[var(--ac)]"
                      >
                        <Video className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Safety Code Visual Grid */}
              <div className="mt-6 border-t border-white/[0.08] pt-5">
                <h4 className="mb-3 text-[13px] font-bold text-[#8895a1]">Safety code</h4>
                {isE2eeActive ? (
                  <SafetyCodeGrid
                    seed={safetyNumber || activeDirectFriend?.e2eePublicKey || displayName}
                    peerFirstName={peerFirstName}
                    safetyNumber={safetyNumber}
                  />
                ) : (
                  <p className="text-xs leading-relaxed text-[#8895a1]">
                    Encryption activates automatically once both participants sign in on an
                    updated client.
                  </p>
                )}
              </div>

              {/* Per-Chat Theme & Background Wallpaper Picker */}
              <div className="mt-6 border-t border-white/[0.08] pt-5">
                <h4 className="mb-3 text-[13px] font-bold text-[#8895a1]">
                  Chat theme &amp; background
                </h4>
                <ChatThemePicker chatId={chatId} showWallpapers />
              </div>

              {/* Disappearing Messages Timer */}
              {activeConvObj && (
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[#8895a1]">
                    <Clock className="h-4 w-4 text-[var(--ac)]" />
                    <span>Disappearing messages</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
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
                          className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition ${
                            active
                              ? 'bg-[var(--ac)] text-[#03140d]'
                              : 'border border-white/[0.08] bg-white/[0.03] text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group Invite & Admin Controls */}
              {isActiveGroup && activeConvObj && (
                <div className="mt-6 space-y-4 border-t border-white/[0.08] pt-5">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleCopyGroupInvite}
                    className="oikko-btn-ghost flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-2.5 text-xs text-[var(--ac)]"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy Group Invite Link</span>
                  </button>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="text-[13px] font-bold text-[#8895a1]">
                        Members ({activeConvObj.participants.length})
                      </h5>
                      {isCurrentUserAdmin && (
                        <button
                          type="button"
                          onClick={() => setShowAddMember((v) => !v)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/[0.07] px-2.5 py-1 text-[11px] font-bold text-[var(--ac)] hover:bg-white/[0.12]"
                        >
                          <UserPlus className="h-3 w-3" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>

                    {showAddMember && isCurrentUserAdmin && (
                      <div className="space-y-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2">
                        {addableFriends.length === 0 ? (
                          <p className="py-2 text-center text-[11px] text-[#8895a1]">
                            All friends are already in this group
                          </p>
                        ) : (
                          addableFriends.map((f) => (
                            <button
                              key={f._id}
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleAddMember(f._id, f.name)}
                              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-left hover:bg-white/[0.07]"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <UserAvatar
                                  src={f.picture}
                                  name={f.name}
                                  className="h-6 w-6"
                                  textClassName="text-[9px]"
                                />
                                <span className="truncate text-xs font-semibold">{f.name}</span>
                              </div>
                              <UserPlus className="h-3.5 w-3.5 shrink-0 text-[var(--ac)]" />
                            </button>
                          ))
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      {activeConvObj.participants.map((p) => {
                        const member = getParticipantUser(p);
                        if (!member) return null;
                        const isAdmin = activeConvObj.admins?.includes(member._id);
                        const isSelf = member._id === currentUserId;
                        return (
                          <div
                            key={member._id}
                            className="flex items-center justify-between rounded-xl px-2 py-1.5 hover:bg-white/[0.04]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <UserAvatar
                                src={member.picture}
                                name={member.name}
                                className="h-7 w-7"
                                textClassName="text-[10px]"
                              />
                              <span className="truncate text-xs font-semibold text-[#eef3f6]">
                                {member.name} {isSelf && '(You)'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {isAdmin && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-bold text-[var(--ac)]"
                                  style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
                                >
                                  Admin
                                </span>
                              )}
                              {isCurrentUserAdmin && !isSelf && (
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => handleRemoveMember(member._id, member.name)}
                                  className="cursor-pointer rounded-lg p-1 text-[#8895a1] hover:bg-[#ff6b7d]/15 hover:text-[#ff6b7d]"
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
                      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#ff6b7d]/30 bg-[#ff6b7d]/10 py-2.5 text-xs font-bold text-[#ff6b7d] transition hover:bg-[#ff6b7d]/20"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave Group
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Shared Media Preview */}
              {mediaMessages.length > 0 && (
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-[13px] font-bold text-[#8895a1]">Shared media</h4>
                    <button
                      type="button"
                      onClick={() => setDrawerTab('media')}
                      className="cursor-pointer text-xs font-bold text-[var(--ac)] hover:underline"
                    >
                      See all
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {mediaMessages.slice(0, 6).map((m) => (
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
                        className="aspect-square cursor-pointer overflow-hidden rounded-[14px] border border-white/[0.08] bg-black/30"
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
                </div>
              )}
            </>
          )}

          {drawerTab === 'media' && (
            <div>
              {mediaMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <ImageIcon className="h-8 w-8 text-[#8895a1] opacity-50" />
                  <p className="mt-2 text-xs text-[#8895a1]">No shared photos or videos yet</p>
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
                      className="aspect-square cursor-pointer overflow-hidden rounded-[14px] border border-white/[0.08] bg-black/30"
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
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <FileText className="h-8 w-8 text-[#8895a1] opacity-50" />
                  <p className="mt-2 text-xs text-[#8895a1]">
                    No shared documents or voice notes yet
                  </p>
                </div>
              ) : (
                fileMessages.map((m) => (
                  <a
                    key={m._id}
                    href={m.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 transition hover:bg-white/[0.07]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-[var(--ac)]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#eef3f6]">
                          {m.fileName || (m.messageType === 'AUDIO' ? 'Voice Note' : 'File')}
                        </p>
                        <p className="text-[11px] text-[#8895a1]">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Download className="h-3.5 w-3.5 shrink-0 text-[#8895a1]" />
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
