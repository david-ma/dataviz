import { describe, expect, test } from 'bun:test'
import { parsePosition, sequence, validateModel } from '../public/dataviz/sec61a/residues.js'
const codes = Object.fromEntries('ALA:A ARG:R ASN:N ASP:D CYS:C GLN:Q GLU:E GLY:G HIS:H ILE:I LEU:L LYS:K MET:M PHE:F PRO:P SER:S THR:T TRP:W TYR:Y VAL:V'.split(' ').map(pair => pair.split(':').reverse()))
const pdb = [...sequence].map((aa, i) => `ATOM  ${String(i + 1).padStart(5)}  CA  ${codes[aa]} A${String(i + 1).padStart(4)}       0.000   0.000   0.000  1.00 80.00           C`).join('\n')
describe('SEC61A reference positions', () => {
  test('accepts first and last reference residues', () => {
    expect(sequence.length).toBe(476)
    expect(parsePosition('1')).toBe(1)
    expect(parsePosition('476')).toBe(476)
    expect(() => validateModel(pdb)).not.toThrow()
  })
  test('rejects invalid and fractional positions', () => {
    for (const value of ['', '0', '477', '-1', '1.5', '1e2', '80abc']) expect(() => parsePosition(value)).toThrow()
  })
  test('rejects missing coordinates, wrong chains, substitutions and insertion codes', () => {
    expect(() => validateModel(pdb.split('\n').slice(1).join('\n'))).toThrow()
    expect(() => validateModel(pdb.replaceAll(' A', ' B'))).toThrow()
    expect(() => validateModel(pdb.replace('MET', 'ALA'))).toThrow()
    const lines = pdb.split('\n')
    lines[0] = lines[0].slice(0, 26) + 'A' + lines[0].slice(27)
    expect(() => validateModel(lines.join('\n'))).toThrow()
  })
})

describe('Bundled SWISS-MODEL coordinates', () => {
  test('all 463 numbered residues match human SEC61A1 on chain C', async () => {
    const pdb = await Bun.file(new URL('../public/dataviz/sec61a/SEC61A1-swissmodel-8do2.pdb', import.meta.url)).text()
    expect(validateModel(pdb, 'C', { first: 6, last: 468 })).toEqual({ chain: 'C', first: 6, last: 468 })
    expect(() => validateModel(pdb)).toThrow()
    expect(() => validateModel(pdb, 'C', { first: 1, last: 476 })).toThrow()
    expect(() => validateModel(pdb.replaceAll('LEU C   6', 'ALA C   6'), 'C', { first: 6, last: 468 })).toThrow()
  })
})
