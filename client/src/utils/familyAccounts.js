export function isFamilyId(value) {
  return Number.isSafeInteger(value) && value > 0
}

export function isFamilyCode(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{24}$/.test(value)
}

export function isFamilyPassword(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 4096
}

function validExpiry(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) &&
    Number.isFinite(Date.parse(value))
  )
}

function readRows(rows, pending) {
  if (
    !Array.isArray(rows) ||
    !rows.every(
      (row) =>
        isFamilyId(row?.id) &&
        ['guardian', 'child'].includes(row.role) &&
        typeof row.username === 'string' &&
        row.username.length > 0 &&
        row.username.length <= 150 &&
        (!pending || validExpiry(row.expiresAt)),
    ) ||
    new Set(rows.map((row) => row.id)).size !== rows.length
  ) {
    throw new Error('Invalid family relationships.')
  }
  return rows.map(({ id, role, username, expiresAt }) =>
    pending ? { id, role, username, expiresAt } : { id, role, username },
  )
}

export function readFamilyOverview(data) {
  if (
    typeof data?.enabled !== 'boolean' ||
    (data.openCode !== null &&
      (!isFamilyId(data.openCode?.id) || !validExpiry(data.openCode.expiresAt)))
  )
    throw new Error('Invalid family overview.')
  return {
    enabled: data.enabled,
    openCode:
      data.openCode === null
        ? null
        : { id: data.openCode.id, expiresAt: data.openCode.expiresAt },
    links: readRows(data.links, false),
    pending: readRows(data.pending, true),
  }
}

export function readFamilyCode(data) {
  if (!isFamilyCode(data?.code) || !validExpiry(data.expiresAt))
    throw new Error('Invalid family code.')
  return { code: data.code, expiresAt: data.expiresAt }
}

export function formatFamilyExpiry(value) {
  return new Intl.DateTimeFormat('sr-Latn-ME', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Podgorica',
  }).format(new Date(value))
}
