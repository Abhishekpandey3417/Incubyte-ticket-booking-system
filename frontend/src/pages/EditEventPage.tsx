import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { eventApi } from '../api/event.api';
import { EventForm } from '../components/events/EventForm';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import type { CreateEventPayload, EventItem } from '../types';
import { extractApiErrorMessage, toDateTimeLocalValue } from '../utils/format';

export const EditEventPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await eventApi.getById(id);
        setEvent(data);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Failed to load event'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleUpdate = async (values: CreateEventPayload) => {
    if (!id) return;
    setError(null);
    setSubmitting(true);
    try {
      const updated = await eventApi.update(id, values);
      showToast(`Updated "${updated.name}"!`, 'success');
      navigate('/admin/events');
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to update event');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event..." />;

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error ?? 'Event not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Manage Events
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Edit Event</h1>
        <p className="text-sm text-slate-500">
          Code: <span className="font-mono">{event.eventCode}</span> • Booked seats:{' '}
          {event.totalSeats - event.availableSeats}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <EventForm
        submitLabel="Save Changes"
        isSubmitting={submitting}
        onSubmit={handleUpdate}
        initialValues={{
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          description: event.description,
          eventDate: toDateTimeLocalValue(event.eventDate),
          ticketPrice: Number(event.ticketPrice),
          totalSeats: event.totalSeats
        }}
      />
    </div>
  );
};
