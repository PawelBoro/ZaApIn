# Lista kontrolna E2

Punkty według treści projektu (część B i punkty dodatkowe). Kolumnę „Minuta”
uzupełnić po nagraniu, odczytując czas z gotowego filmu. Planowane momenty są
w `docs/nagranie-scenariusz.md`.

## B1 – wymagania F1–F13 w nagraniu (po 1 pkt)

| Kod | Wymaganie | Co pokazuje nagranie | Minuta | OK |
| --- | --- | --- | --- | --- |
| F1 | wynik pomiaru | wynik = liczba, czas, seria (tabela i JSON z API); wyniki tylko od czujników przez API | | ☐ |
| F2 | seria | nazwa, min/max, kolor i kształt punktu; osobna krzywa na wykresie i kolumna w tabeli | | ☐ |
| F3 | role | czytelnik bez edycji; admin tworzy serię „Demo”, zmienia nazwę, przedział i wygląd, usuwa ją na końcu; brak edycji wyników w UI | | ☐ |
| F4 | walidacja zakresu | walidacja formularza w UI; 409 przy zawężeniu przedziału; 999 odrzucone (komunikat generatora) i linia `Measurement rejected` w logach Rendera | | ☐ |
| F5 | filtrowanie | zakres „Od”/„Do” i wybór widocznych serii | | ☐ |
| F6 | tabela ↔ wykres | kliknięcie wiersza wyróżnia punkty na wykresie | | ☐ |
| F7 | wydruk | podgląd wydruku: wykres z tabelą, bez kontrolek | | ☐ |
| F8 | konto administratora | logowanie, wylogowanie, zmiana hasła na tymczasowe i z powrotem | | ☐ |
| F9 | UX | Enter zatwierdza formularz, walidacja przed wysłaniem, „Ładowanie danych…”, komunikat błędu i „Spróbuj ponownie” (tryb offline) | | ☐ |
| F10 | responsywność | 360, 768 i 1280 px | | ☐ |
| F11 | dane przykładowe | 4 serie Warszawy po setki punktów, wprowadzone generatorem przez API (`seed-weather.mjs --dry-run`) | | ☐ |
| F12 | zarządzanie czujnikami | rejestracja (nazwa + seria), klucz pokazany raz, lista, wyrejestrowanie → 401, wyniki zostają | | ☐ |
| F13 | generator | adres API, klucz, liczba i odstęp, tryb `walk`; bieżące wyniki pojawiają się na wykresie; `--backfill` dla przeszłości | | ☐ |

Pełny cykl czujnika (wymagany w nagraniu): rejestracja (F12) → klucz w
generatorze (F13) → wyniki na wykresie (F13) → odrzucenie 999 (F4) →
wyrejestrowanie i odmowa 401 (F12).

## B2–B5

| Punkt | Co musi być widoczne | Gdzie | Minuta | OK |
| --- | --- | --- | --- | --- |
| B2 | widok mobilny (ok. 360 px) oraz podgląd wydruku bez kontrolek | nagranie | | ☐ |
| B3 | dwa elementy bezpieczeństwa z T5: klucze czujników jako SHA-256, hasła jako bcrypt | nagranie + dokumentacja, rozdz. 5 | | ☐ |
| B4 | diagram ERD i migracje bazy danych | archiwum: `docs/erd.png`, `backend/db/migrations/001_init.sql` | – | ☐ |
| B5 | kompletna dokumentacja | archiwum: `docs/dokumentacja.pdf` (≤ 8 stron) | – | ☐ |

## Punkty dodatkowe

| Rozszerzenie | Jak dostarczone | Minuta | OK |
| --- | --- | --- | --- |
| Generator pobierający rzeczywiste dane z Open-Meteo | nagranie + kod (`generator/lib/openMeteo.mjs`, tryb `open-meteo`) | | ☐ |

## Przed oddaniem

| Sprawdzenie | OK |
| --- | --- |
| Render obudzony, aplikacja działa pod <https://zaapin.onrender.com> | ☐ |
| Testy kursu (`zai-tests.mjs` z Leia) dla E1 i E2 przechodzą | ☐ |
| Lighthouse Accessibility strony głównej ≥ 90 | ☐ |
| Po nagraniu brak serii „Demo IoT” i czujnika „Demo czujnik” | ☐ |
| Logowanie poprzednim hasłem działa (F8 cofnięte) | ☐ |
| Nagranie MP4, 5–7 minut, do 100 MB, z widocznym paskiem adresu | ☐ |
| `docs/dokumentacja.pdf` zbudowany z prawdziwym hasłem i ma ≤ 8 stron | ☐ |
| `scripts/make-zip.sh` zakończony bez błędu, `ZaApIn-E2.zip` gotowy | ☐ |
