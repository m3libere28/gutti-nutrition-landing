// Run with Node and FFmpeg when the original renders or photos change.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

mkdirSync('assets/phone', { recursive: true })
function encode(folder, name, width, quality) {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `assets/${folder}/${name}.webp`,
    '-vf', `scale=${width}:-1:flags=lanczos`, '-c:v', 'libwebp', '-compression_level', '6',
    '-quality', String(quality), `assets/phone/${name}.webp`])
}
encode('guttie', 'emily', 640, 84)
encode('orchard', 'emily-studio', 640, 84)
encode('orchard', 'feel-good', 820, 90)
for (const name of ['pasta', 'salad', 'family-kitchen', 'together', 'notes', 'citrus']) {
  encode('orchard', name, 680, 78)
}
for (const name of ['berry', 'blue', 'grapefruit', 'leaf', 'orange']) {
  encode('opening', name, 352, 84)
}
for (const [i, width] of [340, 206, 175, 188, 137, 235].entries()) {
  encode('opening', 'letter-' + i, width, 87)
}
for (const name of ['strength', 'singer', 'jump', 'family', 'spaghetti']) {
  encode('scenes', name + '-stage', 1600, 83)
}
