# Guía de Configuración

La configuración general del bot se maneja en `config.js`. En el primer inicio interactivo, el bot pregunta el número del owner y lo guarda localmente en `storage/owner.json`, excluido de Git.

### Variables Principales

| Propiedad | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `name` | Nombre del bot que aparecerá en los mensajes. | "Lelouch" |
| `prefixes` | Caracteres aceptados como prefijo para comandos. | "!" |
| `saveHistory` | Guarda el historial de mensajes en HyperDB para funciones como Dump. | `true` |
| `humanizer` | Si es `true`, `m.reply` simula estar escribiendo. Si es `false`, usa la interfaz interactiva. | `false` |
| `alwaysOnline` | Mantiene el bot como "Disponible" 24/7. | `false` |
| `antiCall` | Rechaza llamadas entrantes automáticamente. | `true` |

### Configuración de Roles (Owners)
En el primer inicio, escribe el número del owner con código de país y solo dígitos cuando el bot lo solicite. Para entornos sin terminal interactiva, configura la variable `OWNER_NUMBER`.
Para cambiar el número guardado, detén el bot, elimina `storage/owner.json` y reinícialo.

~~~env
OWNER_NUMBER=
~~~

### Variables de Entorno (.env)
`.env` es opcional; úsalo solo para claves de API. Nunca lo subas a GitHub:

~~~env
GOOGLE_API_KEY=
DANBOORU_LOGIN=
DANBOORU_API_KEY=
~~~
