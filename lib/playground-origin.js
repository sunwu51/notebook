export function getConfiguredPlaygroundOrigin() {
  const configured = process.env.NEXT_PUBLIC_UNKERNEL_PLAYGROUND_ORIGIN;
  if (!configured || configured === 'same-origin') return undefined;

  try {
    const url = new URL(configured);
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
}

export function sameOriginPortInstanceId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_.-]{1,48}$/.test(id) || /^\.+$/.test(id)) return id;
  if (id.length <= 42) return `ports-${id}`;

  const hash = [...id].reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return `ports-${id.slice(0, 33)}-${hash.toString(36)}`;
}
