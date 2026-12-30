#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

echo "========================================"
echo "     Iniciando Lelouch Bot (Termux)     "
echo "========================================"
echo ""

# Verificar dependencias del sistema en Termux
if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js no esta instalado."
  echo "Ejecuta: pkg install -y nodejs git ffmpeg tmux"
  exit 1
fi

NODE_OK="$(node -e "const [maj,min]=process.versions.node.split('.').map(Number); console.log(maj>22 || (maj===22 && min>=13) ? 'ok' : 'old')")"
if [ "$NODE_OK" != "ok" ]; then
  echo "[ERROR] Se requiere Node.js 22.13 o superior. Version actual: $(node -v)"
  echo "Ejecuta: pkg update -y && pkg install -y nodejs"
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "[AVISO] FFmpeg no esta instalado. Los stickers animados y GIFs de roleplay lo necesitan."
  echo "Instalalo con: pkg install -y ffmpeg"
  echo ""
fi

# Mantener despierto el CPU en Termux si termux-wake-lock esta disponible
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
fi

# Comprobar todas las dependencias requeridas, incluso tras actualizar el proyecto.
if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm no esta instalado. Instala nodejs en Termux."
  exit 1
fi
if ! npm ls --depth=0 --omit=optional >/dev/null 2>&1; then
  echo "[INFO] Instalando dependencias (puede tardar unos minutos en celular)..."
  npm install --no-audit --no-fund
fi

if ! node --input-type=module -e "import('@napi-rs/canvas').catch(() => process.exit(1))" >/dev/null 2>&1; then
  echo "[AVISO] Canvas no esta disponible. Los comandos de texto seguiran funcionando."
fi

# Ejecutar directo si se pasa --direct
if [ "${1:-}" = "--direct" ]; then
  exec node index.js
fi

# Si tmux esta disponible, sugerir o lanzar sesion persistente
if command -v tmux >/dev/null 2>&1 && [ -z "${TMUX:-}" ]; then
  if tmux has-session -t lelouch 2>/dev/null; then
    echo "[INFO] Ya existe una sesion 'lelouch'. Conectando..."
    echo "       Si actualizaste el bot, reinicia su proceso dentro de esa sesion."
    exec tmux attach -t lelouch
  else
    echo "[INFO] Iniciando en sesion persistente tmux 'lelouch'..."
    echo "       Para salir sin apagar el bot: Ctrl+B y luego D"
    echo "       Para volver a verlo:          tmux attach -t lelouch"
    sleep 1
    exec tmux new -s lelouch "node index.js"
  fi
fi

exec node index.js
