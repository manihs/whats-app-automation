'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import Papa from 'papaparse';
import {
  Plus, Upload, Search, Trash2, Users, ChevronRight,
  X, Loader2, ListPlus, Phone, Mail, Tag
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

interface LeadList {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  _count: { contacts: number };
}

interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  tags: string[];
  createdAt: string;
}

export default function LeadsPage() {
  const [lists, setLists] = useState<LeadList[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedList, setSelectedList] = useState<LeadList | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showCreateList, setShowCreateList] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const fetchLists = useCallback(async () => {
    const res = await fetch('/api/lead-lists');
    const data = await res.json();
    setLists(data);
  }, []);

  const fetchContacts = useCallback(async () => {
    if (!selectedList) return;
    setLoading(true);
    const url = `/api/lead-lists/${selectedList.id}/contacts?search=${encodeURIComponent(search)}`;
    const res = await fetch(url);
    const data = await res.json();
    setContacts(data);
    setLoading(false);
  }, [selectedList, search]);

  useEffect(() => { fetchLists(); }, [fetchLists]);
  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const handleDeleteList = async (id: string) => {
    if (!confirm('Delete this list and remove all its contacts from it?')) return;
    await fetch(`/api/lead-lists/${id}`, { method: 'DELETE' });
    toast.success('List deleted');
    if (selectedList?.id === id) setSelectedList(null);
    fetchLists();
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!selectedList) return;
    await fetch(`/api/lead-lists/${selectedList.id}/contacts`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactId }),
    });
    toast.success('Contact removed from list');
    fetchContacts();
    fetchLists();
  };

  return (
    <div className="flex h-full">
      {/* Lead Lists Panel */}
      <div className="w-72 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Lead Lists</h2>
          <button onClick={() => setShowCreateList(true)} className="btn-primary btn-sm">
            <Plus className="w-3.5 h-3.5" /> New
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {lists.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              <ListPlus className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              No lists yet. Create one to get started.
            </div>
          )}
          {lists.map((list) => (
            <button
              key={list.id}
              onClick={() => setSelectedList(list)}
              className={cn(
                'w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors',
                selectedList?.id === list.id && 'bg-green-50 border-r-2 border-green-600'
              )}
            >
              <div className="flex-1 min-w-0">
                <p className={cn('text-sm font-medium truncate', selectedList?.id === list.id ? 'text-green-700' : 'text-gray-900')}>
                  {list.name}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{list._count.contacts} contacts</p>
              </div>
              <div className="flex items-center gap-1 ml-2">
                <button
                  onClick={(e) => { e.stopPropagation(); handleDeleteList(list.id); }}
                  className="p-1 rounded hover:bg-red-100 hover:text-red-600 text-gray-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <ChevronRight className={cn('w-4 h-4 text-gray-300', selectedList?.id === list.id && 'text-green-500')} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Contacts Panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedList ? (
          <>
            <div className="p-4 bg-white border-b border-gray-200 flex items-center gap-3">
              <div className="flex-1">
                <h1 className="text-lg font-semibold text-gray-900">{selectedList.name}</h1>
                <p className="text-sm text-gray-500">{contacts.length} contacts</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    className="input pl-9 w-56"
                    placeholder="Search contacts..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <button onClick={() => setShowImport(true)} className="btn-secondary">
                  <Upload className="w-4 h-4" /> Import CSV
                </button>
                <button onClick={() => setShowAddContact(true)} className="btn-primary">
                  <Plus className="w-4 h-4" /> Add Contact
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="table-th">Name</th>
                    <th className="table-th">Phone</th>
                    <th className="table-th">Email</th>
                    <th className="table-th">Tags</th>
                    <th className="table-th">Added</th>
                    <th className="table-th w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading && (
                    <tr><td colSpan={6} className="table-td text-center py-8 text-gray-400">
                      <Loader2 className="w-5 h-5 animate-spin inline" />
                    </td></tr>
                  )}
                  {!loading && contacts.length === 0 && (
                    <tr><td colSpan={6} className="table-td text-center py-12 text-gray-400">
                      <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      No contacts yet. Add some manually or import a CSV.
                    </td></tr>
                  )}
                  {contacts.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="table-td font-medium text-gray-900">{c.name}</td>
                      <td className="table-td">
                        <span className="flex items-center gap-1.5 text-gray-600">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />{c.phone}
                        </span>
                      </td>
                      <td className="table-td text-gray-500">{c.email ?? '—'}</td>
                      <td className="table-td">
                        <div className="flex flex-wrap gap-1">
                          {c.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="badge bg-green-100 text-green-700">{tag}</span>
                          ))}
                          {c.tags.length > 3 && <span className="badge bg-gray-100 text-gray-600">+{c.tags.length - 3}</span>}
                        </div>
                      </td>
                      <td className="table-td text-gray-400 text-xs">{formatDate(c.createdAt)}</td>
                      <td className="table-td">
                        <button
                          onClick={() => handleDeleteContact(c.id)}
                          className="p-1 rounded hover:bg-red-100 hover:text-red-600 text-gray-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <Users className="w-12 h-12 mx-auto mb-3 text-gray-200" />
              <p className="text-lg font-medium text-gray-500">Select a lead list</p>
              <p className="text-sm mt-1">Choose a list from the left panel to view its contacts</p>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreateList && (
        <CreateListModal
          onClose={() => setShowCreateList(false)}
          onCreated={(list) => {
            fetchLists();
            setSelectedList(list);
            setShowCreateList(false);
          }}
        />
      )}

      {showAddContact && selectedList && (
        <AddContactModal
          listId={selectedList.id}
          onClose={() => setShowAddContact(false)}
          onCreated={() => {
            fetchContacts();
            fetchLists();
            setShowAddContact(false);
          }}
        />
      )}

      {showImport && selectedList && (
        <ImportCSVModal
          listId={selectedList.id}
          onClose={() => setShowImport(false)}
          onImported={() => {
            fetchContacts();
            fetchLists();
            setShowImport(false);
          }}
        />
      )}
    </div>
  );
}

