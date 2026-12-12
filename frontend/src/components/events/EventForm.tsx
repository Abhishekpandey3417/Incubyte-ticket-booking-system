import React, { useState } from 'react';
import type { CreateEventPayload } from '../../types';

interface EventFormProps {
  initialValues?: Partial<CreateEventPayload>;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (values: CreateEventPayload) => Promise<void>;
}

export const EventForm: React.FC<EventFormProps> = ({
  initialValues,
  submitLabel,
  isSubmitting,
  onSubmit
}) => {
  const [eventCode, setEventCode] = useState(initialValues?.eventCode ?? '');
  const [name, setName] = useState(initialValues?.name ?? '');
  const [venue, setVenue] = useState(initialValues?.venue ?? '');
  const [category, setCategory] = useState(initialValues?.category ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [eventDate, setEventDate] = useState(initialValues?.eventDate ?? '');
  const [ticketPrice, setTicketPrice] = useState(
    initialValues?.ticketPrice !== undefined ? String(initialValues.ticketPrice) : ''
  );
  const [totalSeats, setTotalSeats] = useState(
    initialValues?.totalSeats !== undefined ? String(initialValues.totalSeats) : ''
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(totalSeats);

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !category.trim()) {
      setFormError('Please fill in all required fields.');
      return;
    }
    if (description.trim().length < 5) {
      setFormError('Description must be at least 5 characters.');
      return;
    }
    if (!eventDate) {
      setFormError('Event date and time are required.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setFormError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setFormError('Total seats must be a positive integer.');
      return;
    }

    await onSubmit({
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      description: description.trim(),
      eventDate: new Date(eventDate).toISOString(),
      ticketPrice: parsedPrice,
      totalSeats: parsedSeats
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {formError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="eventCode" className="block text-sm font-medium text-slate-700 mb-1">
            Event Code
          </label>
          <input
            id="eventCode"
            type="text"
            required
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="EVT-2026-001"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-slate-700 mb-1">
            Category
          </label>
          <input
            id="category"
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Technology, Music, Workshop"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
            Event Name
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Software Craftsmanship Summit"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="venue" className="block text-sm font-medium text-slate-700 mb-1">
            Venue
          </label>
          <input
            id="venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Convention Center"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="eventDate" className="block text-sm font-medium text-slate-700 mb-1">
            Event Date & Time
          </label>
          <input
            id="eventDate"
            type="datetime-local"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="ticketPrice" className="block text-sm font-medium text-slate-700 mb-1">
            Ticket Price ($)
          </label>
          <input
            id="ticketPrice"
            type="number"
            min="0"
            step="0.01"
            required
            value={ticketPrice}
            onChange={(e) => setTicketPrice(e.target.value)}
            placeholder="49.99"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="totalSeats" className="block text-sm font-medium text-slate-700 mb-1">
            Total Seats
          </label>
          <input
            id="totalSeats"
            type="number"
            min="1"
            step="1"
            required
            value={totalSeats}
            onChange={(e) => setTotalSeats(e.target.value)}
            placeholder="100"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what attendees can expect..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
