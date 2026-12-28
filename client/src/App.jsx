import { useEffect, useState } from 'react';

async function api(path, method = 'GET', body) {
  const res = await fetch(`/api/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server');
  return data;
}

const time = (d) => new Date(d).toLocaleString();

export default function App() {
  const [data, setData] = useState({ services: [], deployments: [], incidents: [] });
  const [error, setError] = useState('');

  async function load() {
    const [services, deployments, incidents] = await Promise.all(
      ['services', 'deployments', 'incidents'].map((p) => api(p)),
    );
    setData({ services, deployments, incidents });
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function send(path, method, body) {
    try {
      setError('');
      await api(path, method, body);
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  const submit = (path) => async (e) => {
    e.preventDefault();
    const form = e.target;
    //if (await send(path, 'POST', Object.fromEntries(new FormData(form)))) form.reset();
    if (await send(path, 'POST', Object.fromEntries(new FormData(form)))) form.reset();
  };

  const serviceSelect = (
    <select name="service" required defaultValue="">
      <option value="" disabled>Choose service</option>
      {data.services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
    </select>
  );

  const resolved = data.incidents.filter((i) => i.resolvedAt);
  const avg = resolved.length
    ? Math.round(resolved.reduce((t, i) => t + new Date(i.resolvedAt) - new Date(i.startedAt), 0) / resolved.length / 60000)
    : null;

  return (
    <main>
      <h1>DeployTrace</h1>
      <p>See what changed before something broke.</p>
      <p><strong>{data.incidents.length - resolved.length}</strong> unresolved incidents. Average resolution: {avg === null ? 'no data yet' : `${avg} min`}.</p>
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={submit('services')}>
        <h2>Add service</h2>
        <input name="name" placeholder="Payment API" required maxLength={100} />
        <button>Add service</button>
      </form>
      <form onSubmit={submit('deployments')}>
        <h2>Record deployment</h2>
        {serviceSelect}
        <input name="version" placeholder="v2.3" required maxLength={100} />
        <input type="datetime-local" name="deployedAt" aria-label="Deployment time" required />
        <button>Record deployment</button>
      </form>
      <form onSubmit={submit('incidents')}>
        <h2>Raise incident</h2>
        {serviceSelect}
        <input name="title" placeholder="Payments failing" required maxLength={100} />
        <select name="severity" defaultValue="medium">
          <option>low</option><option>medium</option><option>high</option>
        </select>
        <button>Raise incident</button>
      </form>

      <h2>Incidents</h2>
      {data.incidents.length === 0 && <p>No incidents yet.</p>}
      {data.incidents.map((i) => (
        <article key={i._id} className={i.severity}>
          <h3>{i.title}</h3>
          <p>{i.service.name}, {i.severity} severity, started {time(i.startedAt)}</p>
          <select aria-label="Status" value={i.status} onChange={(e) => send(`incidents/${i._id}`, 'PATCH', { status: e.target.value })}>
            <option>open</option><option>investigating</option><option>resolved</option>
          </select>
          <p>Possible causes: {i.possibleCauses.map((d) => `${d.version} (${time(d.deployedAt)})`).join(', ') || 'no deployments in the previous 24 hours'}</p>
        </article>
      ))}

      <h2>Deployments</h2>
      <ul>
        {data.deployments.map((d) => <li key={d._id}>{d.service.name} {d.version}, {time(d.deployedAt)}</li>)}
      </ul>
    </main>
  );
}