# Dopytaj o projekt (prototyp D1, quest Q3.3 Case Forge)

Status: zakres ustalony, budowa nie rozpoczęta. Źródło decyzji: Super Sprint w vaulcie Aleksandry (`3-Projects/doroboty-ai/supersprint/tydzien-2-ponowny-zakup/`, pliki `05-decyzja-prototyp.md`, `04-pomysly.md`, `experiments/bet-pack.md`).

## Intent and scope

### Problem (szansa OP1)

„Zanim zaproszę kogoś na rozmowę, chcę wiedzieć, co ta osoba naprawdę zrobiła sama, bez samodzielnego sprawdzania rzeczy, na których się nie znam.” Rekruter bez technicznego zaplecza nie wie przed rozmową, co kandydat zrobił sam, więc zaprasza po Match Score albo po stylu opisu, a oba są słabymi sygnałami.

### Sygnały, które przesądziły o wyborze

- **Obserwacja (dane):** po 1 czerwca 2026 Match Score 90+ przestał przewidywać kontynuację po pierwszej rozmowie (58% → 18%, S2).
- **Deklaracje (wywiady):** problem zgłasza 3 z 4 rozmówców. F4-04: „Kiedy proszę o konkretny przykład, czasem dopiero wtedy rozumiem, ile osoba zrobiła sama.” F4-12: rekruterce zależy na dopytaniu, nie na kolejnym formularzu.
- **Obserwacja (rynek):** tylko 6,9% firm sprawdza umiejętności przed pierwszą rozmową (S12).

### Rozwiązanie (pomysł I2)

Rekruter zaznacza kandydata, portal zadaje mu 3 pytania o projekt z aplikacji, a rekruter dostaje odpowiedzi ze wskazówką, po czym odróżnić konkret od ogólnika.

Treść wiadomości do kandydata:

> Rekruter z firmy [nazwa] jest zainteresowany Twoją aplikacją na stanowisko [rola]. Zanim umówi rozmowę, chce lepiej poznać projekt, który opisałeś(-aś). Odpowiedz w ciągu 48 godzin na 3 pytania:
>
> 1. Co w tym projekcie zdecydowałeś(-aś) sam(a)?
> 2. Co nie zadziałało i co z tym zrobiłeś(-aś)?
> 3. Jak sprawdziłeś(-aś), że rozwiązanie działa?

Wskazówka dla rekrutera (do dopracowania przy budowie): konkretna odpowiedź opisuje własną decyzję, konkretny błąd i sposób sprawdzenia wyniku; ogólnik to lista narzędzi albo opis bez tego, co kandydat zrobił sam.

### Dla kogo

Główny użytkownik: pracodawca, rekruter bez technicznego zaplecza. Drugi użytkownik: kandydat, który dostaje pytania.

### Zadanie w prototypie (od początku do wyniku)

1. Rekruter (persona Karolina lub Tomasz) otwiera zgłoszenia do ogłoszenia i przy wybranym kandydacie klika „Dopytaj o projekt”; widzi treść 3 pytań i je wysyła.
2. Kandydat (Anna lub Marek) widzi wiadomość z pytaniami i terminem 48 godzin; odpowiada tekstem albo odmawia.
3. Rekruter widzi odpowiedzi obok aplikacji, ze wskazówką; klika „Zaproś na rozmowę” albo „Odłóż” i zapisuje jedno zdanie „dlaczego”.

## Design and reuse

Ekrany budować w design systemie repozytorium (Poster People, zgodnie z README/CLAUDE.md/AGENTS.md) i istniejących komponentach; przed budową sprawdzić z agentem, które ekrany, dane i komponenty da się wykorzystać (krok 3 questa).

## Acceptance criteria

- Całą ścieżkę z punktów 1–3 da się przejść, przełączając persony.
- Decyzja rekrutera trafia do istniejącego zapisu decyzji pracodawcy.
- Wcześniejsze funkcje potrzebne w ścieżce (publikacja, aplikowanie, decyzja pracodawcy) nadal działają.
- Odmowa kandydata jest widoczna u rekrutera jako odmowa, nie jako brak danych.

## Co jest symulacją

- Pytania nie są nigdzie wysyłane; stan zostaje w przeglądarce (localStorage).
- Treść pytań i wskazówek jest przygotowana z góry, nie generowana przez AI.

## Czego prototyp nie sprawdza

Czy funkcja pomaga rekruterowi i czy firmy częściej kupią kolejne ogłoszenie. To sprawdziłby test T1 (concierge, 2–3 firmy, połowa zaznaczonych kandydatów dostaje pytania); testu nie przeprowadzono.

## Implementation decisions (variant 2: "Pytania" tab)

Branch `feat/dopytaj-o-projekt`. The user chose placement variant 2 in chat on 2026-12-16; the content (three fixed questions, 48h deadline, decline, recruiter hint, invite/defer with a one-sentence reason) comes from the sections above.

### Affected routes and owners

