// Cliente HTTP reutilizable con fetch (Clase 11)
export class HttpError extends Error {
  constructor(status, data) {
    super(data?.reason ?? data?.message ?? `HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
    this.data = data;
  }
}

export async function http(url, { method = 'GET', body, headers, ...rest } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body && !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
    ...rest,
  });

  // fetch NO lanza error con 404 / 500: siempre se revisa res.ok
  if (!res.ok) throw new HttpError(res.status, await res.json().catch(() => null));
  return res.status === 204 ? null : res.json();
}
