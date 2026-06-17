'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Megaphone, Play, Loader2, X, ChevronRight, Trash2, AlertCircle } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

interface LeadList { id: string; name: string; _count: { contacts: number } }
interface Campaign {
  id: string;
  name: string;
  templateName: string;
  templateLanguage: string;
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
}

const STATUS_STYLES: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-600',
  RUNNING: 'bg-blue-100 text-blue-700',
  PAUSED: 'bg-yellow-100 text-yellow-700',
  COMPLETED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [lists, setLists] = useState<LeadList[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchCampaigns = useCallback(async () => {
    const res = await fetch('/api/campaigns');
    const data = await res.json();
    setCampaigns(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCampaigns();
    fetch('/api/lead-lists').then((r) => r.json()).then(setLists);
  }, [fetchCampaigns]);

  // Poll running campaigns
  useEffect(() => {
    const hasRunning = campaigns.some((c) => c.status === 'RUNNING');
    if (!hasRunning) return;
    const t = setInterval(fetchCampaigns, 3000);
    return () => clearInterval(t);
  }, [campaigns, fetchCampaigns]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this campaign?')) return;
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
    toast.success('Campaign deleted');
    fetchCampaigns();
  };

  const handleRun = async (id: string) => {
    const res = await fetch(`/api/campaigns/${id}/run`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) { toast.error(data.error); return; }
    toast.success('Campaign started!');
    fetchCampaigns();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500 mt-1">Create and manage your WhatsApp message campaigns</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      )}

      {!loading && campaigns.length === 0 && (
        <div className="card p-12 text-center">
          <Megaphone className="w-10 h-10 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No campaigns yet</p>
          <p className="text-sm text-gray-400 mt-1">Create a campaign to start sending bulk WhatsApp messages</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mt-4 mx-auto">
            <Plus className="w-4 h-4" /> Create Your First Campaign
          </button>
        </div>
      )}

      {campaigns.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">Campaign</th>
                <th className="table-th">Template</th>
                <th className="table-th">Lead List</th>
                <th className="table-th">Progress</th>
                <th className="table-th">Status</th>
                <th className="table-th">Created</th>
                <th className="table-th w-28"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {campaigns.map((c) => {
                const total = c.totalContacts || 1;
                const pct = Math.round((c.sentCount / total) * 100);

                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="table-td">
                      <Link href={`/campaigns/${c.id}`} className="font-medium text-gray-900 hover:text-green-700 transition-colors">
                        {c.name}
                      </Link>
                    </td>
                    <td className="table-td">
                      <code className="text-xs bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">{c.templateName}</code>
                    </td>
                    <td className="table-td text-gray-600">{c.leadList.name}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-1.5 w-24">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-gray-500 tabular-nums w-16">
                          {c.sentCount}/{c.totalContacts}
                        </span>
                      </div>
                    </td>
                    <td className="table-td">
                      <span className={cn('badge', STATUS_STYLES[c.status])}>
                        {c.status === 'RUNNING' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5 animate-pulse" />}
                        {c.status}
                      </span>
                    </td>
                    <td className="table-td text-gray-400 text-xs">{formatDate(c.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        {(c.status === 'DRAFT' || c.status === 'PAUSED') && (
                          <button
                            onClick={() => handleRun(c.id)}
                            title="Run Campaign"
                            className="p-1.5 rounded-lg hover:bg-green-100 text-gray-400 hover:text-green-700 transition-colors"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          href={`/campaigns/${c.id}`}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                        {c.status !== 'RUNNING' && (
                          <button
                            onClick={() => handleDelete(c.id)}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateCampaignModal
          lists={lists}
          onClose={() => setShowCreate(false)}
          onCreated={() => { fetchCampaigns(); setShowCreate(false); }}
        />
      )}
    </div>
  );
}

// ── Create Campaign Modal ─────────────────────────────────────────────────────

interface TemplateParam { type: 'static' | 'contact_field'; value: string }

function CreateCampaignModal({
  lists,
  onClose,
  onCreated,
}: {
  lists: LeadList[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    leadListId: '',
    templateName: '',
    templateLanguage: 'en_US',
  });
  const [bodyParams, setBodyParams] = useState<TemplateParam[]>([]);
  const [saving, setSaving] = useState(false);

  const addParam = () => setBodyParams([...bodyParams, { type: 'static', value: '' }]);
  const removeParam = (i: number) => setBodyParams(bodyParams.filter((_, idx) => idx !== i));
  const updateParam = (i: number, updates: Partial<TemplateParam>) => {
    setBodyParams(bodyParams.map((p, idx) => (idx === i ? { ...p, ...updates } : p)));
  };

  const CONTACT_FIELDS = ['name', 'phone', 'email'];

  const submit = async () => {
    if (!form.name || !form.leadListId || !form.templateName) {
      toast.error('Fill in all required fields');
      return;
    }
    setSaving(true);
    const templateParams = bodyParams.length
      ? { bodyParams: bodyParams.map((p) => ({ type: p.type, ...(p.type === 'static' ? { value: p.value } : { field: p.value }) })) }
      : null;

    const res = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, templateParams }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { toast.error(data.error); return; }
    toast.success('Campaign created!');
    onCreated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="font-semibold text-gray-900">New Campaign</h3>
            <p className="text-xs text-gray-500 mt-0.5">Step {step} of 2</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="label">Campaign Name *</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Summer Sale Blast" />
              </div>
              <div>
                <label className="label">Lead List *</label>
                <select className="input" value={form.leadListId} onChange={(e) => setForm({ ...form, leadListId: e.target.value })}>
                  <option value="">Select a lead list...</option>
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>{l.name} ({l._count.contacts} contacts)</option>
                  ))}
                </select>
                {lists.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Create a lead list first in the Leads section.
                  </p>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
                Templates must be pre-approved in your{' '}
                <a href="https://business.facebook.com/wa/manage/message-templates/" target="_blank" rel="noopener noreferrer" className="underline">
                  Meta Business Manager
                </a>
                {' '}before they can be sent.
              </div>
              <div>
                <label className="label">Template Name *</label>
                <input className="input font-mono" value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} placeholder="hello_world" />
                <p className="text-xs text-gray-400 mt-1">Exact name from Meta Business Manager (lowercase, underscores)</p>
              </div>
              <div>
                <label className="label">Language</label>
                <select className="input" value={form.templateLanguage} onChange={(e) => setForm({ ...form, templateLanguage: e.target.value })}>
                  <option value="en_US">English (US)</option>
                  <option value="en_GB">English (UK)</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="pt_BR">Portuguese (BR)</option>
                  <option value="ar">Arabic</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                  <option value="id">Indonesian</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label mb-0">Body Variables (optional)</label>
                  <button type="button" onClick={addParam} className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add {'{{' + (bodyParams.length + 1) + '}}'}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mb-2">Map template variables like {'{{1}}'}, {'{{2}}'} to contact fields or static text.</p>
                <div className="space-y-2">
                  {bodyParams.map((param, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-500 w-8 shrink-0">{'{{' + (i + 1) + '}}'}</span>
                      <select
                        className="input text-xs w-32 shrink-0"
                        value={param.type}
                        onChange={(e) => updateParam(i, { type: e.target.value as 'static' | 'contact_field', value: '' })}
                      >
                        <option value="static">Static text</option>
                        <option value="contact_field">Contact field</option>
                      </select>
                      {param.type === 'static' ? (
                        <input className="input text-xs flex-1" value={param.value} onChange={(e) => updateParam(i, { value: e.target.value })} placeholder="Enter text..." />
                      ) : (
                        <select className="input text-xs flex-1" value={param.value} onChange={(e) => updateParam(i, { value: e.target.value })}>
                          <option value="">Select field...</option>
                          {CONTACT_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
                          <option value="custom1">Custom variable 1</option>
                          <option value="custom2">Custom variable 2</option>
                        </select>
                      )}
                      <button onClick={() => removeParam(i)} className="p-1 hover:text-red-600 text-gray-400">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {bodyParams.length === 0 && (
                    <p className="text-xs text-gray-400 italic">No variables — template will be sent as-is.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-between">
          {step === 2 ? (
            <button className="btn-secondary" onClick={() => setStep(1)}>Back</button>
          ) : (
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
          )}
          {step === 1 ? (
            <button
              className="btn-primary"
              onClick={() => { if (!form.name || !form.leadListId) { toast.error('Fill all required fields'); return; } setStep(2); }}
            >
              Next
            </button>
          ) : (
            <button className="btn-primary" onClick={submit} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Create Campaign
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
