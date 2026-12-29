import { Canvas } from '@napi-rs/canvas'

function wrapText(ctx, text, maxWidth) {
    const lines = []
    let line = ''
    for (const word of String(text || '').split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word
        if (ctx.measureText(candidate).width > maxWidth && line) {
            lines.push(line)
            line = word
        } else {
            line = candidate
        }
    }
    if (line) lines.push(line)
    return lines
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius)
    else ctx.rect(x, y, width, height)
}

export function renderYeiCard({ label, title, recipient, body, accent = '#8b7bff' }) {
    const width = 1000
    const bodyStart = 316
    const lineHeight = 52
    const ctx = new Canvas(width, 420).getContext('2d')
    ctx.font = '36px sans-serif'
    const lines = wrapText(ctx, body, 850)
    const height = Math.max(440, bodyStart + lines.length * lineHeight + 84)
    const canvas = new Canvas(width, height)
    const card = canvas.getContext('2d')

    const background = card.createLinearGradient(0, 0, width, height)
    background.addColorStop(0, '#0c111b')
    background.addColorStop(1, '#161b27')
    card.fillStyle = background
    card.fillRect(0, 0, width, height)

    roundRect(card, 28, 24, width - 56, height - 48, 30)
    const surface = card.createLinearGradient(35, 30, width - 35, height - 30)
    surface.addColorStop(0, '#1b2230')
    surface.addColorStop(1, '#151a25')
    card.fillStyle = surface
    card.fill()
    card.strokeStyle = 'rgba(255,255,255,0.10)'
    card.lineWidth = 2
    card.stroke()

    card.save()
    roundRect(card, 28, 24, width - 56, height - 48, 30)
    card.clip()
    const glow = card.createRadialGradient(860, 62, 8, 860, 62, 450)
    glow.addColorStop(0, `${accent}35`)
    glow.addColorStop(1, `${accent}00`)
    card.fillStyle = glow
    card.fillRect(500, 24, 470, height - 48)
    card.restore()

    roundRect(card, 58, 60, 7, height - 120, 4)
    card.fillStyle = accent
    card.fill()

    card.textAlign = 'left'
    card.fillStyle = accent
    card.font = 'bold 19px sans-serif'
    card.fillText(`LELOUCH BOT  /  ${String(label || 'DIVERSIÓN').toUpperCase()}`, 88, 88)

    card.fillStyle = '#f6f7fb'
    card.font = 'bold 50px sans-serif'
    card.fillText(String(title || 'MENSAJE').toUpperCase(), 84, 158, 840)

    if (recipient) {
        roundRect(card, 84, 184, 820, 48, 16)
        card.fillStyle = 'rgba(255,255,255,0.055)'
        card.fill()
        card.fillStyle = '#c9d0dc'
        card.font = '600 23px sans-serif'
        card.fillText(`PARA  ${String(recipient).slice(0, 42)}`, 104, 215, 780)
    }

    card.strokeStyle = 'rgba(255,255,255,0.14)'
    card.lineWidth = 2
    card.beginPath()
    card.moveTo(84, 260)
    card.lineTo(916, 260)
    card.stroke()

    card.fillStyle = '#eef1f7'
    card.font = '36px sans-serif'
    lines.forEach((line, index) => {
        card.fillText(line, 88, bodyStart + index * lineHeight, 850)
    })

    card.fillStyle = '#8792a4'
    card.font = '17px sans-serif'
    card.fillText('RESPUESTA INTERACTIVA  •  WHATSAPP', 88, height - 48)

    return canvas.toBuffer('image/jpeg', 88)
}
