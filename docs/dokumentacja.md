# ZaApIn – dokumentacja projektu

Zaawansowane Aplikacje Internetowe, semestr 26Z. Autor: Paweł Borowiak.

Aplikacja zbiera i prezentuje wyniki pomiarów z sensorów IoT w wielu seriach.
Czytelnik przegląda dane, a zalogowany administrator zarządza seriami i
czujnikami. Wyniki trafiają do aplikacji wyłącznie przez API, z kluczem czujnika.

## 1. Adresy

| Co | Adres |
| --- | --- |
| Aplikacja | <https://zaapin.onrender.com> (panel: `/admin`) |
| API | ten sam adres, ścieżki `/api/...` |
| Repozytorium | <https://github.com/PawelBoro/zaapin> |

**Darmowy plan hostingu.** Aplikacja działa na planie Render Free i usypia po około
15 minutach bezczynności. Pierwsze żądanie po uśpieniu wybudza usługę i może
potrwać około 1 minuty. Strona pokazuje wtedy komunikat „Budzenie serwera”.

## 2. Konto administratora

| Pole | Wartość |
| --- | --- |
| Login | `zaiadmin` |
| Hasło | **[UZUPEŁNIĆ tylko w wersji PDF, nie zapisywać w repozytorium]** |

## 3. Uruchomienie lokalne

### Wymagania

- Node.js 22.18 lub nowszy z linii 22, z npm (generator działa też na Node.js 20)
- PostgreSQL z włączonym TLS i certyfikatem zaufanym przez Node.js, np. Azure
  PostgreSQL (`backend/src/db.js` wymusza szyfrowane połączenie)
- Azure CLI tylko przy `DB_AUTH=entra`

### Aplikacja

```bash
cd backend
npm install                # instalacja zależności
cp .env.example .env       # plik ustawień, następnie uzupełnij wartości
npm run migrate            # tworzy tabele (można uruchomić ponownie)
npm run create-admin       # tworzy lub aktualizuje konto administratora
npm run build:frontend     # instaluje zależności frontendu i buduje go do frontend/dist
npm start                  # aplikacja i API: http://localhost:3000
```

Logowanie lokalne: konto z `ADMIN_USERNAME` i `ADMIN_PASSWORD` w pliku `.env`.
Do pracy nad interfejsem służy drugi terminal: `cd frontend && npm install && npm run dev`.
Serwer Vite przekazuje wtedy żądania `/api` do backendu na porcie 3000.

Najważniejsze ustawienia w `.env`:

| Zmienna | Znaczenie |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` | połączenie z bazą |
| `DB_AUTH`, `DB_PASSWORD` | `password` z hasłem albo `entra` z tokenem z Azure CLI |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | konto administratora (hasło: co najmniej 8 znaków) |
| `TOKEN_TTL_SECONDS` | czas ważności tokenu administratora (domyślnie 3600) |

### Generator danych

Generator nie ma zależności, więc nie wymaga instalacji. Klucz czujnika zwraca
jednorazowo `POST /api/sensors`.

```bash
cd generator
export ZAI_API_URL=http://localhost:3000            # adres API
read -rs SENSOR_API_KEY && export SENSOR_API_KEY    # wklej klucz (nie będzie widoczny)

