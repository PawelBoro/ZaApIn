# Scenariusz nagrania E2 (ok. 6:30, limit 5–7 min)

Nagrywać wdrożoną aplikację <https://zaapin.onrender.com> z widocznym paskiem
adresu. Login `zaiadmin`, hasło: [[HASLO_ADMINA]] (nie pokazywać na ekranie,
nie zapisywać w repozytorium). Przed każdym wymaganiem powiedzieć jego kod.
Kolejność zgodna z treścią projektu: F1–F13, widok mobilny, podgląd wydruku,
dwa elementy bezpieczeństwa, rozszerzenie. Pełny cykl czujnika jest w F12–F13.

## Przygotowanie (przed włączeniem nagrywania)

1. **Obudzić Render:** otworzyć <https://zaapin.onrender.com> i poczekać, aż
   zniknie „Budzenie serwera…” (do ~1 min). Drugi raz tuż przed startem nagrania.
2. **Filtr:** na dashboardzie ustawić „Od” na 1.12 00:00 (cały grudzień) albo
   na ostatnie 2 dni, „Do” na teraz, i kliknąć *Pokaż*.
3. **Karty przeglądarki:** (1) dashboard, (2) `/admin` wylogowany,
   (3) `https://zaapin.onrender.com/api/measurements?series=15&limit=3`,
   (4) Render → usługa → *Logs*, (5) GitHub z `backend/src/routes/sensors.js`
   i `backend/src/routes/auth.js`.
4. **Terminal gotowy** (duża czcionka, czysty ekran):
   ```bash
   cd ~/source/repo/PawelBoro/ZaApIn/generator
   export ZAI_API_URL=https://zaapin.onrender.com
   unset SENSOR_API_KEY
   ```
5. W aplikacji nie ma serii „Demo” ani czujnika „Demo czujnik”.
6. Wymyślić tymczasowe hasło do F8 (min. 8 znaków) i mieć pod ręką obecne.
7. Wyłączyć powiadomienia, zamknąć karty z danymi prywatnymi.

## Przebieg

