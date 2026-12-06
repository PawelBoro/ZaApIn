// Small client for the public part of the API.

// The free Render instance sleeps and needs about a minute to wake up.
const TIMEOUT_MS = 70_000

async function getJson(path) {
  let response
  try {
    response = await fetch(path, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw new Error('Serwer nie odpowiedział w ciągu 70 sekund.')
    }
    throw new Error('Brak połączenia z serwerem.')
  }

  if (!response.ok) {
    // Errors come as Problem Details: { title, detail, status }.
    let problem = {}
    try {
      problem = await response.json()
    } catch {
      // Not JSON (e.g. a proxy error page) - use the status only.
    }
    const status = problem.status ?? response.status
    const text = problem.detail ?? problem.title ?? response.statusText
    throw new Error(`Błąd ${status}: ${text}`)
  }

  return response.json()
}

export function getSeries() {
  return getJson('/api/series')
}

// from/to are ISO strings (UTC, with Z); missing values mean no limit.
export function getMeasurements({ seriesIds, from, to } = {}) {
  const params = new URLSearchParams({ limit: '10000' })
  if (seriesIds?.length) params.set('series', seriesIds.join(','))
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return getJson(`/api/measurements?${params}`)
}
