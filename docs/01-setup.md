# Guía de Configuración

La configuración general del bot se maneja en `config.js`. El número del owner y las claves de API se guardan en `.env`, que no debe publicarse.

### Variables Principales

| Propiedad | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `name` | Nombre del bot que aparecerá en los mensajes. | "Yei" |
| `prefixes` | Caracteres aceptados como prefijo para comandos. | "!" |
| `saveHistory` | Guarda el historial de mensajes en HyperDB para funciones como Dump. | `true` |
| `humanizer` | Si es `true`, `m.reply` simula estar escribiendo. Si es `false`, usa la interfaz interactiva. | `false` |
| `alwaysOnline` | Mantiene el bot como "Disponible" 24/7. | `false` |
| `antiCall` | Rechaza llamadas entrantes automáticamente. | `true` |

### Configuración de Roles (Owners)
Configura el número del owner en `.env`, con código de país y solo dígitos:

~~~env
OWNER_NUMBER=TU_NUMERO_CON_CODIGO_PAIS
~~~

### Variables de Entorno (.env)
Comienza copiando `.env.example` como `.env` y edita los valores necesarios. Nunca subas `.env` a GitHub:

~~~env
OWNER_NUMBER=
GOOGLE_API_KEY=
DANBOORU_LOGIN=
DANBOORU_API_KEY=
~~~
