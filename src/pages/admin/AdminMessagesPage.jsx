import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Mail, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { formatFullDate } from '@/utils/formatters';
import { getSafeErrorMessage } from '@/utils/security';
import {
  AdminBadge,
  AdminLoadingState,
  AdminPageHeader,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { documents } = await portfolioService.listAdminCollection('contactMessages', [
        Query.orderDesc('$createdAt'),
        Query.limit(100),
      ]);
      setMessages(documents);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to load contact messages'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== 'all' && (m.status || 'unread') !== filter) return false;
      if (q) {
        const hay = `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [messages, filter, search]);

  const updateStatus = async (doc, status, adminNotes = doc.adminNotes || '') => {
    try {
      const updated = await portfolioService.updateAdminDocument('contactMessages', doc.$id, {
        status,
        adminNotes,
      });
      setMessages((prev) => prev.map((m) => (m.$id === doc.$id ? updated : m)));
      if (selected?.$id === doc.$id) setSelected(updated);
      toast.success(`Marked as ${status}`);
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    }
  };

  const selectMessage = (msg) => {
    setSelected(msg);
    setNotes(msg.adminNotes || '');
    if ((msg.status || 'unread') === 'unread') {
      updateStatus(msg, 'read', msg.adminNotes || '');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await portfolioService.deleteAdminDocument('contactMessages', deleteTarget.$id);
      setMessages((prev) => prev.filter((m) => m.$id !== deleteTarget.$id));
      if (selected?.$id === deleteTarget.$id) setSelected(null);
      setDeleteTarget(null);
      toast.success('Message deleted');
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Contact Messages"
        description="Private inbox strictly restricted to authenticated administrators via Appwrite permissions."
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['all', 'unread', 'read', 'replied', 'archived'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize ${
                filter === s ? 'bg-[#ff5c00] text-white' : 'border border-white/10 bg-[#14141b] text-zinc-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search messages..."
            className={`${adminInputClass} pl-9 py-2 text-xs`}
          />
        </div>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading private messages..." />
      ) : filtered.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Message List */}
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            {filtered.map((msg) => (
              <button
                key={msg.$id}
                type="button"
                onClick={() => selectMessage(msg)}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                  selected?.$id === msg.$id
                    ? 'border-[#ff5c00] bg-[#161314]'
                    : 'border-white/[0.08] bg-[#101015] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-white">{msg.subject}</p>
                  <AdminBadge variant={(msg.status || 'unread') === 'unread' ? 'orange' : msg.status === 'replied' ? 'green' : 'default'}>
                    {msg.status || 'unread'}
                  </AdminBadge>
                </div>
                <p className="mt-1 truncate text-xs text-zinc-400">{msg.name} · {msg.email}</p>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{msg.message}</p>
                <p className="mt-2 text-[10px] text-zinc-600">{formatFullDate(msg.submittedAt || msg.$createdAt)}</p>
              </button>
            ))}
          </div>

          {/* Detail Reader */}
          <div className="min-w-0 lg:col-span-7">
            {selected ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-bold text-white">{selected.subject}</h2>
                    <p className="mt-1 break-words text-xs text-zinc-400">
                      From <strong className="text-zinc-200">{selected.name}</strong> ({selected.email})
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Received {formatFullDate(selected.submittedAt || selected.$createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                      className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      <Mail className="h-3.5 w-3.5" /> Reply via Email
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selected)}
                      className="rounded-xl border border-red-500/25 bg-red-950/30 p-2 text-red-300 hover:bg-red-950/60"
                      aria-label="Delete message"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-[#14141b] p-4 text-sm leading-relaxed text-zinc-200">
                  {selected.message}
                </div>

                <div className="mt-5 space-y-3">
                  <label htmlFor="msg-notes" className="block text-xs font-medium text-zinc-400">
                    Internal Admin Notes
                  </label>
                  <textarea
                    id="msg-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Track follow-up notes here..."
                    className={adminInputClass}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateStatus(selected, 'replied', notes)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Save &amp; Mark Replied
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(selected, 'archived', notes)}
                      className="rounded-xl border border-white/10 bg-[#17171f] px-3.5 py-2 text-xs text-zinc-300"
                    >
                      Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(selected, 'unread', notes)}
                      className="rounded-xl border border-white/10 bg-[#17171f] px-3.5 py-2 text-xs text-zinc-300"
                    >
                      Mark Unread
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact Message?"
        message={`Permanently delete message "${deleteTarget?.subject}" from ${deleteTarget?.name}?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

