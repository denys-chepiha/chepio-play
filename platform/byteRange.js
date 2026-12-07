// A single HTTP byte range as used by native media playback.
export function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header)
  if (!match || !size || (!match[1] && !match[2])) return null
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]),size-1) : size-1
  return start <= end && start < size ? {start,end} : null
}
