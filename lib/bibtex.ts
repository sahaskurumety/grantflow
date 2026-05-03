export interface BibEntry {
  type: string
  key: string
  title: string
  author: string | null
  year: number | null
  abstract: string | null
  venue: string | null
  doi: string | null
}

// ── Value readers ─────────────────────────────────────────────────────────────

function readBraced(src: string, at: number): { value: string; next: number } {
  let pos = at + 1  // skip opening {
  let depth = 1
  while (pos < src.length && depth > 0) {
    if (src[pos] === '{') depth++
    else if (src[pos] === '}') depth--
    pos++
  }
  return { value: src.slice(at + 1, pos - 1), next: pos }
}

function readQuoted(src: string, at: number): { value: string; next: number } {
  let pos = at + 1  // skip opening "
  while (pos < src.length && src[pos] !== '"') pos++
  return { value: src.slice(at + 1, pos), next: pos + 1 }
}

function readBare(src: string, at: number): { value: string; next: number } {
  let pos = at
  while (pos < src.length && src[pos] !== ',' && src[pos] !== '}') pos++
  return { value: src.slice(at, pos).trim(), next: pos }
}

// ── Strip BibTeX brace formatting from text ───────────────────────────────────

function stripBraces(s: string): string {
  return s.replace(/\{([^{}]*)\}/g, '$1').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}

// ── Parser ────────────────────────────────────────────────────────────────────

const SKIP_TYPES = new Set(['comment', 'preamble', 'string'])

export function parseBibTeX(source: string): BibEntry[] {
  const entries: BibEntry[] = []
  let pos = 0

  while (pos < source.length) {
    const atPos = source.indexOf('@', pos)
    if (atPos === -1) break
    pos = atPos + 1

    // Read entry type
    while (pos < source.length && /\s/.test(source[pos])) pos++
    const typeStart = pos
    while (pos < source.length && /\w/.test(source[pos])) pos++
    const type = source.slice(typeStart, pos).toLowerCase()

    // Find opening brace
    while (pos < source.length && source[pos] !== '{') pos++
    if (pos >= source.length) break
    pos++ // skip {

    if (SKIP_TYPES.has(type)) {
      let depth = 1
      while (pos < source.length && depth > 0) {
        if (source[pos] === '{') depth++
        else if (source[pos] === '}') depth--
        pos++
      }
      continue
    }

    // Read citation key
    while (pos < source.length && /\s/.test(source[pos])) pos++
    const keyStart = pos
    while (pos < source.length && source[pos] !== ',' && source[pos] !== '}' && !/\s/.test(source[pos])) pos++
    const key = source.slice(keyStart, pos).trim()

    // Skip to comma after key
    while (pos < source.length && source[pos] !== ',' && source[pos] !== '}') pos++
    if (pos < source.length && source[pos] === ',') pos++

    // Read fields
    const fields: Record<string, string> = {}

    while (pos < source.length) {
      while (pos < source.length && /[\s,]/.test(source[pos])) pos++
      if (pos >= source.length || source[pos] === '}') { pos++; break }

      // Field name
      const nameStart = pos
      while (pos < source.length && /\w/.test(source[pos])) pos++
      const name = source.slice(nameStart, pos).toLowerCase()
      if (!name) { pos++; continue }

      // Skip to =
      while (pos < source.length && source[pos] !== '=' && source[pos] !== '}') pos++
      if (pos >= source.length || source[pos] === '}') break
      pos++ // skip =

      // Skip whitespace
      while (pos < source.length && /\s/.test(source[pos])) pos++

      // Read value (handles concatenation with #)
      let fullValue = ''
      while (pos < source.length) {
        const ch = source[pos]
        let part: { value: string; next: number }
        if (ch === '{')      part = readBraced(source, pos)
        else if (ch === '"') part = readQuoted(source, pos)
        else                 part = readBare(source, pos)

        fullValue += part.value
        pos = part.next

        // Skip whitespace
        while (pos < source.length && /\s/.test(source[pos])) pos++
        // BibTeX concatenation operator
        if (pos < source.length && source[pos] === '#') {
          pos++
          while (pos < source.length && /\s/.test(source[pos])) pos++
          continue
        }
        break
      }

      fields[name] = fullValue.replace(/\s+/g, ' ').trim()
    }

    if (!fields.title) continue

    entries.push({
      type,
      key,
      title:    stripBraces(fields.title),
      author:   fields.author   ? stripBraces(fields.author)   : null,
      year:     fields.year     ? parseInt(fields.year, 10) || null : null,
      abstract: fields.abstract ? stripBraces(fields.abstract) : null,
      venue:    (fields.journal ?? fields.booktitle ?? fields.publisher)
                  ? stripBraces(fields.journal ?? fields.booktitle ?? fields.publisher ?? '')
                  : null,
      doi:      fields.doi ?? null,
    })
  }

  return entries
}
