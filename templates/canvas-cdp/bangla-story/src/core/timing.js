// Timing module: loads data/captions.json and provides duration and caption lookups.
export const T = { dur: 48.32, captions: [], style: 'folk', brand: 'VidCraft' };

export async function loadTiming() {
  const r = await fetch('data/captions.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('Failed to load data/captions.json');
  const d = await r.json();
  T.dur = d.duration || 48.32;
  T.captions = d.captions || [];
  T.style = d.style || 'folk';
  T.brand = d.brand || 'VidCraft';
  return T;
}
