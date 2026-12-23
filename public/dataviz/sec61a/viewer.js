import { sequence, parsePosition, validateModel } from './residues.js'
const $ = id => document.getElementById(id)
let viewer
let ready = false
let selectedPosition = null
let model = { chain: 'C', first: 6, last: 468 }
const positionInput = $('position')
const requested = new URLSearchParams(location.search).get('position')
if (requested !== null) {
  try { positionInput.value = String(parsePosition(requested)) } catch { positionInput.value = '80' }
}
const moduleReady = new Promise((resolve, reject) => {
  window.require(['/vendor/jolecule/jolecule.js'], resolve, reject)
})
function highlight() {
  const position = parsePosition(positionInput.value)
  const residue = viewer.soup.findFirstResidue(model.chain, position)
  if (!residue) throw new Error(`Position ${position} has no coordinates in this model (coverage ${model.first}–${model.last}). ${selectedPosition === null ? 'Choose a position within that range.' : 'The previous selection is unchanged.'}`)
  viewer.controller.clearSelectedResidues()
  viewer.controller.clearSidechainResidues()
  viewer.soupView.currentView.labels = []
  viewer.controller.selectResidue(residue.iRes, true)
  viewer.soupView.currentView.selected = [residue.iRes]
  viewer.soupView.currentView.sidechains = [residue.iRes]
  viewer.soup.setSidechainOfResidues([residue.iRes], true)
  viewer.soupView.isUpdateSidechain = true
  viewer.controller.makeAtomLabel(residue.iAtom, `SEC61A1 ${sequence[position - 1]}${position}`)
  viewer.controller.setTargetViewByIAtom(residue.iAtom)
  const before = sequence.slice(Math.max(0, position - 11), position - 1)
  const after = sequence.slice(position, position + 10)
  $('context').replaceChildren(document.createTextNode(`${Math.max(1, position - 10)}  ${before}`))
  const mark = document.createElement('mark')
  mark.textContent = sequence[position - 1]
  $('context').append(mark, document.createTextNode(`${after}  ${Math.min(476, position + 10)}`))
  $('status').textContent = `Selected ${sequence[position - 1]}${position} · chain ${model.chain} · human SEC61A1. This marks a location; it does not model an amino-acid substitution.`
  $('share').disabled = false
  selectedPosition = position
  parent.postMessage({ type: 'sec61a-position', position }, location.origin)
}
async function loadModel(pdb, modelInfo) {
  const validated = validateModel(pdb, modelInfo.chain, modelInfo)
  ready = false
  for (const id of ['highlight', 'overview', 'share']) $(id).disabled = true
  selectedPosition = null
  model = validated
  $('model-credit').textContent = model.chain === 'C'
    ? 'SWISS-MODEL prediction · chain C · coordinates for positions 6–468. Positions 1–5 and 469–476 are absent.'
    : 'Locally loaded SEC61A1 model · chain A · coordinates for positions 1–476.'
  const jolecule = await moduleReady
  if (viewer) viewer.clear()
  else viewer = jolecule.initEmbedJolecule({ divTag: '#protein', isEditable: false, isSequenceBar: false, isResidueSelector: false, isToolbarOn: false, backgroundColor: 0x111111 })
  await viewer.asyncAddDataServer({ version: 2, format: 'pdb', pdbId: 'SEC61A1', asyncGetData: async () => pdb, asyncGetViews: async () => [] })
  // Upstream calcMaxLength starts its extrema at zero, inflating translated models.
  const minimum = [Infinity, Infinity, Infinity]
  const maximum = [-Infinity, -Infinity, -Infinity]
  const atom = viewer.soup.getAtomProxy()
  for (let i = 0; i < viewer.soup.getAtomCount(); i++) {
    const { x, y, z } = atom.load(i).pos
    ;[x, y, z].forEach((value, axis) => {
      minimum[axis] = Math.min(minimum[axis], value)
      maximum[axis] = Math.max(maximum[axis], value)
    })
  }
  viewer.soup.maxLength = Math.max(...maximum.map((value, axis) => value - minimum[axis]))
  viewer.soupView.targetView = null
  viewer.soupView.setCurrentView(viewer.soupView.getZoomedOutViewOfCurrentView())
  ready = true
  for (const id of ['highlight', 'overview']) $(id).disabled = false
  try { highlight() } catch (error) { viewer.controller.zoomOut(); $('status').textContent = error.message }
}
function failed(error) {
  $('status').textContent = `${error.message} Open “Load a downloaded SEC61A1 model” below to select a PDB file.`
  $('load-help').open = true
}
$('position-form').addEventListener('submit', event => {
  event.preventDefault()
  if (ready) { try { highlight() } catch (error) { $('status').textContent = error.message } }
})
$('overview').addEventListener('click', () => viewer.controller.zoomOut())
$('model-file').addEventListener('change', async event => {
  const file = event.target.files[0]
  if (!file) return
  try {
    if (file.size > 5_000_000) throw new Error('Choose a PDB smaller than 5 MB.')
    $('status').textContent = 'Loading local model…'
    await loadModel(await file.text(), { chain: 'A', first: 1, last: 476 })
  } catch (error) { failed(error) }
})
$('share').addEventListener('click', async () => {
  const url = new URL('/blog/sec61a', location.origin)
  url.searchParams.set('position', String(selectedPosition))
  try { await navigator.clipboard.writeText(url.href); $('share-status').textContent = 'Position link copied.' }
  catch { $('share-status').textContent = url.href }
})
try {
  const response = await fetch('/dataviz/sec61a/SEC61A1-swissmodel-8do2.pdb', { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Model download failed (HTTP ' + response.status + ').')
  await loadModel(await response.text(), { chain: 'C', first: 6, last: 468 })
} catch (error) { failed(error) }
