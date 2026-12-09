'use client';

import { useEffect, useState } from 'react';
import { buildCampaignEmail, CAMPAIGN_LOOKS, type Campaign, type CampaignLook } from '@/lib/email/marketing';

const START: Campaign = {
  look: 'christmas',
  subject: 'A little something for your next explorer',
  heading: 'A new offer from the field.',
  message: 'Write your offer here.\n\nSay what it is and when it ends.',
  buttonLabel: 'Shop the microscope',
  buttonUrl: 'https://microscope-pi.vercel.app/checkout',
};

const FIELDS: [Exclude<keyof Campaign, 'look'>, string][] = [
  ['subject', 'Subject'],
  ['heading', 'Headline'],
  ['message', 'Message (blank line = new paragraph)'],
  ['buttonLabel', 'Button text'],
  ['buttonUrl', 'Button link'],
];

const INPUT =
  'admin-focus mt-1 w-full rounded-lg border border-ink/15 bg-paper-raised p-2.5 text-sm text-ink focus:border-ink/40 focus:outline-none';

export default function CampaignComposer() {
  const [campaign, setCampaign] = useState(START);
  const [subscribers, setSubscribers] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    fetch('/api/admin/marketing')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setSubscribers(data?.subscribers ?? null))
      .catch(() => setSubscribers(null));
  }, []);

  async function send(test: boolean) {
    if (!test && !window.confirm(`Send "${campaign.subject}" to ${subscribers} people? This cannot be undone.`)) return;
    setBusy(true);
    setStatus('Sending…');
    try {
      const res = await fetch('/api/admin/marketing', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...campaign, test }),
      });
      const data = await res.json();
      setStatus(res.ok ? `Sent ${data.sent}, failed ${data.failed}.` : data.error.message);
    } catch {
      setStatus('Could not reach the server. Check the SendGrid log before sending again.');
    }
    setBusy(false);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <article className="admin-card grid gap-3 p-5 sm:p-6">
        <label className="block">
          <span className="ledger-label">Look</span>
          <select
            value={campaign.look}
            onChange={(e) => setCampaign({ ...campaign, look: e.target.value as CampaignLook })}
            className={INPUT}
          >
            {Object.entries(CAMPAIGN_LOOKS).map(([key, look]) => (
              <option key={key} value={key}>
                {look.label}
              </option>
            ))}
          </select>
        </label>
        {FIELDS.map(([key, label]) => (
          <label key={key} className="block">
            <span className="ledger-label">{label}</span>
            {key === 'message' ? (
              <textarea
                rows={7}
                maxLength={3000}
                value={campaign[key]}
                onChange={(e) => setCampaign({ ...campaign, [key]: e.target.value })}
                className={INPUT}
              />
            ) : (
              <input
                value={campaign[key]}
                onChange={(e) => setCampaign({ ...campaign, [key]: e.target.value })}
                className={INPUT}
              />
            )}
          </label>
        ))}
        <button
          type="button"
          onClick={() => send(true)}
          disabled={busy}
          className="admin-focus rounded-lg border border-ink/20 px-4 py-2 text-sm text-ink/70 disabled:opacity-40"
        >
          Send test to me
        </button>
        <button
          type="button"
          onClick={() => send(false)}
          disabled={busy || !subscribers}
          className="admin-focus rounded-lg bg-cinnabar px-4 py-2 text-sm font-medium text-paper-bone disabled:opacity-40"
        >
          Send to {subscribers ?? '…'} subscribers
        </button>
        <p role="status" className="text-sm text-ink/60">
          {status}
        </p>
      </article>
      <iframe
        title="Email preview"
        sandbox=""
        srcDoc={buildCampaignEmail(campaign, '#', '#').html}
        className="h-[760px] w-full rounded-lg border border-ink/15 bg-white"
      />
    </div>
  );
}
