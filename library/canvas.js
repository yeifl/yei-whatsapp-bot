// Keep text commands available when the optional native graphics binding cannot load.
let binding = null
try {
    binding = await import('@napi-rs/canvas')
} catch (error) {
    console.warn('[canvas] Gráficos no disponibles:', error.message)
}

export const canvasAvailable = Boolean(binding?.Canvas)
export const Canvas = binding?.Canvas || class UnavailableCanvas {
    constructor() {
        const error = new Error('El módulo gráfico no está disponible en este dispositivo.')
        error.code = 'CANVAS_UNAVAILABLE'
        throw error
    }
}
export const loadImage = binding?.loadImage || (async () => {
    throw new Error('El módulo gráfico no está disponible en este dispositivo.')
})
export const GlobalFonts = binding?.GlobalFonts || {
    registerFromPath: () => false,
    register: () => false
}
