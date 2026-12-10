import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Palette,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { eventsApi, formBuilderApi, landingPageApi, ticketsApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { EmptyState, LoadingSpinner } from '../../components/CommonUI';
import { PublicEventRenderer } from '../../components/PublicEventRenderer';
import type {
  EventItem,
  EventLandingPage,
  FormField,
  LandingPageSection,
  LandingSectionType,
  TicketCategory,
} from '../../types';

const SECTION_TEMPLATES: { type: LandingSectionType; title: string; defaultContent: Record<string, any> }[] = [
  { type: 'about', title: 'About the Event', defaultContent: { body: 'Share key details about your event.' } },
  {
    type: 'schedule',
    title: 'Event Schedule',
    defaultContent: { items: [{ time: '10:00', title: 'Opening Session', speaker: '', description: '' }] },
  },
  {
    type: 'speakers',
    title: 'Speakers / Guests',
    defaultContent: { items: [{ name: 'Guest Speaker', role: 'Keynote Speaker', bio: '' }] },
  },
  {
    type: 'sponsors',
    title: 'Sponsors',
    defaultContent: { items: [{ name: 'Partner Name', tier: 'Gold' }] },
  },
  {
    type: 'venue',
    title: 'Venue Details',
    defaultContent: { venueName: '', address: '', directionsNote: '' },
  },
  {
    type: 'faqs',
    title: 'FAQs',
    defaultContent: { items: [{ question: 'Who can attend?', answer: 'Open to all participants.' }] },
  },
  {
    type: 'contact',
    title: 'Contact Information',
    defaultContent: { organizerName: '', email: '', phone: '' },
  },
];

export function LandingPageBuilderPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(id ?? '');
  const [event, setEvent] = useState<EventItem | null>(null);
  const [page, setPage] = useState<EventLandingPage | null>(null);
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    eventsApi
      .getAll()
      .then(({ data }) => {
        setEvents(data);
        if (!id && data.length > 0) {
          setSelectedEventId(data[0].id);
        } else if (id) {
          setSelectedEventId(id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err));
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (!selectedEventId) return;
    setLoading(true);
    Promise.all([
      eventsApi.getById(selectedEventId),
      landingPageApi.get(selectedEventId),
      formBuilderApi.get(selectedEventId),
      ticketsApi.getAll(selectedEventId),
    ])
      .then(([evRes, lpRes, ffRes, tkRes]) => {
        setEvent(evRes.data);
        setPage(lpRes.data);
        setFormFields(ffRes.data);
        setTickets(tkRes.data);
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedEventId]);

  const handleSave = async () => {
    if (!page || !selectedEventId) return;
    setSaving(true);
    try {
      const { data } = await landingPageApi.update(selectedEventId, {
        templateKey: page.templateKey,
        themePrimaryColor: page.themePrimaryColor,
        themeAccentColor: page.themeAccentColor,
        backgroundColor: page.backgroundColor,
        fontFamily: page.fontFamily,
        heroHeadline: page.heroHeadline,
        heroSubheadline: page.heroSubheadline,
        highlights: page.highlights.filter((h) => h.trim()),
        sections: page.sections.map((s, idx) => ({ ...s, order: idx })),
      });
      setPage(data);
      toast.success('Landing page saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (from: number, to: number) => {
    if (!page || to < 0 || to >= page.sections.length) return;
    const copy = [...page.sections];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setPage({ ...page, sections: copy.map((s, idx) => ({ ...s, order: idx })) });
  };

  const updateSection = (idx: number, patch: Partial<LandingPageSection>) => {
    if (!page) return;
    const next = page.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setPage({ ...page, sections: next });
  };

  const addSection = (type: LandingSectionType) => {
    if (!page) return;
    const tpl = SECTION_TEMPLATES.find((t) => t.type === type)!;
    const newSec: LandingPageSection = {
      id: `sec-${Date.now()}`,
      type: tpl.type,
      title: tpl.title,
      isVisible: true,
      order: page.sections.length,
      content: JSON.parse(JSON.stringify(tpl.defaultContent)),
    };
    setPage({ ...page, sections: [...page.sections, newSec] });
  };

  const removeSection = (idx: number) => {
    if (!page) return;
    setPage({
      ...page,
      sections: page.sections.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i })),
    });
  };

  const uploadBanner = async (file: File) => {
    if (!selectedEventId || !event) return;
    try {
      const { data } = await eventsApi.uploadMedia(selectedEventId, 'banner', file);
      setEvent({ ...event, bannerImageUrl: data.url });
      toast.success('Banner image updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading Landing Page Builder..." />;

  if (events.length === 0) {
    return (
      <EmptyState
        icon={<Palette className="h-6 w-6" />}
        title="Create an event first"
        description="You need at least one event before designing its public landing page."
        action={
          <Link to="/events/new" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
            Create Event
          </Link>
        }
      />
    );
  }

  if (!event || !page) return null;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Landing Page Builder</h1>
            <p className="text-xs text-slate-500">Customize templates, sections, colors, and preview before publishing.</p>
          </div>
          {!id && (
            <select
              aria-label="Select event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.status})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{showPreview ? 'Back to Editor' : 'Full Preview'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/events/${selectedEventId}/form-builder`)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Form Builder →
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Page'}</span>
          </button>
        </div>
      </div>

      {showPreview ? (
        <div className="rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-xl">
          <PublicEventRenderer
            event={event}
            landingPage={page}
            formFields={formFields}
            ticketCategories={tickets}
            remainingEventCapacity={Math.max(0, event.maximumCapacity - event.totalTicketsSold)}
            canRegister
            previewMode
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Editor Panel */}
          <div className="xl:col-span-6 space-y-5">
            {/* Template & Theme */}
            <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-slate-900">1. Template &amp; Appearance</h2>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { key: 'modern', label: 'Modern Gradient' },
                  { key: 'classic', label: 'Classic Editorial' },
                  { key: 'tech', label: 'Tech Summit Dark' },
                ].map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setPage({ ...page, templateKey: tpl.key })}
                    className={`rounded-lg border p-3 text-left text-xs font-semibold transition-colors ${
                      page.templateKey === tpl.key
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Primary Color</label>
                  <input
                    type="color"
                    value={page.themePrimaryColor}
                    onChange={(e) => setPage({ ...page, themePrimaryColor: e.target.value })}
                    className="h-9 w-full rounded border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={page.themeAccentColor}
                    onChange={(e) => setPage({ ...page, themeAccentColor: e.target.value })}
                    className="h-9 w-full rounded border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Background</label>
                  <input
                    type="color"
                    value={page.backgroundColor}
                    onChange={(e) => setPage({ ...page, backgroundColor: e.target.value })}
                    className="h-9 w-full rounded border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Font Family</label>
                  <select
                    value={page.fontFamily}
                    onChange={(e) => setPage({ ...page, fontFamily: e.target.value })}
                    className="h-9 w-full rounded border border-slate-300 px-2 text-xs bg-white"
                  >
                    <option value="Inter">Inter</option>
                    <option value="Space Grotesk">Space Grotesk</option>
                    <option value="Playfair Display">Playfair Display</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Hero & Highlights */}
            <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">2. Hero Header &amp; Banner</h2>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" /> Change Banner
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files?.[0] && uploadBanner(e.target.files[0])}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
                <input
                  value={page.heroHeadline}
                  onChange={(e) => setPage({ ...page, heroHeadline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hero Subheadline</label>
                <input
                  value={page.heroSubheadline ?? ''}
                  onChange={(e) => setPage({ ...page, heroSubheadline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700">Event Highlights</label>
                  <button
                    type="button"
                    onClick={() => setPage({ ...page, highlights: [...page.highlights, 'New Highlight'] })}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    + Add Highlight
                  </button>
                </div>
                <div className="space-y-2">
                  {page.highlights.map((h, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={h}
                        onChange={(e) => {
                          const next = [...page.highlights];
                          next[i] = e.target.value;
                          setPage({ ...page, highlights: next });
                        }}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setPage({ ...page, highlights: page.highlights.filter((_, idx) => idx !== i) })}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sections Builder (Drag-and-drop + Up/Down) */}
            <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">3. Page Sections</h2>
                  <p className="text-xs text-slate-500">Drag cards or use arrows to reorder sections.</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Add section type"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addSection(e.target.value as LandingSectionType);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                  >
                    <option value="" disabled>
                      + Add Section...
                    </option>
                    {SECTION_TEMPLATES.map((t) => (
                      <option key={t.type} value={t.type}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {page.sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== idx) {
                        moveSection(dragIndex, idx);
                      }
                      setDragIndex(null);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <GripVertical className="h-4 w-4 text-slate-400 cursor-grab shrink-0" />
                        <input
                          value={sec.title}
                          onChange={(e) => updateSection(idx, { title: e.target.value })}
                          className="font-semibold text-sm bg-white border border-slate-300 rounded-md px-2.5 py-1 flex-1 min-w-0"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateSection(idx, { isVisible: !sec.isVisible })}
                          className={`rounded px-2 py-1 text-xs font-medium ${
                            sec.isVisible ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {sec.isVisible ? 'Visible' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, idx - 1)}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          aria-label="Move section up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === page.sections.length - 1}
                          onClick={() => moveSection(idx, idx + 1)}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          aria-label="Move section down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(idx)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          aria-label="Remove section"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <SectionContentEditor
                      section={sec}
                      onChangeContent={(content) => updateSection(idx, { content })}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Live Preview Pane */}
          <div className="xl:col-span-6 xl:sticky xl:top-20">
            <div className="rounded-xl border border-slate-300 bg-white shadow-md overflow-hidden">
              <div className="bg-slate-900 px-4 py-2 text-xs text-slate-300 flex items-center justify-between">
                <span>Live Preview — /events/{event.slug}</span>
                <span className="text-emerald-400 font-medium">Auto-updates as you edit</span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto">
                <PublicEventRenderer
                  event={event}
                  landingPage={page}
                  formFields={formFields}
                  ticketCategories={tickets}
                  remainingEventCapacity={Math.max(0, event.maximumCapacity - event.totalTicketsSold)}
                  canRegister
                  previewMode
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionContentEditor({
  section,
  onChangeContent,
}: {
  section: LandingPageSection;
  onChangeContent: (content: Record<string, any>) => void;
}) {
  const c = section.content ?? {};

  if (section.type === 'about') {
    return (
      <textarea
        rows={3}
        value={c.body ?? ''}
        onChange={(e) => onChangeContent({ ...c, body: e.target.value })}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        placeholder="Event overview..."
      />
    );
  }

  if (section.type === 'venue') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          value={c.venueName ?? ''}
          onChange={(e) => onChangeContent({ ...c, venueName: e.target.value })}
          placeholder="Venue Name"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <input
          value={c.address ?? ''}
          onChange={(e) => onChangeContent({ ...c, address: e.target.value })}
          placeholder="Address"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <input
          value={c.directionsNote ?? ''}
          onChange={(e) => onChangeContent({ ...c, directionsNote: e.target.value })}
          placeholder="Directions / parking note"
          className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
      </div>
    );
  }

  if (section.type === 'contact') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={c.organizerName ?? ''}
          onChange={(e) => onChangeContent({ ...c, organizerName: e.target.value })}
          placeholder="Organizer"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <input
          value={c.email ?? ''}
          onChange={(e) => onChangeContent({ ...c, email: e.target.value })}
          placeholder="Email"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <input
          value={c.phone ?? ''}
          onChange={(e) => onChangeContent({ ...c, phone: e.target.value })}
          placeholder="Phone"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
      </div>
    );
  }

  const items: any[] = Array.isArray(c.items) ? c.items : [];
  const updateItem = (idx: number, patch: Record<string, string>) => {
    const next = items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChangeContent({ ...c, items: next });
  };
  const removeItem = (idx: number) => {
    onChangeContent({ ...c, items: items.filter((_, i) => i !== idx) });
  };
  const addItem = () => {
    const template =
      section.type === 'schedule'
        ? { time: '12:00', title: 'New Session', speaker: '', description: '' }
        : section.type === 'speakers'
        ? { name: 'Speaker Name', role: 'Role / Company', bio: '' }
        : section.type === 'sponsors'
        ? { name: 'Sponsor Name', tier: 'Silver' }
        : { question: 'New Question?', answer: 'Answer here.' };
    onChangeContent({ ...c, items: [...items, template] });
  };

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="rounded-lg bg-white border border-slate-200 p-2.5 flex gap-2 items-start">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {section.type === 'schedule' && (
              <>
                <input
                  value={item.time ?? ''}
                  onChange={(e) => updateItem(idx, { time: e.target.value })}
                  placeholder="Time (e.g. 10:00)"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.title ?? ''}
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                  placeholder="Session title"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.speaker ?? ''}
                  onChange={(e) => updateItem(idx, { speaker: e.target.value })}
                  placeholder="Speaker"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.description ?? ''}
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                  placeholder="Brief description"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
              </>
            )}
            {section.type === 'speakers' && (
              <>
                <input
                  value={item.name ?? ''}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="Speaker name"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.role ?? ''}
                  onChange={(e) => updateItem(idx, { role: e.target.value })}
                  placeholder="Role / Title"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.bio ?? ''}
                  onChange={(e) => updateItem(idx, { bio: e.target.value })}
                  placeholder="Short bio"
                  className="sm:col-span-2 rounded border border-slate-300 px-2 py-1 text-xs"
                />
              </>
            )}
            {section.type === 'sponsors' && (
              <>
                <input
                  value={item.name ?? ''}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="Sponsor name"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.tier ?? ''}
                  onChange={(e) => updateItem(idx, { tier: e.target.value })}
                  placeholder="Tier (Platinum, Gold...)"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                />
              </>
            )}
            {section.type === 'faqs' && (
              <>
                <input
                  value={item.question ?? ''}
                  onChange={(e) => updateItem(idx, { question: e.target.value })}
                  placeholder="Question"
                  className="sm:col-span-2 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  value={item.answer ?? ''}
                  onChange={(e) => updateItem(idx, { answer: e.target.value })}
                  placeholder="Answer"
                  className="sm:col-span-2 rounded border border-slate-300 px-2 py-1 text-xs"
                />
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeItem(idx)}
            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
            aria-label="Remove item"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
      >
        <Plus className="h-3.5 w-3.5" /> Add Item
      </button>
    </div>
  );
}
