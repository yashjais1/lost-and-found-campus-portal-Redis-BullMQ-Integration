import { FormEvent, useEffect, useState } from 'react';
import { InfoRow } from '../../components/InfoRow';
import { PageIntro } from '../../components/PageIntro';
import { StatusBadge } from '../../components/StatusBadge';
import { CategorySelect, LocationSelect } from '../../components/MetaSelects';
import { getErrorMessage, itemApi } from '../../lib/api';
import { formatDateTime, toDateTimeLocalValue } from '../../lib/format';
import type { ItemReport } from '../../types';

export function AdminItemsPage() {
  const [items, setItems] = useState<ItemReport[]>([]);
  const [form, setForm] = useState({
    title: '',
    categoryValue: '',
    color: '',
    brand: '',
    description: '',
    locationValue: '',
    dateFound: toDateTimeLocalValue(new Date().toISOString()),
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadItems() {
    setLoading(true);
    setError('');

    try {
      const itemData = await itemApi.list();
      setItems(itemData);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItems();
  }, []);

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const isObjectId = /^[a-f0-9]{24}$/.test(form.categoryValue);
      const isLocId = /^[a-f0-9]{24}$/.test(form.locationValue);

      await itemApi.create({
        title: form.title || undefined,
        description: form.description,
        color: form.color,
        brand: form.brand,
        dateFound: new Date(form.dateFound).toISOString(),
        ...(isObjectId ? { categoryId: form.categoryValue } : { category: form.categoryValue }),
        ...(isLocId ? { locationId: form.locationValue } : { location: form.locationValue }),
      });

      setForm({
        title: '',
        categoryValue: '',
        color: '',
        brand: '',
        description: '',
        locationValue: '',
        dateFound: toDateTimeLocalValue(new Date().toISOString()),
      });

      await loadItems();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <PageIntro
        eyebrow="Found Item Intake"
        title="Record physical custody of found items"
        description="Each intake entry becomes an ItemReport available to the matching worker. Clear location and description details improve later claim verification."
      />

      <div className="split-layout">
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="form-grid form-grid-two">
            <label>
              Title
              <input
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
              />
            </label>
            <label>
              Category <span style={{ color: 'var(--danger-text)' }}>*</span>
              <CategorySelect
                value={form.categoryValue}
                onChange={(v) => updateField('categoryValue', v)}
                required
              />
            </label>
            <label>
              Color
              <input
                value={form.color}
                onChange={(event) => updateField('color', event.target.value)}
              />
            </label>
            <label>
              Brand
              <input
                value={form.brand}
                onChange={(event) => updateField('brand', event.target.value)}
              />
            </label>
            <label className="field-full">
              Description
              <textarea
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
                required
              />
            </label>
            <label className="field-full">
              Location <span style={{ color: 'var(--danger-text)' }}>*</span>
              <LocationSelect
                value={form.locationValue}
                onChange={(v) => updateField('locationValue', v)}
                required
              />
            </label>
            <label className="field-full">
              Time
              <input
                type="datetime-local"
                value={form.dateFound}
                onChange={(event) => updateField('dateFound', event.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add Item'}
            </button>
          </div>
        </form>

        <div className="stack-layout">
          <div className="card">
            <div className="card-head">
              <div>
                <h2>Recorded Items</h2>
                <p className="card-subtitle">Review current custody status and recent intake entries.</p>
              </div>
            </div>
            {loading ? <p>Loading...</p> : null}
            {error ? <p className="error-text">{error}</p> : null}
            {items.length === 0 ? <div className="state-panel"><p className="empty-state-note">No items recorded yet.</p></div> : null}
            <div className="list-grid">
              {items.map((item) => (
                <div key={item.id} className="card">
                  <div className="card-title-row">
                    <div>
                      <h3>{item.title}</h3>
                      <p className="card-subtitle">{item.category?.name || 'Uncategorized item'}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="info-grid">
                    <InfoRow label="Location" value={item.location?.name || 'Not set'} />
                    <InfoRow label="Found Time" value={formatDateTime(item.dateFound)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
