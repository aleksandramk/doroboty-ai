# Publikacja demo i pierwsza pomoc

Instrukcja dla osoby prowadzącej demo. Nie wymaga znajomości programowania. Demo to gotowe pliki strony: nie ma serwera, bazy ani kont. Jedyne ustawienia to dwie wartości statystyk PostHog (punkt 3).

Status: demo jest opublikowane w Vercelu od 2026-12-23: <https://doroboty-ai-fawn.vercel.app>. Powrót do poprzedniej wersji nie był ćwiczony.

Ustalenia z 2026-12-22 i 2026-12-23: demo służy do nauki i użytku własnego, nie jest komercyjne, około 5 osób miesięcznie. Hosting (usługa udostępniająca stronę): **darmowy plan Vercel**, zespół `alemak`, projekt `doroboty-ai`. Pięć pierwszych wejść to około 9 MB przy limicie 100 GB miesięcznie. Jeśli demo zacznie promować firmę lub płatny produkt, wróć do wyboru hostingu.

## 1. Hosting: porównanie

|              | Vercel                                             | Netlify                                                             |
| ------------ | -------------------------------------------------- | ------------------------------------------------------------------- |
| Darmowy plan | 100 GB transferu miesięcznie                       | 300 kredytów; 1 GB transferu to 20 kredytów, jedna publikacja to 15 |
| Ograniczenie | Regulamin: tylko użytek osobisty lub niekomercyjny | Cennik nie mówi o użytku komercyjnym; sprawdź regulamin             |

