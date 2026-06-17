'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Play, Pause, CheckCircle2, XCircle, Clock,
  MessageCircle, Send, Eye, AlertTriangle, Loader2, RefreshCw
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

interface CampaignMessage {
  id: string;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  error?: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  contact: { id: string; name: string; phone: string };
}

interface Campaign {
  id: string;
  name: string;
  templateName: string;
  templateLanguage: string;
  templateParams: unknown;
  status: 'DRAFT' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'FAILED';
  totalContacts: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  leadList: { id: string; name: string };
  messages: CampaignMessage[];
}

const MSG_STATUS_ICON: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-4 h-4 text-gray-400" />,
  SENT: <Send className="w-4 h-4 text-blue-500" />,
  DELIVERED: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  READ: <Eye className="w-4 h-4 text-purple-500" />,
  FAILED: <XCircle className="w-4 h-4 text-red-500" />,
};

const MSG_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  SENT: 'Sent',
  DELIVERED: 'Delivered',
  READ: 'Read',
  FAILED: 'Failed',
};

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const fetchCampaign = useCallback(async () => {
    const res = await fetch(`/api/campaigns/${id}`);
    if (!res.ok) { router.push('/campaigns'); return; }
    const data = await res.json();
    setCampaign(data);
    setLoading(false);
  }, [id, router]);

  useEffect(() => { fetchCampaign(); }, [fetchCampaign]);

  // Auto-poll while running
  useEffect(() => {
    if (campaign?.status !== 'RUNNING') return;
    const t = setInterval(fetchCampaign, 2500);
    return () => clearInterval(t);
  }, [campaign?.status, fetchCampaign]);

  const handleRun = async () => {
    setActionLoading(true);
    const res = await fetch(`/api/campaigns/${id}/run`, { method: 'POST' });
    const data = await res.json();
    setActionLoading(false);
    if (!res.ok) { toast.error(data.error); return; }
    toast.success('Campaign started!');
    fetchCampaign();
  };

  const handlePause = async () => {
    setActionLoading(true);
    await fetch(`/api/campaigns/${id}/pause`, { method: 'POST' });
    setActionLoading(false);
    toast.success('Campaign paused');
    fetchCampaign();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!campaign) return null;

  const total = campaign.totalContacts || 1;
  const sentPct = Math.round((campaign.sentCount / total) * 100);
  const deliveredPct = Math.round((campaign.deliveredCount / total) * 100);
  const readPct = Math.round((campaign.readCount / total) * 100);
  const failedPct = Math.round((campaign.failedCount / total) * 100);

  const filteredMessages = campaign.messages.filter(
    (m) => filterStatus === 'ALL' || m.status === filterStatus
  );

  const STATUS_COLOR: Record<string, string> = {
    DRAFT: 'text-gray-600 bg-gray-100',
    RUNNING: 'text-blue-700 bg-blue-100',
    PAUSED: 'text-yellow-700 bg-yellow-100',
    COMPLETED: 'text-green-700 bg-green-100',
    FAILED: 'text-red-700 bg-red-100',
  };

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <Link href="/campaigns" className="p-2 rounded-lg hover:bg-gray-200 text-gray-500 transition-colors mt-0.5">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{campaign.name}</h1>
            <span className={cn('badge', STATUS_COLOR[campaign.status])}>
              {campaign.status === 'RUNNING' && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse mr-1.5" />
              )}
              {campaign.status}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Template: <code className="bg-gray-100 px-1 rounded">{campaign.templateName}</code>
            {' · '}Language: {campaign.templateLanguage}
            {' · '}List: {campaign.leadList.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchCampaign}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {campaign.status === 'RUNNING' && (
            <button onClick={handlePause} disabled={actionLoading} className="btn-secondary">
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Pause className="w-4 h-4" />}
              Pause
            </button>
          )}
          {(campaign.status === 'DRAFT' || campaign.status === 'PAUSED') && (
            <button onClick={handleRun} disabled={actionLoading} className="btn-primary">
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {campaign.status === 'PAUSED' ? 'Resume' : 'Run Campaign'}
            </button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', value: campaign.totalContacts, pct: 100, color: 'bg-gray-500', icon: MessageCircle },
          { label: 'Sent', value: campaign.sentCount, pct: sentPct, color: 'bg-blue-500', icon: Send },
          { label: 'Delivered', value: campaign.deliveredCount, pct: deliveredPct, color: 'bg-green-500', icon: CheckCircle2 },
          { label: 'Read', value: campaign.readCount, pct: readPct, color: 'bg-purple-500', icon: Eye },
        ].map(({ label, value, pct, color, icon: Icon }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-500">{label}</p>
              <Icon className={cn('w-4 h-4', color.replace('bg-', 'text-'))} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <div className="mt-2 bg-gray-100 rounded-full h-1.5">
              <div className={cn('h-1.5 rounded-full', color)} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{pct}%</p>
          </div>
        ))}
      </div>

      {/* Overall Progress */}
      {campaign.status === 'RUNNING' && (
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Campaign Progress</span>
            <span className="text-sm text-gray-500">{campaign.sentCount + campaign.failedCount} / {campaign.totalContacts}</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden flex">
            <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${sentPct}%` }} />
            <div className="bg-red-400 h-full transition-all duration-500" style={{ width: `${failedPct}%` }} />
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />{sentPct}% sent</span>
            {campaign.failedCount > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400" />{campaign.failedCount} failed</span>}
          </div>
        </div>
      )}

      {/* Messages Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900 text-sm">Message Log</h2>
          <div className="flex items-center gap-1">
            {['ALL', 'PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={cn(
                  'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  filterStatus === s ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-auto max-h-[480px]">
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="table-th">Contact</th>
                <th className="table-th">Phone</th>
                <th className="table-th">Status</th>
                <th className="table-th">Sent At</th>
                <th className="table-th">Delivered</th>
                <th className="table-th">Read</th>
                <th className="table-th">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredMessages.length === 0 && (
                <tr><td colSpan={7} className="table-td text-center py-8 text-gray-400">
                  {campaign.status === 'DRAFT' ? 'Run the campaign to see message status.' : 'No messages match the filter.'}
                </td></tr>
              )}
              {filteredMessages.map((msg) => (
                <tr key={msg.id} className="hover:bg-gray-50">
                  <td className="table-td font-medium text-gray-900">{msg.contact.name}</td>
                  <td className="table-td text-gray-500 text-xs font-mono">{msg.contact.phone}</td>
                  <td className="table-td">
                    <span className="flex items-center gap-1.5 text-sm">
                      {MSG_STATUS_ICON[msg.status]}
                      {MSG_STATUS_LABEL[msg.status]}
                    </span>
                  </td>
                  <td className="table-td text-xs text-gray-400">{msg.sentAt ? formatDate(msg.sentAt) : '—'}</td>
                  <td className="table-td text-xs text-gray-400">{msg.deliveredAt ? formatDate(msg.deliveredAt) : '—'}</td>
                  <td className="table-td text-xs text-gray-400">{msg.readAt ? formatDate(msg.readAt) : '—'}</td>
                  <td className="table-td">
                    {msg.error && (
                      <span className="flex items-center gap-1 text-xs text-red-600">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate max-w-[180px]" title={msg.error}>{msg.error}</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {campaign.startedAt && (
        <p className="text-xs text-gray-400 mt-3">
          Started: {formatDate(campaign.startedAt)}
          {campaign.completedAt && ` · Completed: ${formatDate(campaign.completedAt)}`}
        </p>
      )}
    </div>
  );
}
