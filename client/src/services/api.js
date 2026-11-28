export async function getHealthStatus() {
  const response = await fetch('/api/health/')

  if (!response.ok) {
    throw new Error('Unable to connect to the server')
  }

  return response.json()
}