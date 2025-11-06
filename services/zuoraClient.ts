export async function pingZuora() {
    const r = await fetch('/api/zuora/ping');
    if (!r.ok) throw new Error('Ping failed');
    return r.json();
  }