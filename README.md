# 🤖 Yei Bot

> ✨ Un bot de WhatsApp modular y divertido, construido con **Node.js 22.13+**, **Baileys v7** y plugins con recarga automática.

> 💬 **Prefijo de todos los comandos:** `!`

## 📋 Índice

- [Características](#-características)
- [Requisitos](#-requisitos)
- [Instalación en PC](#-instalación-en-pc)
- [Android con Termux](#-android-con-termux)
- [Vincular WhatsApp](#-vincular-whatsapp)
- [Despliegue 24/7](#-despliegue-247)
- [Configuración](#-configuración)
- [Comandos](#-comandos-principales)
- [Solución de problemas](#-solución-de-problemas-frecuentes)

## 🌟 Características

- 📥 Descarga videos y audio de YouTube, TikTok, Instagram, Facebook y Spotify.
- 🎨 Crea stickers de imagen, video y texto; convierte medios y recorta clips.
- 🎵 Reconoce música y traduce textos.
- 🛡️ Administra grupos, reglas, usuarios y sub-bots.
- 🎮 Incluye juegos, retos, preguntas, economía y rankings en tarjetas visuales.
- 💞 Tiene acciones de roleplay con GIFs anime y menciones a los participantes.
- 🔄 Recarga plugins automáticamente sin reiniciar.
- 📶 Reconecta el cliente si se interrumpe la conexión.
- ⚙️ Incluye almacenamiento persistente, caché, sesiones y aislamiento de procesos.

## 📋 Requisitos

- 💻 Windows, Linux, macOS o Termux.
- 🟢 [Node.js 22.13 o superior](https://nodejs.org/).
- 📦 Git (opcional si descargas el proyecto como ZIP).
- 🎞️ FFmpeg para las funciones de conversión de audio y video.
- 📱 Un número secundario de WhatsApp.

## 💻 Instalación en PC

### 🪟 Windows (PowerShell)

1. Instala Node.js 22.13 o superior desde [nodejs.org](https://nodejs.org/) y FFmpeg:

   ```powershell
   winget install --id Gyan.FFmpeg -e
   ```

2. Descarga el proyecto y entra en su carpeta:

```powershell
git clone https://github.com/yeifl/yei-whatsapp-bot.git
cd yei-whatsapp-bot
Copy-Item .env.example .env
notepad .env
```

   Si no tienes Git, descarga el ZIP desde GitHub, descomprímelo y abre PowerShell dentro de esa carpeta.
   Si usas el ZIP, crea el archivo local con `Copy-Item .env.example .env` y edítalo con `notepad .env`.

3. Instala dependencias, valida los plugins e inicia el bot:

   ```powershell
   npm.cmd install
   npm.cmd run check
   npm.cmd start
   ```

   Si `npm` funciona directamente en PowerShell, también puedes usar `npm install` y `npm start`.

### 🍎 macOS y 🐧 Linux

Instala Node.js 22.13 o superior desde [nodejs.org](https://nodejs.org/). En macOS instala FFmpeg con Homebrew:

```bash
brew install ffmpeg
```

En Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y ffmpeg
```

Clona el repositorio e inicia el bot:

```bash
git clone https://github.com/yeifl/yei-whatsapp-bot.git
cd yei-whatsapp-bot
cp .env.example .env
nano .env
npm install
npm run check
npm start
```

### 🖱️ Inicio rápido en Windows

También puedes hacer doble clic en `start.bat`. En el primer inicio instala las dependencias automáticamente y después ejecuta el bot.

## 📲 Android con Termux

> ⚠️ Instala Termux desde [F-Droid](https://f-droid.org/packages/com.termux/); la versión de Play Store puede estar desactualizada.

1. Instala los paquetes necesarios:

```bash
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts ffmpeg tmux nano
git clone https://github.com/yeifl/yei-whatsapp-bot.git
cd yei-whatsapp-bot
cp .env.example .env
nano .env
npm install
npm run check
```

2. Inicia una sesión persistente y ejecuta el bot:

```bash
termux-wake-lock
tmux new -s yei
npm start
```

3. Para dejarlo corriendo en segundo plano, pulsa `Ctrl+B` y luego `D`. Para volver a la sesión:

```bash
tmux attach -t yei
```

Pulsa `Ctrl+C` dentro de la sesión para detener el bot. Android todavía puede cerrar Termux por ahorro de batería; permite la actividad en segundo plano desde los ajustes del teléfono.

### 🍎 iPhone (iOS)

iOS no es adecuado para mantener Node.js y FFmpeg ejecutándose en segundo plano. Ejecuta el bot en una PC o despliega el proyecto en Railway/Render; luego administra los chats desde WhatsApp en el iPhone.

## 🔗 Vincular WhatsApp

En el primer inicio, sigue las instrucciones de la consola y elige una de las opciones disponibles:

1. 📷 Conectar mediante código QR.
2. 🔢 Conectar mediante código de 8 dígitos.

En el teléfono del bot, abre **WhatsApp → Dispositivos vinculados → Vincular un dispositivo** para escanear el QR. Si elegiste vincular con número, selecciona **Vincular con el número de teléfono** e introduce el código que muestra el bot.

🔒 No compartas la carpeta `storage/`, porque contiene la sesión de WhatsApp.

## ☁️ Despliegue 24/7

El proyecto incluye un [Dockerfile](./Dockerfile), configuración para [Railway](./railway.json) y un blueprint de [Render](./render.yaml). La imagen instala Node.js 22 y FFmpeg.

- **Railway:** despliega el repositorio y crea un volumen persistente montado en `/app/storage`. Sin ese volumen se puede perder la sesión al recrear el contenedor.
- **Render:** usa el blueprint `render.yaml`. El disco persistente requiere un plan de Render que lo admita; móntalo en `/app/storage`.
- En Railway/Render configura `OWNER_NUMBER` en las variables de entorno del servicio; no subas el archivo `.env`.
- Después del despliegue, abre los logs y vincula WhatsApp con el QR o el código que solicite el bot.

## ⚙️ Configuración

Edita `.env` (creado desde `.env.example`) para configurar el número del owner y las claves API opcionales. No publiques `.env`; Git lo ignora.

```env
OWNER_NUMBER=TU_NUMERO_CON_CODIGO_PAIS
```

Escribe el número real del dueño con código de país, solo dígitos y sin `+` ni espacios. Se incluye `package-lock.json` para instalar las mismas versiones de dependencias.

## 🧭 Comandos principales

### 📖 Ayuda

| Comando | Función |
|---|---|
| `!menu` / `!ayuda` / `!comandos` | Abre el panel visual y el catálogo de comandos por categoría |
| `!ping` | Comprueba la latencia |
| `!info` | Muestra estadísticas del bot |
| `!guia` | Explica cómo usar el bot |

### 🎉 Diversión y juegos

| Comando | Función |
|---|---|
| `!8ball <pregunta>` | Respuesta aleatoria |
| `!verdad` | Pregunta aleatoria |
| `!reto` | Reto aleatorio |
| `!vdr` / `!verdad_o_reto` | Asigna verdad o reto a alguien del grupo |
| `!vdhot` | Preguntas coquetas; puedes pasar |
| `!ship @usuario1 @usuario2` | Compatibilidad divertida |
| `!gay` | Medidor aleatorio de broma; no describe la orientación de nadie |
| `!doxeo @usuario` | Broma con datos ficticios; no obtiene ni revela datos reales |
| `!chiste` | Cuenta un chiste |
| `!piropo @usuario` | Envía un piropo |
| `!ruleta` | Ruleta de premios o castigos |
| `!ppt piedra|papel|tijera` | Piedra, papel o tijera |
| `!trivia` | Pregunta de cultura general (30 preguntas) |
| `!a` / `!b` / `!c` / `!d` | Responde la trivia activa; hay 30 segundos y se ganan 50 monedas |
| `!adivina` | Inicia una partida; prueba con `!adivina <número>` |
| `!top` | Top 5 de monedas y mensajes |

`!verdad` y `!reto` eligen entre más de 100 preguntas y más de 100 retos.

### 🪙 Economía

| Comando | Función |
|---|---|
| `!perfil [@usuario]` | Muestra nivel, monedas y progreso |
| `!daily` | Reclama 100 monedas cada 24 horas |
| `!apostar <cantidad\|todo>` | Apuesta monedas |
| `!robar @usuario` | Juego de robo de monedas con cooldown y riesgo |
| `!tienda` | Lista títulos comprables |
| `!comprar <id>` | Compra y equipa un título |
| `!casarse @usuario` | Registra una pareja de broma |
| `!divorciarse` | Borra la relación de broma |

Cada mensaje enviado en un grupo suma **5 XP**. Al subir de nivel recibes **25 monedas**. El perfil muestra tu nivel, rango, mensajes, título y pareja.

### 💞 Roleplay

Ejemplo: `!abrazo @usuario`

Comandos disponibles:

`!abrazo`, `!abrazar`, `!apapachar`, `!beso`, `!cachetada`, `!golpear`, `!pegar`, `!patear`, `!acariciar`, `!morder`, `!saludar`, `!bailar`, `!bailelento`, `!dormir`, `!llorar`, `!enojar`, `!reir`, `!salto`, `!correr`, `!cocinar`, `!cantar`, `!coquetear`, `!seducir` y `!susurrar`.

El bot responde con animaciones convertidas para WhatsApp y menciones de los participantes. Si las APIs de GIF no están disponibles, envía una tarjeta visual como alternativa.

### 📥 Descargas

| Comando | Uso |
|---|---|
| `!ytmp3` | Descarga audio de YouTube |
| `!ytmp4` | Descarga video de YouTube |
| `!play` | Busca y descarga música |
| `!tiktok` | Descarga video de TikTok |
| `!instagram` | Descarga fotos o reels |
| `!facebook` | Descarga video de Facebook |
| `!spotify` | Busca o descarga música |
| `!apk` | Busca una aplicación |

### 👥 Grupos

| Comando | Uso |
|---|---|
| `!kick @usuario` | Expulsa a un miembro |
| `!promote @usuario` | Da administración |
| `!demote @usuario` | Retira administración |
| `!todos [mensaje]` | Menciona a todos |
| `!grupo abrir\|cerrar` | Cambia permisos del grupo |
| `!fantasmas` | Identifica miembros inactivos |
| `!rules` | Muestra las reglas |
| `!setpp` | Cambia una foto |
| `!set welcome on\|off` | Activa o desactiva bienvenida |
| `!set antilink on\|off [warn\|delete\|kick]` | Configura la protección de enlaces |

### 🧰 Herramientas

| Comando | Uso |
|---|---|
| `!sticker` | Convierte imágenes o videos en sticker; en videos conserva hasta 5 s de audio si existe |
| `!sticker texto <frase>` | Crea sticker de texto |
| `!sticker audio` | Crea un sticker con audio a partir de un video o combina un audio citado con una imagen/sticker |
| `!sticker audio foto` | Usa el primer fotograma de un video citado y conserva hasta 5 s de audio |
| `!sticker audio save` | Guarda por 10 minutos un sticker o imagen para usarlo con un audio |
| `!tspk` | Envía tu pack personal de stickers |
| `!addtspk` / `!deltspk` | Agrega o quita el sticker citado de tu pack |
| `!toimg` | Convierte sticker a imagen |
| `!tomedia` | Alias de `!toimg` |
| `!tomp4` / `!togif` | Convierte sticker animado a video/GIF |
| `!tomp3` | Extrae audio |
| `!video` | Reenvía un video conservando audio |
| `!clip` | Crea clip cuadrado de hasta 6 segundos |
| `!tourl` | Sube un archivo y devuelve enlace |
| `!get <url>` | Obtiene el contenido de una URL |
| `!whatmusic` | Reconoce una canción |
| `!traducir <idioma> <texto>` | Traduce texto |
| `!whois @usuario` | Muestra información de perfil |

### 🛡️ Administración y comandos de owner

| Comando | Función |
|---|---|
| `!set welcome on\|off` | Activa o desactiva mensajes de bienvenida y despedida |
| `!bienvenida on\|off` | Alias rápido para activar o desactivar la bienvenida |
| `!set welcome <texto>` | Personaliza el mensaje de bienvenida |
| `!set antilink on\|off [warn\|delete\|kick]` | Configura la protección contra enlaces de invitación |
| `!antilink on\|off` | Alias rápido; por defecto elimina el enlace sin expulsar |
| `!set antibot on\|off` / `!set soloadmin on\|off` | Ajusta otras protecciones del grupo |
| `!owner` / `!deowner` | Administra el rol de owner |
| `!ban @usuario` / `!unban @usuario` | Bloquea o desbloquea el uso del bot |
| `!public` / `!private` | Cambia el modo de acceso |
| `!botconfig` | Configura opciones del bot |
| `!subbot` | Vincula y administra sub-bots |
| `!dump` | Inspecciona datos de un mensaje para depuración |
| `!vv` | Herramienta de owner para mensajes de ver una vez |

Los comandos de moderación requieren que el bot tenga permisos de administrador y que quien los use tenga el rol apropiado.

#### Vincular una segunda cuenta de WhatsApp

Primero conecta la cuenta principal del bot. Después, desde un chat donde responda el bot, envía `!subbot create <numero>` con el número de la segunda cuenta en formato internacional y solo dígitos. En esa segunda cuenta, abre **WhatsApp → Dispositivos vinculados → Vincular con el número de teléfono** e introduce el código que envía el bot.

Usa `!subbot status` para comprobar la conexión y `!subbot stop` para cerrar tu sesión de sub-bot. Las sesiones adicionales se guardan por separado en `storage/subs/`.

### ⚙️ Automatizaciones

- 🚫 **Antilink:** elimina enlaces de invitación cuando está activado en el grupo.
- 🤖 **Antibot y solo admins:** se configuran con `!set`.
- 👋 **Bienvenida y despedida:** se controlan con `!set welcome on/off`.
- 📣 **Avisos de eventos:** comunica cambios importantes en el grupo.
- 📥 **Autodescarga:** descarga ciertos enlaces cuando el administrador la activa.

## 🧩 Configuración de plugins

Los plugins se encuentran en [plugins/](./plugins/).

- Deben terminar en `.plugin.js`.
- Pueden tener prefijo mediante `usePrefix: true`.
- Se recargan automáticamente al modificarse.
- Usan `case` para declarar comandos y alias.
- Ejecutan su lógica en `script`.

Ejemplo:

```javascript
export default {
    command: true,
    usePrefix: true,
    case: ['hola'],
    category: 'main',
    description: 'Envía un saludo.',
    script: async (m) => m.reply('¡Hola!')
}
```

## 📁 Organización

- [config.js](config.js): configuración global.
- [core/](core): motor, conexión y administración de procesos.
- [handlers/](handlers): procesamiento de mensajes.
- [plugins/](plugins): comandos y automatizaciones.
- [library/](library): builders, scrapers y conversores.
- [docs/](docs): documentación técnica.

## 🛠️ Solución de problemas frecuentes

- **WhatsApp muestra `401` o la sesión se cierra:** detén el bot y elimina la sesión principal (`storage/creds/main/`); luego inicia `npm start` y vuelve a vincular con QR o código. En Termux puedes usar `rm -rf storage/creds/main`. Esa es la ruta de Yei; `database/auth_session/` pertenece a otra versión del bot.
- **Termux no muestra un QR que puedas escanear:** elige la vinculación con código de 8 dígitos. En WhatsApp abre **Dispositivos vinculados → Vincular con el número de teléfono**.
- **Los comandos no responden:** usa el prefijo `!` y revisa `!menu`. En los comandos de moderación, confirma que quien los ejecuta sea administrador y que el bot también tenga permisos de administrador cuando corresponda.
- **Fallan las conversiones de stickers, audio o video:** comprueba FFmpeg con `ffmpeg -version` y vuelve a ejecutar `npm run check`.
- **Quieres conectar otra cuenta:** conecta primero la cuenta principal y después usa `!subbot create <numero>` desde un chat del bot.
- **Android cierra Termux:** desactiva la optimización de batería para Termux y ejecuta `termux-wake-lock`.

## 🔐 Seguridad

Usa un número secundario para pruebas. No compartas `storage/`, la sesión ni las credenciales. ⚠️

Algunos comandos de owner pueden estar sujetos a límites o reglas de WhatsApp. El uso excesivo de borrados, ediciones ajenas o spam puede generar restricciones o el bloqueo de la cuenta. Las bromas de datos (`!doxeo`) usan valores ficticios y no consultan información personal.

## 🔄 Actualizar

Con el bot detenido:

```bash
git pull
npm install
npm start
```

Para comprobar la sintaxis de todos los plugins y los bancos de juegos:

```bash
npm run check
```

## 🙌 Créditos

Base modular Aethero y funciones adicionales adaptadas del repositorio público `yeifl/whatsapp-bot`.

Licencia MIT.
