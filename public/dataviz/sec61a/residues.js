export const sequence = 'MAIKFLEVIKPFCVILPEIQKPERKIQFKEKVLWTAITLFIFLVCCQIPLFGIMSSDSADPFYWMRVILASNRGTLMELGISPIVTSGLIMQLLAGAKIIEVGDTPKDRALFNGAQKLFGMIITIGQSIVYVMTGMYGDPSEMGAGICLLITIQLFVAGLIVLLLDELLQKGYGLGSGISLFIATNICETIVWKAFSPTTVNTGRGMEFEGAIIALFHLLATRTDKVRALREAFYRQNLPNLMNLIATIFVFAVVIYFQGFRVDLPIKSARYRGQYNTYPIKLFYTSNIPIILQSALVSNLYVISQMLSARFSGNLLVSLLGTWSDTSSGGPARAYPVGGLCYYLSPPESFGSVLEDPVHAVVYIVFMLGSCAFFSKTWIEVSGSSAKDVAKQLKEQQMVMRGHRETSMVHELNRYIPTAAAFGGLCIGALSVLADFLGAIGSGTGILLAVTIIYQYFEIFVKEQSEVGSMGALLF'
const codes = Object.fromEntries('ALA:A ARG:R ASN:N ASP:D CYS:C GLN:Q GLU:E GLY:G HIS:H ILE:I LEU:L LYS:K MET:M PHE:F PRO:P SER:S THR:T TRP:W TYR:Y VAL:V'.split(' ').map(pair => pair.split(':')))
export function parsePosition(value) {
  if (!/^\d+$/.test(String(value))) throw new Error('Enter a whole-number position from 1 to 476.')
  const position = Number(value)
  if (position < 1 || position > sequence.length) throw new Error('Enter a whole-number position from 1 to 476.')
  return position
}
// Validate numbered coordinates against the reference; partial models are explicit.
export function validateModel(pdb, chain = 'A', { first = 1, last = 476 } = {}) {
  const residues = new Map()
  for (const line of pdb.split(/\r?\n/)) {
    if (line.startsWith('ENDMDL')) break
    if (!line.startsWith('ATOM  ') || line.slice(12, 16).trim() !== 'CA' || line[21] !== chain) continue
    const number = Number(line.slice(22, 26))
    if (line[26]?.trim() || residues.has(number)) throw new Error('Ambiguous residue numbering in chain ' + chain + '.')
    residues.set(number, codes[line.slice(17, 20)])
  }
  if (residues.size !== last - first + 1 || [...residues].some(([n, aa]) => n < first || n > last || sequence[n - 1] !== aa)) {
    throw new Error('This file does not match human SEC61A1 (P61619), chain ' + chain + ', positions ' + first + '–' + last + '.')
  }
  return { chain, first, last }
}