- `/#/app/kandydaci/:id` (EMP-08) and `/#/app/aplikacje/:id` (CAN-15): shared ApplicationRecord gains a third RecordSheet section "Pytania". RecordSheet gains optional controlled `value`/`onValueChange` so the employer's "Dopytaj o projekt" button in the Answer panel can open the Questions panel.
- `/#/app/kandydaci` (EMP-07) and `/#/app/aplikacje` (CAN-14): inquiry status tag next to the stage.
- `/#/app` (CAN-01): candidate tile "Pytania do odpowiedzi".
- Domain: optional `inquiry` on an application in `model.ts` (Zod), so existing version-1 saves and imports stay valid. No new route.
- Source families: C01 actions, C02 fields, C19 feedback, C22 reading typography via existing RecordSheet/ProcessTimeline recipes. Tabs, questions and decisions are host extensions, not reference variants.

### Behaviour

- Employer can ask once per application while the stage is `submitted` or `reviewed`. Sending does not change the stage; it adds history entries derived from the inquiry (no fake stage events).
- Candidate answers all three questions (each non-empty) or declines after confirmation, before the 48h deadline and while the application is not terminal. After the deadline the recruiter sees "Brak odpowiedzi w terminie", distinct from a decline.
- After a response, decline or expiry the employer sees answers (or the explicit decline), a hint on concrete vs. generic answers, and decides with a required one-sentence reason:
  - "Zaproś na rozmowę" uses the existing stage operation: `submitted → reviewed` (if needed) `→ interview_invited`, with the reason as the employer note on the invitation event. This is the existing employer decision record.
  - "Odłóż" (assumption: put aside, not reject) keeps the current stage and stores the decision with its reason on the inquiry; it appears in the employer history only. Normal stage actions remain available afterwards.
- Reason and recruiter hint are employer-only. The candidate sees their own questions/answers and history entries for questions and their response, never the reason or a deferral.
- Unsent candidate answers live in component state (survive tab switches, not reload).

### Acceptance criteria (in addition to those above)

- Tabs remain keyboard operable; the Questions tab opens by default when the candidate has a pending inquiry or the employer has an undecided response.
- Validation errors are inline, announced and focus the first invalid field; successful actions announce and move focus to a surviving element.
- Layout wraps at 1280/950/390/320px without horizontal overflow.
- Existing journeys (publish, apply, stage decisions, withdrawal, import/reset) still pass in ./scripts/verify.

## Follow-up change: always-visible tab and pink marker (2026-12-16)

The user chose a combined variant after comparing options in chat: the employer always sees the "Pytania" tab; when asking is unavailable it shows a sentence explaining why (instead of a greyed-out button, which keyboard and screen-reader users miss). The candidate tab still appears only once questions exist and then stays. History entries for questions stay visible to both roles. A pink `ActionMarker` (not green, which means a high MatchScore here) with text marks pending questions on the candidate's "Moje aplikacje" navigation item and application card.

## Validation and review (2026-12-16)

### Executed

- Node 24.24.0, Playwright Chromium (headless shell 153) installed with the user's approval. `./scripts/verify` exited 0: formatting, design-system check (67 kit files unchanged), lint, types, 34 unit tests (7 new for inquiries), baseline packet, build (existing chunk-size warning) and 37 Chromium journeys (3 new).
- New journeys: full ask → validate → answer → invite path with focus, reload, list/dashboard tags, Axe on the record and reason/hint absent for the candidate; decline confirm/cancel focus, explicit decline at the employer, deferral keeping the stage and staying private; expiry distinct from decline, long content and no element past the right edge at 1280/950/390/320px for candidate and employer labels, Axe on the record.
- Manual run in the dev server at 1280px and 320px covered the invite path, validation and focus; no console errors.

### Failures found and fixed during verification

- First full run: 5 journeys failed. Four existing ones (candidate CV tab, PDF continuity) because the candidate view pinned the controlled tab to "answer" when no inquiry existed, so the CV tab could not be selected; fixed by always passing the controlled state.
- The new overflow journey found the third tab label running past the viewport at 390px ("Pytania (czeka na odpowiedź)") and at 320px ("Pytania (do decyzji)"). Both roles now use "Pytania (nowe)", and narrow screens (<=600px) reduce tab gap/padding. Rerun passed.

### Follow-up change checks

- `./scripts/verify` exited 0 again after the follow-up change: 34 unit tests, 37 Chromium journeys. The question journeys now also assert the navigation marker's accessible name "Moje aplikacje (pytania do odpowiedzi: 1)", its pink fill (rgb(255, 144, 232)), its removal after answering, the employer tab's explanation at the interview stage without questions and no candidate tab in that case.
- Isolated Playwright screenshots (not the user's browser data) at 1280px and 390px with the mobile menu open: marker inside the active ink navigation item and on the card tag, no clipping. Saved only in the session scratchpad, not in the repository.

### Not established

- No paired comparison with the kit on port 8952, no human acceptance, no CI run.

### Review pass

Reviewed the full diff. Fixed: gendered reason placeholder; ISO dates compared as parsed times; stale "Odłożono" list tag after a later stage change; hint changed from a nested `aside` landmark to a plain block; the two issues above. Open assumption to confirm with the product owner: "Odłóż" means put aside (stage unchanged), not reject.
