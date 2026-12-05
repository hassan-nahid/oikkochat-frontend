import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Loader2, MessageSquare, ShieldCheck, UserCheck, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import api from '../config/api';
import { useAppSelector } from '../hooks/useRedux';
import UserAvatar from '../components/ui/UserAvatar';

interface InviteProfile {
  _id: string;
  name: string;
  username: string;
  picture?: string;
  relationshipStatus?: string;
}

export default function JoinInvite({ mode }: { mode: 'group' | 'profile' }) {
  const { inviteCode, username } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && mode === 'profile' && username));
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<InviteProfile | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isAuthenticated || mode !== 'profile' || !username) {
      return;
    }

    let cancelled = false;
    api
      .get(`/user/by-username/${encodeURIComponent(username)}`)
      .then((res) => {
        if (!cancelled) setProfile(res.data.data);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg('User not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, mode, username]);

  const handleJoinGroup = async () => {
    if (!inviteCode) return;
    setBusy(true);
    try {
      await api.post(`/conversation/group/join/${encodeURIComponent(inviteCode)}`);
      toast.success('Joined group successfully');
      navigate('/chat');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || 'Invalid or expired invite link');
    } finally {
      setBusy(false);
    }
  };

  const handleAddFriend = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      await api.post('/user/friend-request/send', { receiverId: profile._id });
      toast.success(`Friend request sent to ${profile.name}`);
      setProfile((prev) => (prev ? { ...prev, relationshipStatus: 'request_sent' } : prev));
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || 'Failed to send friend request');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-4 py-12 text-[#eef3f6]">
      <div className="oikko-glass w-full max-w-[400px] rounded-[30px] p-8 text-center">
        {!isAuthenticated ? (
          <>
            <div
              className="mx-auto grid h-13 w-13 place-items-center rounded-2xl text-[var(--ac)]"
              style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
            >
              {mode === 'group' ? <Users className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
            </div>
            <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em]">
              {mode === 'group' ? 'Group Invite on Oikko.me' : `Connect with @${username}`}
            </h1>
            <p className="mt-1.5 text-sm text-[#8895a1]">
              Sign in or create a free account to accept this invite.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                to="/login"
                className="oikko-btn-primary rounded-2xl py-3 text-sm"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="oikko-btn-ghost rounded-2xl py-3 text-sm"
              >
                Create Account
              </Link>
            </div>
          </>
        ) : loading ? (
          <div className="flex flex-col items-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--ac)]" />
            <p className="mt-3 text-xs text-[#8895a1]">Loading invite…</p>
          </div>
        ) : errorMsg ? (
          <>
            <p className="text-sm font-bold text-[#ff6b7d]">{errorMsg}</p>
            <Link
              to="/chat"
              className="oikko-btn-primary mt-5 inline-block rounded-2xl px-6 py-2.5 text-xs"
            >
              Back to Chat
            </Link>
          </>
        ) : mode === 'group' ? (
          <>
            <div
              className="mx-auto grid h-14 w-14 place-items-center rounded-2xl text-[var(--ac)]"
              style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
            >
              <Users className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em]">
              You&apos;re invited to a Group
            </h1>
            <p className="mt-1.5 text-sm text-[#8895a1]">
              Join this encrypted Oikko.me group conversation.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleJoinGroup}
              className="oikko-btn-primary mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
              <span>{busy ? 'Joining…' : 'Join Group'}</span>
            </button>
          </>
        ) : profile ? (
          <>
            <div className="flex justify-center">
              <UserAvatar
                src={profile.picture}
                name={profile.name}
                className="h-18 w-18"
                textClassName="text-xl"
              />
            </div>
            <h1 className="mt-3.5 text-xl font-extrabold tracking-[-0.02em]">{profile.name}</h1>
            <p className="text-sm text-[#8895a1]">@{profile.username}</p>

            <div className="mt-6">
              {profile.relationshipStatus === 'friend' || profile.relationshipStatus === 'self' ? (
                <Link
                  to="/chat"
                  className="oikko-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Open Chat</span>
                </Link>
              ) : profile.relationshipStatus === 'request_sent' ? (
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#ffb86b]/30 bg-[#ffb86b]/10 px-4 py-2.5 text-xs font-bold text-[#ffb86b]">
                  <UserCheck className="h-4 w-4" />
                  <span>Friend request pending</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAddFriend}
                  className="oikko-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  <span>Send Friend Request</span>
                </button>
              )}
            </div>
          </>
        ) : null}

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#8895a1]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--ac)]" />
          <span>End-to-End Encrypted on Oikko.me</span>
        </div>
      </div>
    </div>
  );
}
