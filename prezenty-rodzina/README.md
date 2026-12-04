# Świąteczne listy prezentów (Netlify + Netlify Blobs)

Aplikacja bez kont: rodzina dostaje jeden link, każdy wpisuje imię i ma własną listę.
Dzieci bez telefonu mają listy prowadzone przez rodziców. Dane trzyma Netlify Blobs
(wbudowana baza Netlify, nie wymaga osobnej rejestracji ani konfiguracji).

## Wdrożenie (wersja z GitHubem, najprostsza)
1. Wrzuć ten folder do nowego repozytorium na GitHubie.
2. Na https://app.netlify.com wybierz „Add new site” → „Import an existing project” i wskaż repozytorium.
3. Ustawienia zostaw domyślne (netlify.toml wszystko ustawia) i kliknij „Deploy”.
4. Otwórz adres strony, kliknij „Załóż listę rodziny” i wyślij link rodzinie.

## Wdrożenie z terminala
    npm install
    npm install -g netlify-cli
    netlify login
    netlify deploy --prod --build

Uwaga: samo przeciągnięcie folderu na Netlify Drop nie wystarczy, bo funkcja potrzebuje zainstalowanych zależności.

## Jak to działa
- Rodzina to losowy 10-znakowy kod w adresie (?r=...). Kto zna link, widzi listy.
- Każda osoba dostaje w przeglądarce tajny klucz do swojej listy. Serwer sprawdza go przy każdej zmianie.
- Właściciel listy nie dostaje od serwera informacji o rezerwacjach swoich prezentów.
- Prezenty i imiona można edytować (ikona ✎), a przy każdym prezencie da się dopisać uwagi, np. rozmiar lub kolor.
- Przycisk „Kopiuj mój dostęp na inne urządzenie” przenosi klucze na inny telefon.

## Ograniczenia
- Link do rodziny jest jedyną ochroną przed osobami z zewnątrz, więc nie publikuj go.
- Dwie zmiany zapisane w tej samej sekundzie mogą się nadpisać (przy rodzinie praktycznie się nie zdarza).
- Test logiki serwera: node test.mjs
