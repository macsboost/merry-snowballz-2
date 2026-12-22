#!/usr/bin/env node
// Build preview.zip and game.zip for a schema 3 cabinet and write their sizes
// and digests into tilt.json. Node 22 or newer, no dependencies.
//   node pack.mjs <project>            pack <project>/src and <project>/preview
//   node pack.mjs <project> --check    verify tilt.json against the two archives
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, sep, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateRawSync, crc32 } from 'node:zlib'
import { createHash } from 'node:crypto'
import { checkGalleryPreview, parseManifest, checkPreview, checkGame, checkPack } from './manifest.mjs'
import { list, safePath } from './zip.mjs'
import { inspectGlb } from './glb.mjs'

function walk(dir, base = dir) {
  return readdirSync(dir).sort().flatMap(name => {
    const path = join(dir, name)
    if (name.startsWith('.')) return []
    return statSync(path).isDirectory() ? walk(path, base) : [relative(base, path).split(sep).join('/')]
  })
}

// Deterministic archive: sorted names, fixed timestamp, so the same sources
// always give the same digest.
export function zip(files) {
  const parts = [], directory = []
  let offset = 0
  for (const [name, data] of files) {
    if (!safePath(name)) throw new Error('Unsafe file name ' + name)
    const label = Buffer.from(name, 'utf8')
    const packed = deflateRawSync(data, { level: 9 })
    const stored = packed.length >= data.length
    const body = stored ? data : packed
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6)
    head.writeUInt16LE(stored ? 0 : 8, 8); head.writeUInt16LE(0, 10); head.writeUInt16LE(0x21, 12)
    head.writeUInt32LE(crc32(data), 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(data.length, 22)
    head.writeUInt16LE(label.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6)
    head.copy(entry, 8, 6, 30)
    entry.writeUInt32LE(offset, 42)
    parts.push(head, label, body)
    directory.push(entry, label)
    offset += 30 + label.length + body.length
  }
  const size = directory.reduce((n, b) => n + b.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(size, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, ...directory, end])
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex')

export function pack(project, { checkOnly = false } = {}) {
  const path = join(project, 'tilt.json')
  const source = JSON.parse(readFileSync(path, 'utf8'))
  const names = { preview: source.preview?.file ?? 'preview.zip', game: source.game?.file ?? 'game.zip' }
  const built = {}
  for (const kind of ['preview', 'game']) {
    const bytes = checkOnly
      ? readFileSync(join(project, names[kind]))
      : zip(walk(join(project, kind === 'game' ? 'src' : 'preview')).map(name => {
        const data = readFileSync(join(project, kind === 'game' ? 'src' : 'preview', name))
        // Models are checked as they are packed: self-contained and within the detail limits.
        if (kind === 'preview' && name.endsWith('.glb')) inspectGlb(new Uint8Array(data), name)
        return [name, data]
      }))
    built[kind] = { bytes, stamp: { file: names[kind], bytes: bytes.length, sha256: digest(bytes) } }
  }
  const next = { ...source, preview: built.preview.stamp, game: { ...built.game.stamp, entry: source.game?.entry ?? 'index.html' } }
  // An attract clip is committed as it is. Only its size and digest are stamped.
  const clip = source.attract?.file ?? ['attract.mp4', 'attract.webm'].find(name => existsSync(join(project, name)))
  if (clip) {
    if (!existsSync(join(project, clip))) throw new Error('tilt.json lists ' + clip + ' but the file is missing.')
    const bytes = readFileSync(join(project, clip))
    next.attract = { file: clip, bytes: bytes.length, sha256: digest(bytes) }
  }
  // Asset packs: each folder packs/<name>/ becomes pack-<name>.zip, at most 50 MiB.
  // A pack keeps its "when" from tilt.json; a new folder starts as "start".
  const folders = existsSync(join(project, 'packs')) ? readdirSync(join(project, 'packs')).filter(n => !n.startsWith('.') && statSync(join(project, 'packs', n)).isDirectory()).sort() : []
  const listed = Array.isArray(source.packs) ? source.packs : []
  const order = [...listed.map(p => p?.name).filter(n => typeof n === 'string'), ...folders.filter(n => !listed.some(p => p?.name === n))]
  const packs = []
  for (const name of order) {
    const before = listed.find(p => p?.name === name) ?? {}, fileName = before.file ?? 'pack-' + name + '.zip'
    let bytes
    if (checkOnly) {
      if (!existsSync(join(project, fileName))) throw new Error('tilt.json lists ' + fileName + ' but the file is missing.')
      bytes = readFileSync(join(project, fileName))
    } else {
      if (!folders.includes(name)) throw new Error('tilt.json lists the ' + name + ' pack but packs/' + name + '/ is missing.')
      const dir = join(project, 'packs', name)
      bytes = zip(walk(dir).map(file => ['packs/' + name + '/' + file, readFileSync(join(dir, file))]))
    }
    if (bytes.length > 50 * 1024 * 1024) throw new Error(fileName + ' is ' + (bytes.length / 1048576).toFixed(1) + ' MiB. Each archive may be at most 50 MiB: split packs/' + name + '/ into more packs.')
    packs.push({ bytes, stamp: { name, file: fileName, bytes: bytes.length, sha256: digest(bytes), ...(before.when ? { when: before.when } : {}) } })
  }
  if (packs.length) next.packs = packs.map(p => p.stamp); else delete next.packs
  const manifest = parseManifest(next)
  checkGalleryPreview(manifest)
  checkPreview(list(built.preview.bytes), manifest)
  checkGame(list(built.game.bytes), manifest)
  for (const [i, p] of packs.entries()) checkPack(list(p.bytes), manifest.packs[i])
  if (checkOnly) {
    for (const kind of ['preview', 'game']) for (const key of ['bytes', 'sha256'])
      if (source[kind]?.[key] !== built[kind].stamp[key]) throw new Error('tilt.json ' + kind + '.' + key + ' does not match ' + names[kind] + '. Run the packer again.')
    for (const key of ['bytes', 'sha256'])
      if (next.attract && source.attract?.[key] !== next.attract[key]) throw new Error('tilt.json attract.' + key + ' does not match ' + next.attract.file + '. Run the packer again.')
    for (const p of packs) for (const key of ['bytes', 'sha256'])
      if (listed.find(q => q?.name === p.stamp.name)?.[key] !== p.stamp[key]) throw new Error('tilt.json packs ' + p.stamp.name + ' ' + key + ' does not match ' + p.stamp.file + '. Run the packer again.')
  } else {
    writeFileSync(join(project, names.preview), built.preview.bytes)
    writeFileSync(join(project, names.game), built.game.bytes)
    for (const p of packs) writeFileSync(join(project, p.stamp.file), p.bytes)
    writeFileSync(path, JSON.stringify(next, null, 2) + '\n')
  }
  return manifest
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const project = args.find(a => !a.startsWith('--'))
  if (!project || args.some(a => a.startsWith('--') && a !== '--check')) {
    console.error('Usage: node pack.mjs <project> [--check]')
    process.exit(2)
  }
  try {
    const m = pack(project, { checkOnly: args.includes('--check') })
    console.log((args.includes('--check') ? 'Verified ' : 'Packed ') + m.name + ' ' + m.version +
      ' · preview ' + m.preview.bytes.toLocaleString('en-US') + ' bytes · game ' + m.game.bytes.toLocaleString('en-US') + ' bytes' +
      (m.packs ? ' · ' + m.packs.length + ' packs ' + m.packs.reduce((n, p) => n + p.bytes, 0).toLocaleString('en-US') + ' bytes' : ''))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