node sensor.mjs --mode uniform --min 0 --max 30 --count 10 --interval 5    # 10 losowych wartości co 5 s
node sensor.mjs --mode walk --min 0 --max 30 --count 10 --interval 5       # 10 wartości zmieniających się stopniowo
node sensor.mjs --mode sine --min 0 --max 30 --period 3600 --backfill 24   # sinusoida z ostatnich 24 godzin
node sensor.mjs --mode open-meteo --lat 52.23 --lon 21.01 --backfill 48    # pogoda z ostatnich 48 godzin
node sensor.mjs --mode open-meteo --lat 52.23 --lon 21.01                  # bieżąca pogoda, do Ctrl+C
node sensor.mjs --outlier 999                                              # pokazuje odrzucenie wyniku
node --test                                                                # testy generatora
```

| Parametr | Domyślnie | Znaczenie |
| --- | --- | --- |
| `--api <url>` | `ZAI_API_URL` | adres API |
| `--key <klucz>` | `SENSOR_API_KEY` | klucz czujnika (zalecana zmienna środowiskowa) |
| `--mode <tryb>` | | `uniform`, `walk`, `sine` lub `open-meteo` |
| `--min`, `--max <n>` | | zakres wartości (tryby syntetyczne) |
| `--step <n>` | (max-min)/20 | `walk`: największa zmiana między wartościami |
| `--period <s>` | 86400 | `sine`: okres w sekundach |
| `--noise <n>` | 0 | `sine`: losowy szum do ±n |
| `--lat`, `--lon <stopnie>` | | `open-meteo`: lokalizacja |
| `--variable <nazwa>` | `temperature_2m` | `open-meteo`: mierzona wielkość |
| `--backfill <godziny>` | | wysyła wartości z przeszłości i kończy działanie |
| `--count <n>` | zależnie od trybu | liczba wartości |
| `--interval <s>` | 60 / 900 / 3600 | odstęp: na żywo / Open-Meteo na żywo / backfill |
| `--outlier <wartość>` | | wysyła jedną wartość i kończy działanie |
| `--dry-run` | | pokazuje, co zostałoby wysłane, i niczego nie wysyła |
| `--help` | | wyświetla pomoc |

Liczby ujemne wymagają znaku `=`, np. `--min=-40`.

### Dane przykładowe (F11)

Skrypt `generator/seed-weather.mjs` tworzy przez API cztery serie dla Warszawy
(temperatura, wilgotność, ciśnienie, wiatr) i wysyła po 48 godzinnych wartości
z Open-Meteo, używając kluczy czujników.

```bash
cd generator
export ZAI_API_URL=http://localhost:3000 ZAI_ADMIN_USER=zaiadmin
node seed-weather.mjs --dry-run    # plan, bez zmian w danych
node seed-weather.mjs              # tworzy dane, pyta o hasło administratora
```

`--hours <n>` zmienia liczbę godzin (domyślnie 48), a `--min-count <n>` pomija serie,
które mają już tyle wyników (domyślnie 15). Ponowne uruchomienie nie tworzy duplikatów.

Dane pogodowe: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## 4. Baza danych

![Diagram ERD](erd.png)

| Tabela | Zawartość | Uwagi |
| --- | --- | --- |
| `admins` | konta administratorów | unikalny `username`; hasło tylko jako skrót bcrypt |
| `sessions` | tokeny logowania | token jako skrót SHA-256; `expires_at` i `revoked_at` |
| `series` | serie pomiarowe | CHECK `min_value < max_value` i kolor `#RRGGBB`; opcjonalne `icon` i `unit` |
| `sensors` | czujniki | klucz jako skrót SHA-256; wyrejestrowanie ustawia `deleted_at` |
| `measurements` | wyniki pomiarów | wartość i czas `ts`; indeksy `(series_id, ts)` oraz `(ts)` |

Relacje:

- **admins 1–n sessions:** usunięcie administratora usuwa jego sesje.
- **series 1–n sensors:** czujnik zapisuje do jednej serii; usunięcie serii usuwa
  jej czujniki.
- **series 1–n measurements:** usunięcie serii usuwa jej wyniki.
- **sensors 0..1–n measurements:** wyrejestrowany czujnik pozostaje w bazie, więc
  jego wyniki zostają.

Schemat tworzy migracja `backend/db/migrations/001_init.sql`. Tabela
`schema_migrations`, tworzona przez `npm run migrate`, zapisuje wykonane migracje.

## 5. Wybrane elementy bezpieczeństwa (T5)

### Klucze API czujników

