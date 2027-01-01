import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import type { SiteSettingsInput } from '../../types/cms';
import {
  uploadMediaImageToStorage,
  fetchSiteSettings,
  saveSiteSettings,
} from '../../services/cmsFirebase';
const sections: [string, [keyof SiteSettingsInput, string, number, boolean?][]][] = [
  [
    'Business identity',
    [
      ['companyName', 'Trading name', 100],
      ['companyNumber', 'Company number', 48],
      ['registeredOffice', 'Registered office', 240, true],
      ['tagline', 'Public introduction', 200, true],
    ],
  ],
  [
    'Contact and locations',
    [
      ['email', 'Enquiry email', 120],
      ['phone', 'Telephone', 40],
      ['addressEnfield', 'Viewing centre 1', 160],
      ['addressHeathrow', 'Viewing centre 2', 160],
      ['addressDartford', 'Viewing centre 3', 160],
      ['openingHours', 'Viewing hours', 120],
    ],
  ],
  [
    'Buying and policies',
    [
      ['biddingInfo', 'How to register and bid', 1500, true],
      ['defaultBuyersPremiumNote', 'Fee notice', 240, true],
      ['retention', 'Enquiry retention policy', 200, true],
      ['privacyText', 'Privacy policy · Markdown', 18000, true],
      ['termsText', 'Website terms · Markdown', 18000, true],
    ],
  ],
  [
    'Optional integrations',
    [
      ['adsenseClientId', 'AdSense publisher ID', 64],
      ['gaMeasurementId', 'Analytics measurement ID', 64],
    ],
  ],
];
export function AdminSettingsTab() {
  const site = useQuery({ queryKey: ['siteSettings'], queryFn: fetchSiteSettings });
  if (site.isError)
    return (
      <button className="btn" onClick={() => site.refetch()}>
        Reload settings
      </button>
    );
  if (!site.data) return <p>Loading settings…</p>;
  const { updatedAtMs, ...initial } = site.data;
  return <Editor initial={initial} />;
}
function Editor({ initial }: { initial: SiteSettingsInput }) {
  const [form, set] = useState(initial),
    [saving, busy] = useState(false),
    [notice, say] = useState('');
  const client = useQueryClient();
  const [pending, queue] = useState<Partial<Record<'heroImage' | 'brandIcon', File>>>({});
  const images = ['heroImage', 'brandIcon'] as const;
  return (
    <form
      className="settings"
      onSubmit={async (e) => {
        e.preventDefault();
        busy(true);
        say('');
        try {
          const updated = { ...form };
          for (const key of images) {
            const file = pending[key];
            if (file) updated[key] = (await uploadMediaImageToStorage('branding', file)).url;
          }
          await saveSiteSettings(updated);
          set(updated);
          queue({});
          document
            .querySelectorAll<HTMLInputElement>('.settings input[type=file]')
            .forEach((field) => (field.value = ''));
          await Promise.all(
            ['siteSettings', 'publicSite'].map((k) => client.invalidateQueries({ queryKey: [k] })),
          );
          say('Settings saved.');
        } catch {
          say('Unable to save. Check the fields and try again.');
        } finally {
          busy(false);
        }
      }}
    >
      <p>
        Optional contact and registration details stay hidden until supplied. Leave policy overrides
        blank to use the standard website copy.
      </p>
      <section className="paper">
        <h2>Catalogue images</h2>
        <div className="filterfields">
          {images.map((key) => (
            <div key={key}>
              <label>
                {key === 'brandIcon' ? 'Brand mark · square' : 'Cover photo · wide landscape'}
                <input
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  disabled={saving}
                  onChange={(e) => queue({ ...pending, [key]: e.target.files?.[0] })}
                />
              </label>
              {form[key] && (
                <div className="actions">
                  <img src={form[key]} width="75" alt="Current image" />
                  <button
                    className="textlink"
                    type="button"
                    disabled={saving}
                    onClick={() => set({ ...form, [key]: '' })}
                  >
                    Use default
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      {sections.map(([heading, items]) => (
        <section className="paper" key={heading}>
          <h2>{heading}</h2>
          <div className="filterfields">
            {items.map(([key, label, max, area]) => {
              const attrs = {
                value: form[key] || '',
                maxLength: max,
                required: ['companyName', 'tagline', 'defaultBuyersPremiumNote'].includes(key),
                minLength:
                  key === 'companyName'
                    ? 2
                    : ['tagline', 'defaultBuyersPremiumNote'].includes(key)
                      ? 4
                      : undefined,
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                  set({ ...form, [key]: e.target.value }),
              };
              return (
                <label key={key} className={area ? 'spanall' : ''}>
                  {label}
                  {area ? (
                    <textarea {...attrs} rows={max > 5000 ? 7 : 2} />
                  ) : (
                    <input {...attrs} type={key === 'email' ? 'email' : 'text'} />
                  )}
                </label>
              );
            })}
          </div>
        </section>
      ))}
      <div className="flexrow dock">
        <span role="status">{notice}</span>
        <button className="btn" disabled={saving}>
          <Save />
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
