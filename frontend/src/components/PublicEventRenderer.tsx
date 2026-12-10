import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Ticket,
  User,
  Video,
} from 'lucide-react';
import { resolveAssetUrl } from '../api/client';
import type {
  EventItem,
  EventLandingPage,
  FormField,
  LandingPageSection,
  TicketCategory,
} from '../types';

interface PublicEventRendererProps {
  event: EventItem;
  landingPage: EventLandingPage;
  formFields: FormField[];
  ticketCategories: TicketCategory[];
  organizationLogoUrl?: string | null;
  remainingEventCapacity: number;
  canRegister: boolean;
  registrationClosedReason?: string | null;
  previewMode?: boolean;
  onSubmitRegistration?: (payload: {
    fullName: string;
    email: string;
    mobileNumber: string;
    ticketCategoryId: string;
    numberOfTickets: number;
    fieldAnswers: { formFieldId?: string; fieldKey: string; fieldLabel: string; fieldValue: string }[];
  }) => Promise<void>;
}

export function PublicEventRenderer({
  event,
  landingPage,
  formFields,
  ticketCategories,
  organizationLogoUrl,
  remainingEventCapacity,
  canRegister,
  registrationClosedReason,
  previewMode = false,
  onSubmitRegistration,
}: PublicEventRendererProps) {
  const availableTickets = ticketCategories.filter((t) => t.isCurrentlyAvailable);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    () => availableTickets[0]?.id ?? ticketCategories[0]?.id ?? ''
  );
  const [ticketQty, setTicketQty] = useState<number>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [checkboxValues, setCheckboxValues] = useState<Record<string, string[]>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const primary = landingPage.themePrimaryColor || '#4f46e5';
  const accent = landingPage.themeAccentColor || '#0ea5e9';
  const bg = landingPage.backgroundColor || '#f8fafc';
  const font = landingPage.fontFamily || 'Inter';
  const template = landingPage.templateKey || 'modern';

  const bannerSrc = resolveAssetUrl(event.bannerImageUrl);
  const logoSrc = resolveAssetUrl(event.logoImageUrl ?? organizationLogoUrl);
  const visibleSections = [...landingPage.sections]
    .filter((s) => s.isVisible)
    .sort((a, b) => a.order - b.order);

  const selectedTicket = ticketCategories.find((t) => t.id === selectedTicketId);

  const setField = (key: string, val: string) => {
    setDynamicValues((prev) => ({ ...prev, [key]: val }));
    setFormErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const toggleCheckboxOption = (key: string, option: string) => {
    setCheckboxValues((prev) => {
      const current = prev[key] ?? [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [key]: next };
    });
    setFormErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode || !onSubmitRegistration) return;

    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (!mobileNumber.trim() || !/^[+\d\s().-]{7,25}$/.test(mobileNumber.trim())) {
      errs.mobileNumber = 'Enter a valid mobile number.';
    }
    if (!selectedTicketId) {
      errs.ticket = 'Please select a ticket category.';
    }

    const fieldAnswers: { formFieldId?: string; fieldKey: string; fieldLabel: string; fieldValue: string }[] = [];

    for (const f of formFields) {
      const rawVal =
        f.fieldType === 'Checkbox'
          ? (checkboxValues[f.fieldKey] ?? []).join(', ')
          : (dynamicValues[f.fieldKey] ?? '').trim();

      if (f.isRequired && !rawVal) {
        errs[f.fieldKey] = `${f.label} is required.`;
      } else if (rawVal) {
        if (f.fieldType === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawVal)) {
          errs[f.fieldKey] = 'Enter a valid email address.';
        } else if (f.fieldType === 'Phone' && !/^[+\d\s().-]{7,25}$/.test(rawVal)) {
          errs[f.fieldKey] = 'Enter a valid phone number.';
        } else if (f.fieldType === 'Number') {
          const num = Number(rawVal);
          if (Number.isNaN(num)) errs[f.fieldKey] = 'Must be a valid number.';
          else {
            if (f.validationRules?.min != null && num < f.validationRules.min) {
              errs[f.fieldKey] = `Minimum value is ${f.validationRules.min}.`;
            }
            if (f.validationRules?.max != null && num > f.validationRules.max) {
              errs[f.fieldKey] = `Maximum value is ${f.validationRules.max}.`;
            }
          }
        }
        if (f.validationRules?.minLength != null && rawVal.length < f.validationRules.minLength) {
          errs[f.fieldKey] = `Must be at least ${f.validationRules.minLength} characters.`;
        }
        if (f.validationRules?.maxLength != null && rawVal.length > f.validationRules.maxLength) {
          errs[f.fieldKey] = `Must be at most ${f.validationRules.maxLength} characters.`;
        }
      }

      fieldAnswers.push({
        formFieldId: f.id,
        fieldKey: f.fieldKey,
        fieldLabel: f.label,
        fieldValue: rawVal,
      });
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitRegistration({
        fullName: fullName.trim(),
        email: email.trim(),
        mobileNumber: mobileNumber.trim(),
        ticketCategoryId: selectedTicketId,
        numberOfTickets: ticketQty,
        fieldAnswers,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ backgroundColor: bg, fontFamily: `'${font}', system-ui, sans-serif` }} className="min-h-screen text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {logoSrc ? (
              <img src={logoSrc} alt={event.organizerName} className="h-9 w-9 rounded-lg object-cover border shrink-0" />
            ) : (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold text-sm shrink-0"
                style={{ backgroundColor: primary }}
              >
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{event.organizerName}</p>
              <p className="text-xs text-slate-500 truncate">{event.category}</p>
            </div>
          </div>

          <a
            href="#register-section"
            style={{ backgroundColor: primary }}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 shrink-0"
          >
            <Ticket className="h-4 w-4" />
            <span>Register Now</span>
          </a>
        </div>
      </header>

      {/* Hero Section (varies by templateKey) */}
      <section
        className={`relative overflow-hidden ${
          template === 'tech'
            ? 'bg-slate-950 text-white py-16 sm:py-24'
            : template === 'classic'
            ? 'bg-white border-b border-slate-200 py-14 sm:py-20 text-center'
            : 'text-white py-16 sm:py-24'
        }`}
        style={
          template === 'modern'
            ? { background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)` }
            : undefined
        }
      >
        {bannerSrc && template !== 'classic' && (
          <img
            src={bannerSrc}
            alt={event.title}
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          {bannerSrc && template === 'classic' && (
            <img
              src={bannerSrc}
              alt={event.title}
              className="w-full max-h-80 object-cover rounded-2xl shadow-md mb-8"
            />
          )}

          <div className={template === 'classic' ? 'max-w-3xl mx-auto' : 'max-w-3xl'}>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold mb-4 ${
                template === 'classic'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-white/15 text-white backdrop-blur'
              }`}
              style={template === 'classic' ? { color: primary, backgroundColor: `${primary}15` } : undefined}
            >
              {event.category} • {event.eventMode}
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {landingPage.heroHeadline || event.title}
            </h1>

            {landingPage.heroSubheadline && (
              <p
                className={`mt-4 text-base sm:text-lg ${
                  template === 'classic' ? 'text-slate-600' : 'text-white/90'
                }`}
              >
                {landingPage.heroSubheadline}
              </p>
            )}

            <div
              className={`mt-6 flex flex-wrap gap-4 text-sm ${
                template === 'classic' ? 'justify-center text-slate-700' : 'text-white/95'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {event.startDate} {event.endDate !== event.startDate ? `– ${event.endDate}` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {event.startTime.slice(0, 5)} – {event.endTime.slice(0, 5)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {event.venue ? `${event.venue}${event.city ? `, ${event.city}` : ''}` : 'Online Event'}
              </span>
            </div>

            {landingPage.highlights.length > 0 && (
              <div className={`mt-6 flex flex-wrap gap-2 ${template === 'classic' ? 'justify-center' : ''}`}>
                {landingPage.highlights.map((h, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                      template === 'classic'
                        ? 'bg-slate-100 text-slate-800 border border-slate-200'
                        : 'bg-white/15 text-white border border-white/20'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Registration Sidebar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sections */}
        <div className="lg:col-span-7 space-y-6">
          {visibleSections.map((sec) => (
            <SectionBlock key={sec.id} section={sec} event={event} primaryColor={primary} />
          ))}

          {event.promoVideoUrl && (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-3">
                <Video className="h-5 w-5" style={{ color: primary }} />
                <span>Promotional Video</span>
              </h2>
              <a
                href={event.promoVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                style={{ color: primary }}
              >
                Watch Event Promo Video <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}

          {event.galleryImageUrls.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Event Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {event.galleryImageUrls.map((url, idx) => (
                  <img
                    key={idx}
                    src={resolveAssetUrl(url)}
                    alt={`${event.title} gallery ${idx + 1}`}
                    className="h-28 w-full rounded-lg object-cover border"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Ticket Categories & Dynamic Registration Form */}
        <aside id="register-section" className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Register for this Event</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {remainingEventCapacity} total seat(s) remaining
                </p>
              </div>
              {previewMode && (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Preview
                </span>
              )}
            </div>

            {!canRegister && !previewMode ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-5 text-center">
                <Lock className="h-8 w-8 text-rose-500 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-rose-900">Registration Unavailable</h3>
                <p className="text-xs text-rose-700 mt-1">
                  {registrationClosedReason || 'Registrations are currently closed.'}
                </p>
              </div>
            ) : (
              <form onSubmit={validateAndSubmit} className="space-y-4" noValidate>
                {/* Ticket Categories */}
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Select Ticket Category *
                  </label>
                  <div className="space-y-2.5">
                    {ticketCategories.map((t) => {
                      const isSelected = t.id === selectedTicketId;
                      const disabled = !t.isCurrentlyAvailable && !previewMode;
                      return (
                        <label
                          key={t.id}
                          className={`block rounded-xl border p-3.5 cursor-pointer transition-colors ${
                            disabled
                              ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                              : isSelected
                              ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                          style={isSelected && !disabled ? { borderColor: primary } : undefined}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <input
                                type="radio"
                                name="ticketCategory"
                                value={t.id}
                                checked={isSelected}
                                disabled={disabled}
                                onChange={() => setSelectedTicketId(t.id)}
                                className="mt-1"
                              />
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                                {t.description && (
                                  <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                                )}
                                <p className="text-xs text-slate-500 mt-1">
                                  {t.remainingQuantity > 0
                                    ? `${t.remainingQuantity} of ${t.totalQuantity} remaining`
                                    : 'Sold Out'}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-sm font-bold text-slate-900">
                                {t.price === 0 ? 'Free' : `₹${t.price.toFixed(2)}`}
                              </span>
                              {t.price > 0 && (
                                <p className="text-[11px] text-amber-700 font-medium">Payment Pending</p>
                              )}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {formErrors.ticket && <p className="mt-1 text-xs text-rose-600">{formErrors.ticket}</p>}
                </div>

                {selectedTicket && selectedTicket.price > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    Online payment gateway is outside demo scope. Paid ticket bookings are reserved with{' '}
                    <strong>Pending Payment Integration</strong> status.
                  </div>
                )}

                <div>
                  <label htmlFor="reg-qty" className="block text-sm font-medium text-slate-700 mb-1">
                    Number of Tickets
                  </label>
                  <input
                    id="reg-qty"
                    type="number"
                    min={1}
                    max={Math.min(10, selectedTicket?.remainingQuantity || 10)}
                    value={ticketQty}
                    onChange={(e) => setTicketQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {/* Standard Attendee Info */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div>
                    <label htmlFor="pub-fullname" className="block text-sm font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="pub-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="Your full name"
                    />
                    {formErrors.fullName && <p className="mt-1 text-xs text-rose-600">{formErrors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="pub-email" className="block text-sm font-medium text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      id="pub-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="you@example.com"
                    />
                    {formErrors.email && <p className="mt-1 text-xs text-rose-600">{formErrors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="pub-mobile" className="block text-sm font-medium text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      id="pub-mobile"
                      type="tel"
                      autoComplete="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="+91 9876543210"
                    />
                    {formErrors.mobileNumber && (
                      <p className="mt-1 text-xs text-rose-600">{formErrors.mobileNumber}</p>
                    )}
                  </div>
                </div>

                {/* Dynamic Registration Form Fields */}
                {formFields.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-3">
                    {formFields.map((field) => {
                      const val = dynamicValues[field.fieldKey] ?? '';
                      const err = formErrors[field.fieldKey];
                      const inputId = `dyn-${field.fieldKey}`;

                      return (
                        <div key={field.fieldKey}>
                          <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1">
                            {field.label} {field.isRequired && <span className="text-rose-500">*</span>}
                          </label>

                          {field.fieldType === 'LongText' ? (
                            <textarea
                              id={inputId}
                              rows={3}
                              placeholder={field.placeholder ?? ''}
                              value={val}
                              onChange={(e) => setField(field.fieldKey, e.target.value)}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                          ) : field.fieldType === 'Dropdown' ? (
                            <select
                              id={inputId}
                              value={val}
                              onChange={(e) => setField(field.fieldKey, e.target.value)}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                            >
                              <option value="">Select an option...</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.fieldType === 'Radio' ? (
                            <div className="space-y-1.5 pt-1">
                              {field.options.map((opt) => (
                                <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                                  <input
                                    type="radio"
                                    name={inputId}
                                    value={opt}
                                    checked={val === opt}
                                    onChange={() => setField(field.fieldKey, opt)}
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          ) : field.fieldType === 'Checkbox' ? (
                            <div className="space-y-1.5 pt-1">
                              {field.options.map((opt) => (
                                <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={(checkboxValues[field.fieldKey] ?? []).includes(opt)}
                                    onChange={() => toggleCheckboxOption(field.fieldKey, opt)}
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <input
                              id={inputId}
                              type={
                                field.fieldType === 'Email'
                                  ? 'email'
                                  : field.fieldType === 'Phone'
                                  ? 'tel'
                                  : field.fieldType === 'Number'
                                  ? 'number'
                                  : field.fieldType === 'Date'
                                  ? 'date'
                                  : 'text'
                              }
                              placeholder={field.placeholder ?? ''}
                              value={val}
                              onChange={(e) => setField(field.fieldKey, e.target.value)}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                          )}

                          {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={previewMode || submitting}
                  style={{ backgroundColor: primary }}
                  className="w-full rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  {previewMode
                    ? 'Registration Disabled in Preview'
                    : submitting
                    ? 'Completing Registration...'
                    : 'Complete Registration'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SectionBlock({
  section,
  event,
  primaryColor,
}: {
  section: LandingPageSection;
  event: EventItem;
  primaryColor: string;
}) {
  const c = section.content ?? {};

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
        <span className="h-5 w-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
        <span>{section.title}</span>
      </h2>

      {section.type === 'about' && (
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {c.body || event.description}
        </p>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-3">
          {(Array.isArray(c.items) ? c.items : []).length === 0 ? (
            <p className="text-sm text-slate-500">Schedule details will be announced soon.</p>
          ) : (
            (c.items as any[]).map((item, idx) => (
              <div key={idx} className="flex gap-4 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <span className="font-mono text-xs font-bold shrink-0 mt-0.5" style={{ color: primaryColor }}>
                  {item.time || '--:--'}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  {item.speaker && <p className="text-xs text-slate-600 mt-0.5">Speaker: {item.speaker}</p>}
                  {item.description && <p className="text-xs text-slate-500 mt-1">{item.description}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(Array.isArray(c.items) ? c.items : []).length === 0 ? (
            <p className="text-sm text-slate-500 sm:col-span-2">Speakers lineup coming soon.</p>
          ) : (
            (c.items as any[]).map((sp, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{sp.name}</p>
                  {sp.role && <p className="text-xs font-medium text-indigo-600">{sp.role}</p>}
                  {sp.bio && <p className="text-xs text-slate-600 mt-1">{sp.bio}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {(Array.isArray(c.items) ? c.items : []).length === 0 ? (
            <p className="text-sm text-slate-500 col-span-full">Sponsor announcements coming soon.</p>
          ) : (
            (c.items as any[]).map((sp, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="text-sm font-bold text-slate-900">{sp.name}</p>
                {sp.tier && <p className="text-xs text-slate-500 mt-0.5">{sp.tier} Sponsor</p>}
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-2 text-sm text-slate-700">
          <p className="font-semibold text-slate-900 flex items-center gap-2">
            <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
            {c.venueName || event.venue || 'Online Event'}
          </p>
          {(c.address || event.fullAddress) && <p>{c.address || event.fullAddress}</p>}
          {c.directionsNote && <p className="text-xs text-slate-500">{c.directionsNote}</p>}
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="space-y-3">
          {(Array.isArray(c.items) ? c.items : []).map((faq, idx) => (
            <div key={idx} className="rounded-xl bg-slate-50 border border-slate-100 p-4">
              <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                {faq.question}
              </p>
              <p className="text-xs text-slate-600 mt-1.5 pl-5">{faq.answer}</p>
            </div>
          ))}
        </div>
      )}

      {section.type === 'contact' && (
        <div className="space-y-2 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{c.organizerName || event.organizerName}</p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-slate-400" />
            <span>{c.email || event.contactEmail}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-slate-400" />
            <span>{c.phone || event.contactNumber}</span>
          </p>
        </div>
      )}
    </section>
  );
}
