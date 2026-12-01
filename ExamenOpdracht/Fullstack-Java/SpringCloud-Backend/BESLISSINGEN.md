# Beslissingen

Per week drie tot vijf regels: wat ik gedaan heb, wat nog openstaat, en welke keuze ik gemaakt heb en waarom.

> ✏️ Startversie: herschrijf in je eigen woorden en vul elke week aan.

---

## Week 8 – Analyse

- **Gedaan:** servicegrenzen vastgelegd: recipe, order, inventory, delivery en notification, elk met een eigen database (notification zonder). API-paden afgestemd met de frontend (zie de root-`README.md`, sectie 4; vanaf week 10 `openapi.yaml`).
- **Keuze – geen customer-service:** de klant is de `X-User` uit de header. order-service bewaart bij elke bestelling een *kopie* van de klantnaam en het leveradres. Zo blijft een oude bestelling correct, ook als de klant later verhuist, en heeft order-service geen extra synchrone call nodig.
- **Keuze – voorraad apart van recepten:** een recept beschrijft wat er nodig is, inventory beheert hoeveel er is. Ze veranderen om verschillende redenen en op een ander ritme.
- **Keuze – synchroon vs. asynchroon:** voorraad- en slotcontrole zijn synchroon (Feign), want de klant moet meteen weten of het lukt. Alles na de bevestiging (reserveren, inplannen, melden) gaat via het event `order.confirmed`.
- **Open:** hoe order-service weet welke ingrediënten een recept nodig heeft (kopie van de ingrediëntenlijst in de bestelling, of opvragen bij recipe-service?).

## Week 9 – De services

- **Gedaan:** multi-module `pom.xml` in de root; `docker-compose.yml` met vier PostgreSQL-databases.
- **Keuze – PostgreSQL:** dezelfde database lokaal, in tests (Testcontainers) en in Docker. Zo test ik tegen wat er echt draait.
- **Keuze – root-pom als aggregator:** elke service houdt `spring-boot-starter-parent` als parent; de root-pom bundelt enkel de modules. Elke service blijft zo zelfstandig te bouwen en te deployen.
- **Gedaan:** recipe-service met CRUD voor recepten en ingrediënten, DTO's, één foutobject (`ApiError`) en demodata. US1 werkt: `GET /api/recipes`.
- **Keuze – Spring Boot 4.0.8 i.p.v. 4.2.0:** IntelliJ stelde 4.2.0 voor, maar de case en Spring Cloud 2025.1.x horen bij Boot 4.0.x.
- **Keuze – allergenen op het ingrediënt:** een recept *berekent* zijn allergenen uit zijn ingrediënten. Zo kan een recept nooit een allergeen "vergeten" als je een ingrediënt toevoegt.
- **Keuze – Ingredient is een catalogus met vaste id's:** inventory-service gebruikt hetzelfde `ingredientId` als sleutel voor de voorraad, zonder de tabellen van recipe-service te delen.
- **Keuze – schrijven enkel als MEDEWERKER:** de rol komt uit de header `X-Role`; een andere rol krijgt 403.
- **Getest (23/11):** `mvn test` is groen voor recipe-service; `GET http://localhost:8081/api/recipes` geeft het weekmenu. De frontend toont US1 al tegen de mock-backend met hetzelfde contract.
- **Keuze – integratietest via echte HTTP + Testcontainers:** `RecipeApiTests` start de service op een willekeurige poort met een echte PostgreSQL. Zo test ik statuscodes en JSON precies zoals de frontend ze ziet, niet enkel de Java-methodes.
- **Keuze – demodata voor de huidige week:** de seeder maakt bij het opstarten een menu voor de huidige ISO-week als dat nog niet bestaat. Zo is het menu nooit leeg, ook niet als ik het project een week later opnieuw start.
- **Open:** inventory-service (US4) als volgende, daarna order-, delivery- en notification-service (CRUD).

## Week 10 – US1 van frontend tot backend

- **Gedaan:** de Angular-app praat nu met de echte recipe-service in plaats van met de mock. `npm start` toont het weekmenu uit PostgreSQL.
- **Keuze – dev-proxy i.p.v. CORS in recipe-service:** de frontend roept het relatieve pad `/api/...` aan en de Angular dev-server stuurt dat door (`proxy.conf.json`). De browser ziet één origin, dus geen CORS nodig. CORS hoort volgens de case één keer op de gateway, niet in elke service; zo hoef ik het later niet weer weg te halen.
- **Keuze – mock blijft bruikbaar:** `npm run mock` + `npm run start:mock` gebruikt dezelfde app-code, enkel een andere proxy. De mockdata spiegelt de DemoDataSeeder (zelfde id's, allergenen en foutobject), zodat de frontend niets merkt van de wissel.
- **Gedaan:** `openapi.yaml` in de root van de backend: alle publieke paden voor US1–US6, met body's, responses en foutcodes.
- **Keuze – contract-first:** ik schrijf de spec met de hand vóór de code van US2. Frontend (mock + Angular-modellen) en backend (DTO's) bouwen ernaar. springdoc genereert in week 14 een spec uit de code; die vergelijk ik dan met deze.
- **Keuze – `/internal/**` niet in de spec:** de gateway geeft die paden niet door, dus ze horen niet bij het contract met de frontend.
- **Keuze – `persons` geldt voor de hele box:** één aantal personen voor alle recepten, zoals de case het formuleert ("een aantal recepten en een aantal personen").
- **Keuze – Order bevat een kopie van het leverslot (datum en uren):** zo kan US3 de bestelling tonen zonder call naar delivery-service.
- **Keuze – onbekend slot = 404, vol slot = 409:** "bestaat niet" en "kan nu niet" zijn verschillende fouten; de frontend toont ze anders.
- **Open:** tag `week10-spec` zetten na nalezen; frontend-tests voor `RecipeStore` en de menupagina.

## Week 11 – US2 (frontend eerst)

- **Gedaan:** bestelpagina in Angular (recepten, personen, leverslot, adres, samenvatting), `OrderStore` + `OrderService` + `DeliverySlotService`, en de mock-backend volgens `openapi.yaml` (400/403/404/409). Vanuit het menu kan een klant meteen recepten in zijn box steken.
- **Keuze – de box zit in een store met `providedIn: 'root'`:** de keuze blijft bewaard als de klant tussen menu en bestelpagina wisselt.
- **Keuze – fouten tonen volgens `code`:** de frontend kiest de titel op basis van de foutcode (`INSUFFICIENT_STOCK`, `SLOT_FULL`, ...) en toont `details` (bv. welk ingrediënt ontbreekt). Bij `SLOT_FULL` laadt hij de slots opnieuw en wist hij het gekozen slot.
- **Keuze – volle slots wel tonen, maar uitgeschakeld:** de klant ziet dat het moment bestaat maar volzet is, in plaats van dat het "verdwijnt".
- **Open:** backend voor US2 (inventory, delivery, discovery, internal endpoint in recipe, order-service met Feign).

