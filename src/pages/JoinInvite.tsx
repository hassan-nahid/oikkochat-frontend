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
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#0B0E14] px-4 py-12 text-zinc-100">
      <div className="w-full max-w-sm rounded-2xl border border-white/[0.09] bg-[#131720] p-7 text-center shadow-2xl">
        {!isAuthenticated ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              {mode === 'group' ? <Users className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
            </div>
            <h1 className="mt-4 text-lg font-bold">
              {mode === 'group' ? 'Group Invite on Oikko.me' : `Connect with @${username}`}
            </h1>
            <p className="mt-1.5 text-xs text-zinc-400">
              Sign in or create a free account to accept this invite.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                to="/login"
                className="rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl border border-white/[0.1] py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/[0.05]"
              >
                Create Account
              </Link>
            </div>
          </>
        ) : loading ? (
          <div className="flex flex-col items-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            <p className="mt-3 text-xs text-zinc-400">Loading invite...</p>
          </div>
        ) : errorMsg ? (
          <>
            <p className="text-sm font-semibold text-red-400">{errorMsg}</p>
            <Link
              to="/chat"
              className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white"
            >
              Back to Chat
            </Link>
          </>
        ) : mode === 'group' ? (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Users className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-lg font-bold">You&apos;re invited to a Group</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Join this encrypted Oikko.me group conversation.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleJoinGroup}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
              <span>{busy ? 'Joining...' : 'Join Group'}</span>
            </button>
          </>
        ) : profile ? (
          <>
            <div className="flex justify-center">
              <UserAvatar
                src={profile.picture}
                name={profile.name}
                className="h-16 w-16"
                textClassName="text-lg"
              />
            </div>
            <h1 className="mt-3 text-lg font-bold">{profile.name}</h1>
            <p className="text-xs text-zinc-400">@{profile.username}</p>

            <div className="mt-6">
              {profile.relationshipStatus === 'friend' || profile.relationshipStatus === 'self' ? (
                <Link
                  to="/chat"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Open Chat</span>
                </Link>
              ) : profile.relationshipStatus === 'request_sent' ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-400">
                  <UserCheck className="h-4 w-4" />
                  <span>Friend request pending</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAddFriend}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  <span>Send Friend Request</span>
                </button>
              )}
            </div>
          </>
        ) : null}

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>End-to-End Encrypted on Oikko.me</span>
        </div>
      </div>
    </div>
  );
}
