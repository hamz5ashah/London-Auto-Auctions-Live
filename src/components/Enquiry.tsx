import { useState, type FormEvent } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { dateLabel, lotTitle, londonNow } from '../utils/catalogue';
import { demo } from '../services/store';
import type { Vehicle } from '../types/cms';
export function Enquiry({ v, view = false }: { v?: Vehicle; view?: boolean }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [receipt, setReceipt] = useState('');
  const choices =
    v?.viewingSlots?.filter((t) => t > londonNow() && (!v.auctionAt || v.auctionAt > t)).sort() || [];
  const booking = view && choices.length > 0;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (demo || v?.isSample || busy) return;
    const f = new FormData(e.currentTarget),
      get = (key: string) => String(f.get(key) || '').trim();
    if (get('fullName').length < 2 || get('message').length < 5) {
      setError('Please enter your name and a message of at least five characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { submitVehicleEnquiry } = await import('../services/cmsFirebase');
      const id = await submitVehicleEnquiry({
        vehicleId: v?.id || 'general',
        vrm: v?.vrm || 'GENERAL',
        vehicleTitle: v ? lotTitle(v) : 'General enquiry',
        fullName: get('fullName'),
        email: get('email'),
        phone: get('phone'),
        message: get('message'),
        website: get('website'),
        appointment: get('appointment'),
      });
      setReceipt(id);
    } catch {
      setError(
        'Your request could not be confirmed. Refresh to check availability or contact the team directly.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (receipt)
    return (
      <section role="status" className="success">
        <Check />
        <h3>Request received</h3>
        <p>
          Reference {receipt}.{' '}
          {view
            ? 'Wait for the team to confirm your appointment before travelling.'
            : 'The team will reply by email.'}
        </p>
      </section>
    );
  return (
    <form className="stack" onSubmit={submit}>
      {v && (
        <p>
          {v.lotNumber} · {lotTitle(v)} · {v.location}
        </p>
      )}
      {booking && (
        <label>
          Viewing time · London
          <select name="appointment" required defaultValue="">
            <option value="" disabled>
              Select a time
            </option>
            {choices.map((t) => (
              <option key={t} value={t}>
                {dateLabel(t)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Full name
        <input name="fullName" required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label>
        Email address
        <input name="email" type="email" required maxLength={160} autoComplete="email" />
      </label>
      <label>
        Phone (optional)
        <input name="phone" type="tel" maxLength={32} autoComplete="tel" />
      </label>
      <input hidden tabIndex={-1} name="website" autoComplete="off" />
      <label>
        Message
        <textarea
          name="message"
          required
          rows={3}
          minLength={5}
          maxLength={1200}
          defaultValue={
            view
              ? booking
                ? 'Please confirm this viewing time.'
                : 'Please contact me to arrange a viewing.'
              : ''
          }
        />
      </label>
      <p className="fine">
        We use your details to respond to this request. <a href="/privacy">Privacy policy</a>
      </p>
      {error && <p role="alert">{error}</p>}
      {demo ? (
        <p>Enquiries are disabled for sample stock.</p>
      ) : (
        <button className="btn" disabled={busy}>
          {busy ? 'Sending…' : view ? 'Request viewing' : 'Send enquiry'} <ArrowRight />
        </button>
      )}
    </form>
  );
}
