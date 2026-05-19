import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';

import api from '../lib/api';

const emptyForm = {
  title: '',
  coach: '',
  category: 'Coaching',
  message: ''
};

export default function AdminPage() {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function updateField(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  }

  async function submitFeed(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await api.post('/feed', {
        title: form.title,
        coach: form.coach,
        category: form.category,
        message: form.message
      });

      setForm(emptyForm);
      setSuccess('Feed added');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to add feed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Head>
        <title>Add Feed</title>
      </Head>

      <main className="page narrow">
        <header className="topbar">
          <div>
            <h1>Add Feed</h1>
          </div>

          <Link href="/" className="button secondary">
            Home
          </Link>
        </header>

        <form className="formPanel" onSubmit={submitFeed}>
          <label>
            Title
            <input
              name="title"
              value={form.title}
              onChange={updateField}
              maxLength={120}
              required
              placeholder="Focus reminder"
            />
          </label>

          <label>
            Coach
            <input
              name="coach"
              value={form.coach}
              onChange={updateField}
              maxLength={80}
              required
              placeholder="Rakesh"
            />
          </label>

          <label>
            Category
            <select name="category" value={form.category} onChange={updateField}>
              <option value="Coaching">Coaching</option>
              <option value="Interview">Interview</option>
              <option value="Productivity">Productivity</option>
              <option value="Communication">Communication</option>
            </select>
          </label>

          <label>
            Message
            <textarea
              name="message"
              value={form.message}
              onChange={updateField}
              maxLength={700}
              required
              rows={6}
              placeholder="Write the coaching update..."
            />
          </label>

          {error && <p className="formError">{error}</p>}
          {success && <p className="formSuccess">{success}</p>}

          <button className="submitButton" type="submit" disabled={saving}>
            {saving ? 'Adding...' : 'Add Feed'}
          </button>
        </form>
      </main>
    </>
  );
}
