import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { eventApi } from '../api/event.api';
import { EventForm } from '../components/events/EventForm';
import { useToast } from '../context/ToastContext';
import type { CreateEventPayload } from '../types';
import { extractApiErrorMessage } from '../utils/format';

export const AddEventPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (values: CreateEventPayload) => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await eventApi.create(values);
      showToast(`Event "${created.name}" created!`, 'success');
      navigate('/admin/events');
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to create event');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Manage Events
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
        <p className="text-sm text-slate-500">Add an upcoming event with a unique event code</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <EventForm submitLabel="Create Event" isSubmitting={submitting} onSubmit={handleCreate} />
    </div>
  );
};
