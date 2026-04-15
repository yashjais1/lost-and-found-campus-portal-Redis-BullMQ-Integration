import { FormEvent, useEffect, useState } from 'react';
import { InfoRow } from '../../components/InfoRow';
import { PageIntro } from '../../components/PageIntro';
import { StatusBadge } from '../../components/StatusBadge';
import { getErrorMessage, slotApi } from '../../lib/api';
import { formatDateTime, toDateTimeLocalValue } from '../../lib/format';
import type { PickupSlot } from '../../types';

export function AdminSlotsPage() {
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [form, setForm] = useState({
    startTime: toDateTimeLocalValue(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()),
    endTime: toDateTimeLocalValue(new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString()),
    capacity: '1',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadSlots() {
    setLoading(true);
    setError('');

    try {
      const slotData = await slotApi.list();
      setSlots(slotData);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSlots();
  }, []);

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await slotApi.create({
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        capacity: Number(form.capacity),
      });

      await loadSlots();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <PageIntro
        eyebrow="Slot Management"
        title="Create and monitor pickup availability"
        description="Slots represent reusable pickup capacity. Admin claim review uses these records after a claim has already been approved."
      />

      <div className="split-layout">
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Start Time
              <input
                type="datetime-local"
                value={form.startTime}
                onChange={(event) => updateField('startTime', event.target.value)}
                required
              />
            </label>
            <label>
              End Time
              <input
                type="datetime-local"
                value={form.endTime}
                onChange={(event) => updateField('endTime', event.target.value)}
                required
              />
            </label>
            <label>
              Capacity
              <input
                type="number"
                min="1"
                value={form.capacity}
                onChange={(event) => updateField('capacity', event.target.value)}
                required
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Slot'}
            </button>
          </div>
        </form>

        <div className="stack-layout">
          {loading ? <div className="state-panel"><p>Loading slots...</p></div> : null}
          {error ? <p className="error-text">{error}</p> : null}
          {!loading && slots.length === 0 ? <div className="state-panel"><p className="empty-state-note">No slots created yet.</p></div> : null}

          <div className="list-grid">
            {slots.map((slot) => (
              <div key={slot.id} className="card">
                <div className="card-title-row">
                  <div>
                    <h2>{formatDateTime(slot.startTime)}</h2>
                    <p className="card-subtitle">{slot.campus?.name || 'Campus pickup desk'}</p>
                  </div>
                  <StatusBadge status={slot.status} />
                </div>
                <div className="info-grid">
                  <InfoRow label="End Time" value={formatDateTime(slot.endTime)} />
                  <InfoRow label="Capacity" value={slot.capacity} />
                  <InfoRow label="Booked" value={slot.bookedCount} />
                  <InfoRow label="Remaining" value={Math.max(slot.capacity - slot.bookedCount, 0)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
