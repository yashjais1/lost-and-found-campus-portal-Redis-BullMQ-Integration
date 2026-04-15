import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageIntro } from '../components/PageIntro';
import { CategorySelect, LocationSelect } from '../components/MetaSelects';
import { getErrorMessage, lostReportApi } from '../lib/api';
import { toDateTimeLocalValue } from '../lib/format';

type FieldErrors = Partial<Record<'category' | 'location' | 'description' | 'dateLost', string>>;

export function ReportLostItemPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    // categoryValue holds the DB id (from meta API) or the enum key (fallback)
    categoryValue: '',
    locationValue: '',
    color: '',
    brand: '',
    description: '',
    dateLost: toDateTimeLocalValue(new Date().toISOString()),
  });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function validateLocally(): boolean {
    const errors: FieldErrors = {};
    if (!form.categoryValue) errors.category = 'Please select a category for the lost item.';
    if (!form.locationValue) errors.location = 'Please select the VIT location where you last had it.';
    if (!form.description.trim()) errors.description = 'Description is required.';
    else if (form.description.trim().length < 5) errors.description = 'Description must be at least 5 characters.';
    if (!form.dateLost) errors.dateLost = 'Please select the date and time when you last saw the item.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError('');
    if (!validateLocally()) return;
    setLoading(true);

    try {
      // The value is a 24-char ObjectId (from meta API) or a category enum key (static fallback)
      const isObjectId = /^[a-f0-9]{24}$/.test(form.categoryValue);
      const isLocationId = /^[a-f0-9]{24}$/.test(form.locationValue);

      const report = await lostReportApi.create({
        color: form.color,
        brand: form.brand,
        description: form.description,
        dateLost: new Date(form.dateLost).toISOString(),
        ...(isObjectId
          ? { categoryId: form.categoryValue, category: undefined }
          : { category: form.categoryValue, categoryId: undefined }),
        ...(isLocationId
          ? { locationId: form.locationValue, location: undefined }
          : { location: form.locationValue, locationId: undefined }),
      });

      navigate(`/matches/${report.id}`);
    } catch (requestError) {
      setServerError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page narrow-page">
      <PageIntro
        eyebrow="Lost Report Intake"
        title="Describe the missing item clearly"
        description="The worker will compare category, color, brand, and description against found-item records. Detailed descriptions improve match quality."
      />
      <form className="form-card" onSubmit={handleSubmit} noValidate>
        <div className="form-grid form-grid-two">

          <label>
            Category <span style={{ color: 'var(--danger-text)' }}>*</span>
            <CategorySelect
              value={form.categoryValue}
              onChange={(v) => updateField('categoryValue', v)}
            />
            {fieldErrors.category
              ? <span className="field-error">{fieldErrors.category}</span>
              : <span className="field-hint">Select the broadest type that fits your item.</span>}
          </label>

          <label>
            Time Last Seen <span style={{ color: 'var(--danger-text)' }}>*</span>
            <input
              type="datetime-local"
              value={form.dateLost}
              onChange={(e) => updateField('dateLost', e.target.value)}
            />
            {fieldErrors.dateLost && <span className="field-error">{fieldErrors.dateLost}</span>}
          </label>

          <label>
            Color
            <input
              value={form.color}
              onChange={(e) => updateField('color', e.target.value)}
              placeholder="e.g. Navy Blue"
            />
          </label>

          <label>
            Brand
            <input
              value={form.brand}
              onChange={(e) => updateField('brand', e.target.value)}
              placeholder="e.g. Wildcraft"
            />
          </label>

          <label className="field-full">
            Last Seen Location <span style={{ color: 'var(--danger-text)' }}>*</span>
            <LocationSelect
              value={form.locationValue}
              onChange={(v) => updateField('locationValue', v)}
            />
            {fieldErrors.location && <span className="field-error">{fieldErrors.location}</span>}
          </label>

          <label className="field-full">
            Description <span style={{ color: 'var(--danger-text)' }}>*</span>
            <textarea
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Mention compartments, labels, scratches, contents, or anything an admin can verify later."
            />
            {fieldErrors.description
              ? <span className="field-error">{fieldErrors.description}</span>
              : <span className="field-hint">Be as specific as possible to improve match accuracy.</span>}
          </label>

        </div>

        <div className="form-actions">
          <button type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>

        {serverError && (
          <p className="error-text" style={{ whiteSpace: 'pre-wrap' }}>
            {serverError}
          </p>
        )}
      </form>
    </div>
  );
}
