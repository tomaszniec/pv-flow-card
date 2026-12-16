# PV Flow Card

Karta Home Assistant z animowanym przepływem energii: PV, bateria, dom i sieć.

![Podgląd karty PV Flow Card](docs/preview.png)

- łuk słońca (`sun.sun`), pierścień SOC, szybkość animacji zależna od mocy
- kafelki z dzienną energią (kWh)
- edytor wizualny, jeden plik bez zależności

## Instalacja

### Marketplace (HA 2026.11 lub nowszy)

1. Ustawienia → Marketplace → ⋮ → Add from link.
2. Wklej `https://github.com/tomaszniec/pv-flow-card` (przy pierwszym razie HA poprosi o połączenie z GitHubem).
3. Zainstaluj i odśwież przeglądarkę (Ctrl+Shift+R).

### Starsze HA (HACS)

HACS → ⋮ → Custom repositories → wklej adres, typ **Dashboard**.

### Ręcznie

Skopiuj `dist/pv-flow-card.js` do `/config/www/` i dodaj zasób `/local/pv-flow-card.js` (moduł JavaScript).

## Konfiguracja

```yaml
type: custom:pv-flow-card
pv_power: sensor.pv_power
battery_power: sensor.battery_power
battery_soc: sensor.battery_soc
grid_power: sensor.grid_power
home_power: sensor.house_consumption
```

| Klucz | Domyślnie | Opis |
|---|---|---|
| `pv_power` | wymagane | moc PV (W lub kW) |
| `battery_power` | | dodatnia = ładowanie |
| `battery_soc` | | naładowanie (%) |
| `grid_power` | | dodatnia = pobór |
| `home_power` | wyliczane | zużycie domu |
| `inverter_temp` | | temperatura falownika |
| `today_pv`, `today_import`, `today_export`, `today_load` | | energia dzienna (kWh) |
| `title` | Przepływ energii | tytuł karty |
| `sun` | `sun.sun` | encja słońca |
| `max_power` | 8000 | moc dla najszybszej animacji (W) |
| `threshold` | 10 | poniżej tej mocy brak przepływu (W) |
| `invert_battery`, `invert_grid` | false | odwrócenie znaku |

## Wydawanie nowej wersji

Dopisz zmiany w `CHANGELOG.md`, potem `git tag v0.1.1 && git push origin v0.1.1`. GitHub Actions utworzy wydanie.

## Licencja

MIT. Wygląd inspirowany [k-flow-card](https://github.com/thekhan1122/k-flow-card).
