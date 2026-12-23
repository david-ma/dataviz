const frame = document.getElementById('sec61a-viewer') as HTMLIFrameElement | null
if (frame) {
  const url = new URL(frame.src)
  const position = new URLSearchParams(location.search).get('position')
  if (position && /^\d+$/.test(position) && Number(position) >= 1 && Number(position) <= 476) {
    url.searchParams.set('position', position)
    frame.src = url.href
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'sec61a-position') return
    const position = event.data.position
    if (!Number.isInteger(position) || position < 1 || position > 476) return
    const url = new URL(location.href)
    url.searchParams.set('position', String(position))
    history.replaceState(null, '', url)
  })
}
export {}