| Minuta | Kod | Co klikam | Co mówię | Polecenie |
| --- | --- | --- | --- | --- |
| 0:00 | – | karta dashboardu, pasek adresu widoczny | „ZaApIn: zbieranie i prezentacja pomiarów z czujników IoT, wdrożone na Renderze; frontend i API pod jednym adresem.” | |
| 0:10 | F1 | tabela: jeden wiersz; karta (3) z JSON-em wyników | „Wynik to liczba ze znacznikiem czasu i identyfikatorem serii. Trafia do aplikacji wyłącznie od czujników, przez API – pokażę to w F13.” | |
| 0:25 | F2 | legenda i krzywe wykresu, kolumny tabeli | „Seria ma nazwę, przedział min/max, kolor i kształt punktu. Na wykresie to osobna krzywa, w tabeli osobna kolumna.” | |
| 0:40 | F3 | dashboard bez logowania (brak edycji) → karta `/admin` → login + hasło → *Zaloguj* → *Serie*: nowa „Demo”, min 0, max 30, kolor, ikona → *Utwórz serię* → *Edytuj*: zmiana nazwy na „Demo IoT” i koloru → *Zapisz zmiany* | „Czytelnik tylko przegląda. Administrator tworzy serię, zmienia nazwę, przedział i wygląd; usunięcie pokażę na końcu. Wyników nie da się dodać ani edytować w interfejsie.” | |
| 1:25 | F4 | formularz serii: min 30, max 0 → komunikat walidacji; edycja „Warszawa – temperatura”: max 0 → *Zapisz* → komunikat 409 → *Anuluj edycję* | „Formularz waliduje dane w interfejsie. Serwer odrzuca zmianę przedziału, która wykluczyłaby zapisane wyniki. Odrzucenie wyniku z generatora i log pokażę w F13.” | |
| 1:50 | F5 | dashboard: zmieniam „Od”/„Do” → *Pokaż*; odznaczam i zaznaczam serię | „Zawężenie przedziału czasu i wybór serii widocznych na wykresie.” | |
| 2:05 | F6 | klik w wiersz tabeli (i Enter na innym) | „Kliknięcie rekordu w tabeli wyróżnia jego punkty na wykresie, także z klawiatury.” | |
| 2:15 | F7 | *Drukuj* → podgląd wydruku → *Anuluj* | „Wydruk: wykres z tabelą, bez przycisków, odnośników i formularzy.” | |
| 2:30 | F8 | `/admin` → *Konto*: obecne → tymczasowe → *Zmień hasło*; od razu tymczasowe → poprzednie; *Wyloguj* → login ponownie | „Zmiana hasła: ustawiam tymczasowe i od razu przywracam poprzednie. Wylogowanie i ponowne logowanie.” | |
| 3:05 | F9 | logowanie zatwierdzam Enterem; puste pole → komunikat; DevTools → *Network* → *Offline* → *Pokaż* → komunikat błędu → *Online* → *Spróbuj ponownie* | „Formularze zatwierdzam Enterem, walidacja przed wysłaniem, informacja o ładowaniu i o błędzie komunikacji z serwerem.” | |
| 3:30 | F10 | DevTools → tryb urządzenia: 360, 768, 1280 px | „Interfejs działa na telefonie od 360 px, tablecie i komputerze.” | |
| 3:45 | F11 | dashboard: cztery serie Warszawy; terminal: plan skryptu | „Dane przykładowe: cztery serie z setkami punktów, wprowadzone generatorem przez API.” | `ZAI_ADMIN_USER=zaiadmin node seed-weather.mjs --dry-run` |
| 4:00 | F12 | *Czujniki*: nazwa „Demo czujnik”, seria „Demo IoT” → *Zarejestruj czujnik* → *Kopiuj*; lista czujników | „Rejestruję czujnik: nazwa i seria. Klucz API widać tylko raz. Poniżej lista czujników.” | |
| 4:15 | F13 | terminal: wklejam klucz (niewidoczny), generator wysyła 10 wyników; dashboard → odśwież → zaznaczam „Demo IoT” | „Generator: adres API, klucz, liczba wyników, odstęp i sposób generowania. Wysyła bieżące wyniki; opcja --backfill wysyła wyniki z przeszłości. Wyniki są na wykresie.” | `read -rs SENSOR_API_KEY && export SENSOR_API_KEY`<br>`node sensor.mjs --mode walk --min 0 --max 30 --count 10 --interval 2` |
| 4:55 | F4 | terminal: wartość 999 → komunikat o odrzuceniu (422); karta Render *Logs* → `Measurement rejected: … value 999 outside [0, 30]` | „F4: wynik spoza przedziału jest odrzucany, generator pokazuje komunikat, a odrzucenie trafia do logu.” | `node sensor.mjs --outlier 999` |
| 5:15 | F12 | *Czujniki* → *Wyrejestruj* „Demo czujnik”; terminal → 401; dashboard: wyniki Demo nadal widoczne | „F12: po wyrejestrowaniu klucz od razu przestaje działać, a zebrane wyniki zostają.” | `node sensor.mjs --outlier 15` |
| 5:35 | F3 | *Serie* → *Usuń* „Demo IoT” → potwierdzam | „Usunięcie serii usuwa też jej wyniki i czujniki.” | `unset SENSOR_API_KEY` |
| 5:45 | Mobilny | DevTools, 360 px: dashboard i `/admin` | „Widok mobilny 360 px: bez poziomego przewijania, legenda pod wykresem, tabele admina jako karty.” | |
| 5:55 | Wydruk | *Drukuj* → podgląd wydruku | „Podgląd wydruku bez kontrolek.” | |
| 6:05 | Bezp. 1 | GitHub: `backend/src/routes/sensors.js` (`randomBytes(32)`, `sha256`) | „Klucz czujnika to 32 losowe bajty; w bazie tylko skrót SHA-256, klucz widać raz.” | |
| 6:15 | Bezp. 2 | GitHub: `backend/src/routes/auth.js` (`bcrypt`, `DUMMY_HASH`) | „Hasła jako skróty bcrypt z kosztem 12; przy nieznanym loginie też porównanie bcrypt i ta sama odpowiedź.” | |
| 6:25 | Open-Meteo | terminal: rzeczywiste odczyty z Open-Meteo | „Rozszerzenie: generator pobiera prawdziwą pogodę z Open-Meteo, na żywo albo wstecz. Dane CC BY 4.0.” | `node sensor.mjs --mode open-meteo --lat 52.23 --lon 21.01 --backfill 3 --dry-run` |
| 6:40 | – | koniec nagrania | „Dziękuję.” | |

## Po nagraniu

- Sprawdzić w `/admin`, że nie ma serii „Demo IoT” ani czujnika „Demo czujnik”.
- Zalogować się poprzednim hasłem (potwierdza, że F8 zostało cofnięte).
- `unset SENSOR_API_KEY` i zamknąć terminal.
- Odczytać minuty z gotowego filmu i wpisać je do `docs/lista-kontrolna.md`.
