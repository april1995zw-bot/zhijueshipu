import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

function crc32(buffer) {
  let crc = ~0
  for (let index = 0; index < buffer.length; index += 1) {
    crc ^= buffer[index]
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }
  return ~crc >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const name = Buffer.from(type)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([length, name, data, checksum])
}

function paint(x, y, size) {
  const cx = (size - 1) / 2
  const cy = (size - 1) / 2
  const dx = (x - cx) / (size / 2)
  const dy = (y - cy) / (size / 2)
  const radius = Math.hypot(dx, dy)
  const ring = radius > 0.46 && radius < 0.54
  const needle = Math.abs(dy) < 0.016 && dx > -0.4 && dx < 0.06
  const hub = radius < 0.04
  const tick = Math.abs(dx) < 0.012 && dy < -0.54 && dy > -0.66
  if (hub) return [246, 212, 138, 255]
  if (ring || needle || tick) return [233, 137, 158, 255]
  return [255, 246, 244, 255]
}

function png(size) {
  const stride = size * 4 + 1
  const raw = Buffer.alloc(stride * size)
  for (let y = 0; y < size; y += 1) {
    const row = y * stride
    raw[row] = 0
    for (let x = 0; x < size; x += 1) {
      const [red, green, blue, alpha] = paint(x, y, size)
      const offset = row + 1 + x * 4
      raw[offset] = red
      raw[offset + 1] = green
      raw[offset + 2] = blue
      raw[offset + 3] = alpha
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const out = path.join(process.cwd(), 'public')
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(path.join(out, 'pwa-192.png'), png(192))
fs.writeFileSync(path.join(out, 'pwa-512.png'), png(512))
fs.writeFileSync(path.join(out, 'apple-touch-icon.png'), png(180))
console.log('wrote pwa-192.png, pwa-512.png, apple-touch-icon.png')
