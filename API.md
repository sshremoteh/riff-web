# Riff Music REST API

Публичный REST API для поиска музыки, получения аудиопотоков, скачивания треков, проксирования обложек и получения синхронизированных текстов песен (YouTube Music, YouTube, SoundCloud).

- **Base URL (Production):** `https://riffmusic.vercel.app`
- **Base URL (Local):** `http://localhost:3000`
- **Интерактивная документация:** `https://riffmusic.vercel.app/docs`
- **OpenAPI 3.0 спецификация (Swagger / Postman):** `https://riffmusic.vercel.app/api/v1/openapi.json`
- **CORS:** разрешён для всех доменов (`*`), авторизация не требуется.

---

## Эндпоинты

### 1. Проверка статуса — `GET /api/v1/health`

```bash
curl "https://riffmusic.vercel.app/api/v1/health"
```

Ответ:
```json
{
  "ok": true,
  "service": "riff-rest-api",
  "version": "1.0.0",
  "platforms": ["ytmusic", "youtube", "soundcloud"],
  "docs": "https://riffmusic.vercel.app/docs",
  "openapi": "https://riffmusic.vercel.app/api/v1/openapi.json"
}
```

---

### 2. Поиск треков — `GET /api/v1/search`

| Параметр | Обязателен | По умолчанию | Описание |
|---|---|---|---|
| `q` | Да | — | Поисковый запрос (исполнитель, название, альбом) |
| `platform` | Нет | `ytmusic` | `ytmusic`, `youtube` или `soundcloud` |
| `limit` | Нет | `15` | Количество треков (`1`–`50`) |

```bash
curl "https://riffmusic.vercel.app/api/v1/search?q=daft+punk&platform=ytmusic&limit=5"
```

Ответ:
```json
{
  "ok": true,
  "query": "daft punk",
  "platform": "ytmusic",
  "count": 5,
  "tracks": [
    {
      "id": "4D7u5KF7SP8",
      "title": "Get Lucky (feat. Pharrell Williams and Nile Rodgers)",
      "artist": "Daft Punk",
      "album": "Random Access Memories",
      "duration": 370,
      "platform": "ytmusic",
      "explicit": false,
      "thumbnail": "https://yt3.googleusercontent.com/...",
      "proxyThumbnail": "https://riffmusic.vercel.app/api/v1/artwork?url=...",
      "endpoints": {
        "stream": "https://riffmusic.vercel.app/api/v1/stream?id=4D7u5KF7SP8&platform=ytmusic...",
        "play": "https://riffmusic.vercel.app/api/v1/play?id=4D7u5KF7SP8&platform=ytmusic...",
        "download": "https://riffmusic.vercel.app/api/v1/download?id=4D7u5KF7SP8&platform=ytmusic...",
        "lyrics": "https://riffmusic.vercel.app/api/v1/lyrics?title=Get+Lucky&artist=Daft+Punk..."
      }
    }
  ]
}
```

---

### 3. Получить ссылку на аудиопоток — `GET /api/v1/stream`

| Параметр | Обязателен | Описание |
|---|---|---|
| `id` | Да | ID трека из `/api/v1/search` |
| `platform` | Нет | `ytmusic` (по умолчанию), `youtube`, `soundcloud` |
| `title` / `artist` | Нет | Улучшают точность резервного поиска потока |

```bash
curl "https://riffmusic.vercel.app/api/v1/stream?id=4D7u5KF7SP8&platform=ytmusic"
```

Ответ:
```json
{
  "ok": true,
  "id": "4D7u5KF7SP8",
  "platform": "ytmusic",
  "isHls": false,
  "duration": 370,
  "streamUrl": "https://riffmusic.vercel.app/api/audio-proxy?url=...",
  "proxyStreamUrl": "https://riffmusic.vercel.app/api/audio-proxy?url=...",
  "downloadUrl": "https://riffmusic.vercel.app/api/web/download-track?url=..."
}
```

---

### 4. Прямое воспроизведение — `GET /api/v1/play`

Редиректит прямо на аудиопоток (`302`). Можно сразу вставлять в HTML5 `<audio>` или любой плеер:

```html
<audio controls src="https://riffmusic.vercel.app/api/v1/play?id=4D7u5KF7SP8&platform=ytmusic"></audio>
```

---

### 5. Скачивание трека — `GET /api/v1/download`

Отдаёт трек как файл с заголовком `Content-Disposition: attachment`:

```bash
curl -L -o "Get Lucky.m4a" "https://riffmusic.vercel.app/api/v1/download?id=4D7u5KF7SP8&platform=ytmusic&filename=Get+Lucky.m4a"
```

---

### 6. Синхронизированные тексты песен — `GET /api/v1/lyrics`

| Параметр | Обязателен | Описание |
|---|---|---|
| `title` | Да | Название трека |
| `artist` | Да | Исполнитель |
| `duration` | Нет | Длительность трека в секундах |
| `word` | Нет | `1` — вернуть пословные таймкоды (по умолчанию `1`), `0` — только построчный LRC |

```bash
curl "https://riffmusic.vercel.app/api/v1/lyrics?title=Get+Lucky&artist=Daft+Punk&word=1"
```

---

### 7. Прокси обложек — `GET /api/v1/artwork`

```bash
curl -L -o cover.jpg "https://riffmusic.vercel.app/api/v1/artwork?url=https%3A%2F%2Fyt3.googleusercontent.com%2F..."
```

---

## Примеры интеграции

### JavaScript / TypeScript (`fetch`)
```js
const BASE = 'https://riffmusic.vercel.app';

// 1. Поиск
const search = await fetch(`${BASE}/api/v1/search?q=daft+punk&platform=ytmusic&limit=5`).then(r => r.json());
const track = search.tracks[0];

// 2. Воспроизведение в <audio>
const audio = new Audio(track.endpoints.play);
audio.play();

// 3. Получение текста
const lyrics = await fetch(track.endpoints.lyrics).then(r => r.json());
console.log(lyrics.synced || lyrics.plain);
```

### Python (`requests`)
```python
import requests

BASE = "https://riffmusic.vercel.app"

# 1. Поиск трека
res = requests.get(f"{BASE}/api/v1/search", params={"q": "daft punk", "platform": "ytmusic", "limit": 3}).json()
track = res["tracks"][0]
print(track["artist"], "-", track["title"])

# 2. Скачать аудиофайл
audio = requests.get(track["endpoints"]["download"], allow_redirects=True)
with open("track.m4a", "wb") as f:
    f.write(audio.content)

# 3. Получить текст
lyrics = requests.get(track["endpoints"]["lyrics"]).json()
print(lyrics.get("synced") or lyrics.get("plain"))
```