// ── Create List Modal ──────────────────────────────────────────────────────────

function CreateListModal({ onClose, onCreated }: { onClose: () => void; onCreated: (list: LeadList) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/lead-lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { toast.error(data.error); return; }
    toast.success('List created');
    onCreated({ ...data, _count: { contacts: 0 } });
  };

  return (
    <Modal title="Create Lead List" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">List Name *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Product Launch Q3" />
        </div>
        <div>
          <label className="label">Description</label>
          <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Create List
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Add Contact Modal ──────────────────────────────────────────────────────────

function AddContactModal({ listId, onClose, onCreated }: { listId: string; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', tags: '' });
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        listId,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { toast.error(data.error); return; }
    toast.success('Contact added');
    onCreated();
  };

  return (
    <Modal title="Add Contact" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Full Name *</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="John Doe" />
        </div>
        <div>
          <label className="label">Phone Number *</label>
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required placeholder="+1234567890 (include country code)" />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
        </div>
        <div>
          <label className="label">Tags (comma-separated)</label>
          <input className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="vip, newsletter, warm-lead" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Add Contact
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Import CSV Modal ──────────────────────────────────────────────────────────

function ImportCSVModal({ listId, onClose, onImported }: { listId: string; onClose: () => void; onImported: () => void }) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState({ name: '', phone: '', email: '', tags: '' });
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const data = result.data as Record<string, string>[];
        setRows(data);
        setHeaders(Object.keys(data[0] ?? {}));
        // Auto-detect common column names
        const h = Object.keys(data[0] ?? {}).map((k) => k.toLowerCase());
        setMapping({
          name: Object.keys(data[0] ?? {}).find((k) => ['name', 'full name', 'fullname', 'contact name'].includes(k.toLowerCase())) ?? '',
          phone: Object.keys(data[0] ?? {}).find((k) => ['phone', 'mobile', 'phone number', 'whatsapp'].includes(k.toLowerCase())) ?? '',
          email: Object.keys(data[0] ?? {}).find((k) => ['email', 'email address'].includes(k.toLowerCase())) ?? '',
          tags: Object.keys(data[0] ?? {}).find((k) => ['tags', 'tag', 'labels'].includes(k.toLowerCase())) ?? '',
        });
      },
    });
  };

  const handleImport = async () => {
    if (!mapping.name || !mapping.phone) { toast.error('Map Name and Phone columns first'); return; }
    setImporting(true);

    const contacts = rows.map((row) => ({
      name: row[mapping.name] ?? '',
      phone: row[mapping.phone] ?? '',
      email: mapping.email ? (row[mapping.email] ?? '') : '',
      tags: mapping.tags ? (row[mapping.tags] ?? '').split(',').map((t) => t.trim()).filter(Boolean) : [],
    })).filter((c) => c.name && c.phone);

    const res = await fetch(`/api/lead-lists/${listId}/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contacts }),
    });
    const data = await res.json();
    setImporting(false);
    if (!res.ok) { toast.error('Import failed'); return; }
    toast.success(`Imported ${data.created} contacts (${data.skipped} skipped)`);
    onImported();
  };

  return (
    <Modal title="Import from CSV" onClose={onClose} wide>
      <div className="space-y-5">
        <div>
          <p className="text-sm text-gray-600 mb-3">
            Upload a CSV file with your contacts. Map the columns to Name, Phone, Email, and Tags fields.
          </p>
          <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="hidden" />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary">
            <Upload className="w-4 h-4" /> Choose CSV File
          </button>
          {rows.length > 0 && (
            <span className="ml-3 text-sm text-green-600 font-medium">{rows.length} rows loaded</span>
          )}
        </div>

        {headers.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-4">
              {(['name', 'phone', 'email', 'tags'] as const).map((field) => (
                <div key={field}>
                  <label className="label capitalize">{field} column {field === 'name' || field === 'phone' ? '*' : ''}</label>
                  <select
                    className="input"
                    value={mapping[field]}
                    onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                  >
                    <option value="">— skip —</option>
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-3 py-2 text-xs font-medium text-gray-500 border-b border-gray-200">
                Preview (first 3 rows)
              </div>
              <table className="w-full text-xs">
                <thead className="bg-white">
                  <tr>{headers.map((h) => <th key={h} className="table-th">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.slice(0, 3).map((row, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      {headers.map((h) => <td key={h} className="table-td">{row[h]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleImport}
            disabled={!rows.length || importing}
          >
            {importing && <Loader2 className="w-4 h-4 animate-spin" />}
            Import {rows.length > 0 ? `${rows.length} Contacts` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Shared Modal wrapper ──────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className={cn('bg-white rounded-2xl shadow-xl w-full', wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
