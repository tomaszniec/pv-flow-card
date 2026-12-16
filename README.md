# PV Flow Card

An animated energy flow card for Home Assistant: solar, battery, home and grid.

![PV Flow Card preview](docs/preview.png)

- sun arc (`sun.sun`), battery fill level, animation speed follows power
- daily energy tiles (kWh)
- visual editor, a single file with no dependencies

## Installation

### Marketplace (HA 2026.11 or newer)

1. Settings → Marketplace → ⋮ → Add from link.
2. Paste `https://github.com/tomaszniec/pv-flow-card` (the first time, HA asks you to connect GitHub).
3. Install and hard-refresh the browser (Ctrl+Shift+R).

### Older HA (HACS)

HACS → ⋮ → Custom repositories → paste the URL, type **Dashboard**.

### Manual

Copy `dist/pv-flow-card.js` to `/config/www/` and add `/local/pv-flow-card.js` as a JavaScript module resource.

## Configuration

```yaml
type: custom:pv-flow-card
pv_power: sensor.pv_power
battery_power: sensor.battery_power
battery_soc: sensor.battery_soc
grid_power: sensor.grid_power
home_power: sensor.house_consumption
```

| Key | Default | Description |
|---|---|---|
| `pv_power` | required | solar power (W or kW) |
| `battery_power` | | positive = charging |
| `battery_soc` | | state of charge (%) |
| `grid_power` | | positive = import |
| `home_power` | calculated | home consumption |
| `inverter_temp` | | inverter temperature |
| `today_pv`, `today_import`, `today_export`, `today_load` | | daily energy (kWh) |
| `title` | Energy flow | card title |
| `sun` | `sun.sun` | sun entity |
| `max_power` | 8000 | power for the fastest animation (W) |
| `threshold` | 10 | no flow below this power (W) |
| `invert_battery`, `invert_grid` | false | flip the sign |

## Releasing

Add your changes to `CHANGELOG.md`, then `git tag v0.2.1 && git push origin v0.2.1`. GitHub Actions creates the release.

## License and credits

MIT. The house and grid images and the visual inspiration come from [k-flow-card](https://github.com/thekhan1122/k-flow-card) by thekhan1122 (MIT, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