Jeśli demo promuje firmę lub płatny produkt, nie zakładaj, że darmowy plan Vercel wystarczy. Dane sprawdzono 2026-12-22 na stronach [regulamin Vercel](https://vercel.com/legal/terms), [limity Vercel](https://vercel.com/docs/limits/fair-use-guidelines) i [cennik Netlify](https://www.netlify.com/pricing/).

## 2. Przed publikacją

1. Zmiana jest w gałęzi `main` na GitHubie, a kontrola „Frontend quality” ma zielony znak.
2. Zapisz numer wersji (commit) i datę w tabeli na końcu.
3. Agent może uruchomić ten sam komplet kontroli lokalnie poleceniem `./scripts/verify`.

## 3. Publikacja

### Obecny sposób: z folderu na komputerze

Folder jest połączony z projektem w Vercelu (katalog `.vercel`, poza Gitem). Zmiany na GitHubie nie publikują się same. Aby opublikować nową wersję, poproś agenta albo uruchom kolejno w folderze projektu:

```bash
npx vercel@latest pull --yes --environment=production --scope alemak
```

```bash
npx vercel@latest build --prod --scope alemak
```

```bash
npx vercel@latest deploy --prebuilt --prod --scope alemak
```

`pull` pobiera ustawienia z Vercela na komputer. Bez tego kroku strona może powstać bez statystyk.

`--prebuilt` wysyła tylko gotową stronę. Nie pomijaj tej opcji: bez niej do Vercela trafi kod źródłowy razem z `docs/`.

### Statystyki PostHog

W Vercelu: projekt `doroboty-ai` → Settings → Environment Variables. Obie wartości ustaw tylko dla **Production** i nie oznaczaj ich jako „Sensitive”, bo wtedy `pull` nie pobierze ich na komputer.

| Nazwa                        | Wartość                                                               |
| ---------------------------- | --------------------------------------------------------------------- |
| `VITE_POSTHOG_PROJECT_TOKEN` | token projektu DoRoboty.ai z ustawień PostHoga, zaczyna się od `phc_` |
| `VITE_POSTHOG_HOST`          | `https://eu.i.posthog.com`                                            |

Token projektu jest jawny i trafia do plików strony. Nie wklejaj tu klucza osobistego (`phx_`). Zmiana wartości działa dopiero po nowej publikacji. Aby wyłączyć statystyki, usuń obie wartości i opublikuj stronę ponownie.

### Inna możliwość: automatycznie z GitHuba

- **Vercel:** New Project → wybierz repozytorium → sprawdź ustawienia → Deploy.
- **Netlify:** Add new project → Import a Git repository → wybierz GitHub i repozytorium → sprawdź ustawienia → Publish.

Ustawienia w obu usługach: polecenie budowania `npm run build`, katalog z wynikiem `dist`, Node.js 24. Zmienne środowiskowe: tylko dwie wartości statystyk PostHog opisane wyżej.

Repozytorium zawiera materiały instruktora w `docs/`. Nie trafiają one na stronę, bo publikowany jest tylko `dist`. Nie zmieniaj tego katalogu na główny.

## 4. Sprawdzenie zaraz po publikacji (około 5 minut)

Użyj okna prywatnego i wyłącznie przykładowych osób.

1. Adres zaczyna się od `https://`, a u góry widać pasek „Demo”.
2. Otwórz „Oferty”: widać 6 ofert i ilustrację.
3. Wybierz Annę Kowalską, otwórz ofertę „AI Product Manager” i wyślij aplikację.
4. Odśwież stronę. Aplikacja nadal jest na liście „Moje aplikacje”.
5. Zmień osobę na Karolinę Wiśniewską, otwórz „Kandydaci” i zmień etap Anny.
6. Otwórz CV Anny (PDF).
7. Powtórz kroki 1–2 na telefonie.
8. Bez blokady reklam kliknij „Zobacz oferty” na stronie głównej. Po kilku minutach w PostHogu, w Activity, widać kliknięcie i otwarcie strony `/oferty`.

**Wycofaj wersję**, jeśli strona się nie otwiera, brakuje paska „Demo”, aplikacja znika po odświeżeniu albo widać ekran „Coś poszło nie tak”.

## 5. Powrót do poprzedniej wersji

- **Vercel:** Deployments → poprzednia działająca wersja → menu → Instant Rollback → Confirm. Na darmowym planie dostępna jest tylko wersja bezpośrednio poprzednia. Potem nowe wersje nie publikują się same, dopóki tego nie cofniesz przyciskiem Manage.
- **Netlify:** Deploys → poprzednia udana wersja → Publish deploy. Następnie „Lock to stop auto publishing”, żeby kolejna zmiana nie nadpisała powrotu.

Przy pierwszej publikacji nie ma do czego wracać: usuń adres z obiegu i popraw błąd. Powrót nie zmienia danych w przeglądarkach odwiedzających. Jeśli nowsza wersja zmieniła format zapisu, starsza pokaże komunikat i nie nadpisze danych.

Po drugiej publikacji przećwicz powrót raz i zapisz wynik w tabeli.

## 6. Gdy demo nie działa

Reaguje osoba prowadząca projekt.

1. Otwórz adres w oknie prywatnym i przez internet w telefonie. Jeśli tam działa, problem dotyczy jednej przeglądarki: Ustawienia → Eksportuj dane → Resetuj scenariusz.
2. Nie działa nigdzie: sprawdź w panelu hostingu, czy ostatnia publikacja się udała i czy nie przekroczono limitu.
3. Problem zaczął się po nowej wersji: wykonaj powrót (punkt 5), potem kontrolę (punkt 4).
4. W panelu nie ma błędu: sprawdź stronę statusu hostingu i poczekaj.
5. Napisz osobom, które dostały link: „Demo chwilowo nie działa. Dam znać, gdy wróci. Twoje dane zostają w Twojej przeglądarce”.
6. Agentowi podaj adres, godzinę, przeglądarkę i zrzut ekranu. Nie wysyłaj haseł ani prawdziwych danych.

## 7. Skąd wiadomo o awarii

- Vercel domyślnie wysyła e-mail o nieudanej publikacji. W Netlify trzeba to włączyć w powiadomieniach projektu.
- Żadne z tych powiadomień nie sprawdza, czy strona działa. Potrzebny jest osobny monitoring adresu, który wysyła e-mail. Ustaw go po publikacji i wyślij próbne powiadomienie.
- Błędów w przeglądarkach odwiedzających nikt nie zbiera; PostHog zapisuje tylko otwarcia stron i kliknięcia. Widzą oni ekran „Coś poszło nie tak”.

## Historia publikacji

| Data       | Commit                                                         | Adres                                 | Kontrola po publikacji                                                                                      | Próba powrotu |
| ---------- | -------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------- |
| 2026-12-23 | `884942f` + commit „feat: prepare and publish the public demo” | <https://doroboty-ai-fawn.vercel.app> | Automatyczna, w Chromium: pliki zgodne z `dist`, 8 wybranych scenariuszy; bez próby na prawdziwym telefonie | Nie wykonano  |
