import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { formBuilderApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/CommonUI';
import type { FormField, FormFieldType } from '../../types';

const FIELD_TYPES: { value: FormFieldType; label: string }[] = [
  { value: 'ShortText', label: 'Short Text' },
  { value: 'LongText', label: 'Long Text' },
  { value: 'Email', label: 'Email' },
  { value: 'Phone', label: 'Phone' },
  { value: 'Number', label: 'Number' },
  { value: 'Dropdown', label: 'Dropdown' },
  { value: 'Radio', label: 'Radio Buttons' },
  { value: 'Checkbox', label: 'Checkboxes' },
  { value: 'Date', label: 'Date' },
];

const QUICK_PRESETS: { label: string; type: FormFieldType; options?: string[] }[] = [
  { label: 'College / University', type: 'ShortText' },
  { label: 'Course / Branch', type: 'ShortText' },
  { label: 'Year of Study', type: 'Dropdown', options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'] },
  { label: 'Company', type: 'ShortText' },
  { label: 'Designation', type: 'ShortText' },
  { label: 'Age', type: 'Number' },
  { label: 'Gender', type: 'Radio', options: ['Male', 'Female', 'Non-Binary', 'Prefer not to say'] },
  { label: 'Address', type: 'LongText' },
];

export function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    formBuilderApi
      .get(id)
      .then(({ data }) => setFields(data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const addField = (preset?: { label: string; type: FormFieldType; options?: string[] }) => {
    const label = preset?.label ?? 'New Custom Field';
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    setFields((prev) => [
      ...prev,
      {
        label,
        fieldKey: `${key}_${prev.length + 1}`,
        fieldType: preset?.type ?? 'ShortText',
        placeholder: '',
        isRequired: false,
        displayOrder: prev.length,
        options: preset?.options ?? [],
        validationRules: null,
      },
    ]);
  };

  const updateField = (idx: number, patch: Partial<FormField>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const moveField = (from: number, to: number) => {
    if (to < 0 || to >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    setFields(copy.map((f, i) => ({ ...f, displayOrder: i })));
  };

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const payload = fields.map((f, idx) => ({
        ...f,
        displayOrder: idx,
        options:
          f.fieldType === 'Dropdown' || f.fieldType === 'Radio' || f.fieldType === 'Checkbox'
            ? f.options.filter((o) => o.trim())
            : [],
      }));
      const { data } = await formBuilderApi.save(id, payload);
      setFields(data);
      toast.success('Registration form fields saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading form builder..." />;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to={`/events/${id}`} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dynamic Registration Form Builder</h1>
            <p className="text-sm text-slate-600">
              Full Name, Email, Mobile Number, and Ticket Selection are always included automatically. Add custom participant fields below.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/events/${id}/tickets`)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ticket Categories →
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Form'}</span>
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          Quick-Add Participant Fields
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => addField(p)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => addField()}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Custom Field
          </button>
        </div>
      </div>

      {/* Field List */}
      <div className="space-y-4">
        {fields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No extra fields added yet. Use the quick-add buttons above to collect additional participant details.
          </div>
        ) : (
          fields.map((field, idx) => {
            const needsOptions =
              field.fieldType === 'Dropdown' || field.fieldType === 'Radio' || field.fieldType === 'Checkbox';

            return (
              <div key={idx} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Field #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(idx, idx - 1)}
                      className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      aria-label="Move field up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === fields.length - 1}
                      onClick={() => moveField(idx, idx + 1)}
                      className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      aria-label="Move field down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                      aria-label="Remove field"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Field Label *</label>
                    <input
                      value={field.label}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Field Type</label>
                    <select
                      value={field.fieldType}
                      onChange={(e) => updateField(idx, { fieldType: e.target.value as FormFieldType })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Placeholder</label>
                    <input
                      value={field.placeholder ?? ''}
                      onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={field.isRequired}
                      onChange={(e) => updateField(idx, { isRequired: e.target.checked })}
                    />
                    <span>Mandatory Field</span>
                  </label>

                  {(field.fieldType === 'ShortText' || field.fieldType === 'LongText') && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Min Length:</span>
                      <input
                        type="number"
                        min={0}
                        value={field.validationRules?.minLength ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            validationRules: {
                              ...field.validationRules,
                              minLength: e.target.value ? Number(e.target.value) : null,
                            },
                          })
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                      />
                      <span>Max Length:</span>
                      <input
                        type="number"
                        min={1}
                        value={field.validationRules?.maxLength ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            validationRules: {
                              ...field.validationRules,
                              maxLength: e.target.value ? Number(e.target.value) : null,
                            },
                          })
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                      />
                    </div>
                  )}

                  {field.fieldType === 'Number' && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Min:</span>
                      <input
                        type="number"
                        value={field.validationRules?.min ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            validationRules: {
                              ...field.validationRules,
                              min: e.target.value !== '' ? Number(e.target.value) : null,
                            },
                          })
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                      />
                      <span>Max:</span>
                      <input
                        type="number"
                        value={field.validationRules?.max ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            validationRules: {
                              ...field.validationRules,
                              max: e.target.value !== '' ? Number(e.target.value) : null,
                            },
                          })
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                      />
                    </div>
                  )}
                </div>

                {needsOptions && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Options</span>
                      <button
                        type="button"
                        onClick={() => updateField(idx, { options: [...field.options, `Option ${field.options.length + 1}`] })}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        + Add Option
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {field.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex gap-1.5">
                          <input
                            value={opt}
                            onChange={(e) => {
                              const next = [...field.options];
                              next[optIdx] = e.target.value;
                              updateField(idx, { options: next });
                            }}
                            className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(idx, { options: field.options.filter((_, i) => i !== optIdx) })
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            aria-label="Remove option"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
