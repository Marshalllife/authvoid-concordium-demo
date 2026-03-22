const ADJECTIVES = [
  'Swift', 'Silent', 'Void', 'Faceless', 'Private',
  'Cipher', 'Ghost', 'Anon', 'Stealth', 'Shadow',
  'Frost', 'Ember', 'Drift', 'Pulse', 'Flux', 'Nova',
]

const NOUNS = [
  'Cloud', 'Node', 'Signal', 'Key', 'Layer',
  'Mask', 'Trace', 'Void', 'Spark', 'Wave',
  'Core', 'Link', 'Byte', 'Gate', 'Orbit', 'Prism',
]

export function generateDisplayName(fingerprint: string): string {
  let hash = 0
  for (let i = 0; i < fingerprint.length; i++) {
    hash = ((hash << 5) - hash + fingerprint.charCodeAt(i)) | 0
  }

  const adjIndex = Math.abs(hash) % ADJECTIVES.length
  const nounIndex = Math.abs(hash >> 8) % NOUNS.length
  const num = Math.abs(hash >> 16) % 100

  return `${ADJECTIVES[adjIndex]}${NOUNS[nounIndex]}${num.toString().padStart(2, '0')}`
}