- **Co:** klucz to 32 losowe bajty zapisane jako 64 znaki szesnastkowe. Baza
  przechowuje wyłącznie jego skrót SHA-256, a API pokazuje klucz tylko raz, przy
  rejestracji.
- **Gdzie:** `backend/src/routes/sensors.js` (tworzenie),
  `backend/src/middleware/sensorAuth.js` (sprawdzanie), `backend/src/lib/hash.js`.
- **Przed czym chroni:** wyciek bazy nie ujawnia działających kluczy, a odpowiedzi
  API ich nie zawierają. Wyrejestrowanie czujnika od razu unieważnia jego klucz.

### Hasła administratora

- **Co:** hasła są zapisywane jako skróty bcrypt (koszt 12). Przy nieznanym loginie
  serwer również wykonuje porównanie bcrypt, a odpowiedź błędu jest taka sama jak
  przy złym haśle.
- **Gdzie:** `backend/src/routes/auth.js`, `backend/scripts/create-admin.js`.
- **Przed czym chroni:** utrudnia odzyskanie haseł po wycieku bazy i odróżnienie
  istniejących loginów od nieistniejących.

## 6. Rozszerzenia

**Kontrakt API:** brak rozszerzeń. Wszystkie ścieżki i pola pochodzą z `zai-api-26z.yaml`. Jedna reguła jest
bardziej restrykcyjna: `icon` ma limit 50 znaków, a kontrakt go nie określa.

**Rozszerzenie dodatkowe:** generator pobiera rzeczywiste dane pogodowe z publicznego
serwisu Open-Meteo (`--mode open-meteo`, `generator/lib/openMeteo.mjs`).

## 7. Technologie i ich uzasadnienie

| Element | Wybór | Uzasadnienie |
| --- | --- | --- |
| Backend | Node.js 22, Express 5 | prosty framework, jeden język w backendzie i generatorze |
| Walidacja | zod | jedna definicja reguł dla danych wejściowych |
| Baza danych | PostgreSQL (Azure) | relacyjny model, klucze obce, ograniczenia CHECK, indeksy po czasie |
| Hosting | Render Free | darmowy publiczny adres z HTTPS |
| Generator | Node.js bez zależności | nie wymaga instalacji |
| Frontend | Vue 3, Vue Router, Vite | szablony bliskie zwykłemu HTML, więc łatwiejszy start przy pierwszym frontendzie |
| Wykres | Chart.js | oś czasu, różne kształty punktów i podświetlanie wybranego punktu |
| Wygląd | zwykły CSS (Grid, Flexbox) | bez biblioteki komponentów, pełna kontrola nad wydrukiem i dostępnością |

## 8. Deklaracja użycia narzędzi AI

Projekt powstał z dużym udziałem narzędzi AI firmy Anthropic:

- **Claude (claude.ai):** plan prac, propozycja schematu bazy i diagramu ERD, polecenia
  dla Claude Code, przeglądy kodu, scenariusz nagrania i przygotowanie tej dokumentacji.
- **Claude Code:** napisanie większości kodu backendu, frontendu i generatora oraz testów
  generatora. Backend i generator powstawały krok po kroku, z wyjaśnieniami, a panel,
  wykres i widoki frontendu w dużej mierze samodzielnie, według moich poleceń.
- **Mój udział:** wybór tematu i technologii, konfiguracja Azure i Render, wdrożenie,
  uruchamianie testów i sprawdzanie wyników, decyzje projektowe oraz nagranie.

Odpowiadam za cały oddany kod.

## 9. Źródła

- Kontrakt API i testy: `zai-api-26z.yaml`, `zai-tests.mjs` (materiały kursu)
- Dane pogodowe: Open-Meteo.com (CC BY 4.0)
- Dokumentacja: [Vue](https://vuejs.org/), [Vite](https://vite.dev/), [Chart.js](https://www.chartjs.org/),
  [Express](https://expressjs.com/), [node-postgres](https://node-postgres.com/)
- Szkielet frontendu: oficjalny szablon `create-vue`
