/* pv-flow-card v0.1.0 - przepływ energii: PV, bateria, dom, sieć */
const NODES = {
  inv:  { x: 200, y: 170, c: '#e6edf7', icon: 'mdi:solar-power-variant', label: 'Falownik' },
  pv:   { x: 200, y: 68,  c: '#ffb627', icon: 'mdi:solar-panel-large',   label: 'PV' },
  bat:  { x: 58,  y: 170, c: '#3ddc97', icon: 'mdi:battery',             label: 'Bateria' },
  grid: { x: 342, y: 170, c: '#a78bfa', icon: 'mdi:transmission-tower',  label: 'Sieć' },
  home: { x: 200, y: 278, c: '#38c6f4', icon: 'mdi:home-lightning-bolt', label: 'Dom' },
};
// Każda ścieżka jest rysowana od źródła do falownika (lub z falownika do domu)
const PATHS = {
  pv:   'M200 98 L200 140',
  bat:  'M88 170 L170 170',
  grid: 'M312 170 L230 170',
  home: 'M200 200 L200 248',
};

class PvFlowCard extends HTMLElement {
  static getStubConfig() {
    return {
      pv_power: 'sensor.pv_power',
      battery_power: 'sensor.battery_power',
      battery_soc: 'sensor.battery_soc',
      grid_power: 'sensor.grid_power',
      home_power: 'sensor.house_consumption',
    };
  }

  // edytor wizualny budowany przez Home Assistant
  static getConfigForm() {
    const entity = (name, required = false) => ({ name, required, selector: { entity: { domain: 'sensor' } } });
    const labels = {
      title: 'Tytuł', pv_power: 'Moc PV', battery_power: 'Moc baterii', battery_soc: 'Naładowanie baterii (SOC)',
      grid_power: 'Moc sieci', home_power: 'Zużycie domu', inverter_temp: 'Temperatura falownika',
      today_pv: 'Produkcja dziś', today_import: 'Pobór dziś', today_export: 'Oddane dziś', today_load: 'Zużycie dziś',
      max_power: 'Moc maksymalna (W)', threshold: 'Próg przepływu (W)',
      invert_battery: 'Odwróć znak baterii', invert_grid: 'Odwróć znak sieci',
    };
    return {
      schema: [
        { name: 'title', selector: { text: {} } },
        entity('pv_power', true),
        ...['battery_power', 'battery_soc', 'grid_power', 'home_power', 'inverter_temp',
          'today_pv', 'today_import', 'today_export', 'today_load'].map((n) => entity(n)),
        { name: 'max_power', selector: { number: { min: 100, mode: 'box' } } },
        { name: 'threshold', selector: { number: { min: 0, mode: 'box' } } },
        { name: 'invert_battery', selector: { boolean: {} } },
        { name: 'invert_grid', selector: { boolean: {} } },
      ],
      computeLabel: (s) => labels[s.name],
    };
  }

  setConfig(config) {
    if (!config.pv_power) throw new Error('pv-flow-card: podaj encję pv_power');
    this._config = { title: 'Przepływ energii', threshold: 10, max_power: 8000, ...config };
    this._build();
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  getCardSize() { return 7; }

  _build() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const node = ([k, n]) => `
      <g class="node" id="n-${k}" style="--c:${n.c}" tabindex="0" role="button" aria-label="${n.label}">
        <circle class="bg" cx="${n.x}" cy="${n.y}" r="30"/>
        ${k === 'bat' ? `<circle id="soc" cx="${n.x}" cy="${n.y}" r="30" pathLength="100" transform="rotate(-90 ${n.x} ${n.y})"/>` : ''}
        <foreignObject x="${n.x - 30}" y="${n.y - 30}" width="60" height="60">
          <div class="in"><ha-icon icon="${n.icon}"></ha-icon><b id="v-${k}"></b></div>
        </foreignObject>
      </g>`;
    const label = (x, y, id, anchor = 'middle') =>
      `<text id="${id}" x="${x}" y="${y}" text-anchor="${anchor}"></text>`;

    root.innerHTML = `
      <style>
        ha-card { background: #0f1b2d; color: #e6edf7; padding: 16px; overflow: hidden; }
        h2 { margin: 0; font-size: 16px; font-weight: 600; }
        svg { display: block; width: 100%; max-width: 480px; margin: auto; }
        text { fill: #93a4bd; font-size: 12px; }
        .arc { fill: none; stroke: #ffb627; stroke-opacity: .3; stroke-dasharray: 2 6; }
        #sun { fill: #ffb627; }
        .track, .flow { fill: none; stroke-width: 4; stroke-linecap: round; }
        .track { stroke: #22324b; }
        .flow { stroke-dasharray: 2 12; opacity: 0; animation: run 1s linear infinite; }
        .flow.on { opacity: 1; }
        .flow.rev { animation-direction: reverse; }
        @keyframes run { to { stroke-dashoffset: -14; } }
        @media (prefers-reduced-motion: reduce) { .flow { animation: none; } }
        .node { cursor: pointer; outline: none; }
        .bg { fill: #16253c; stroke: var(--c); stroke-width: 2; }
        .node:focus-visible .bg { stroke-width: 4; }
        #n-bat .bg { stroke: #22324b; stroke-width: 4; }
        #soc { fill: none; stroke: var(--c); stroke-width: 4; stroke-dasharray: 0 100; }
        .in { height: 60px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--c); }
        ha-icon { --mdc-icon-size: 22px; }
        b { font-size: 11px; color: #e6edf7; white-space: nowrap; }
        .stats { display: flex; gap: 8px; }
        .stats div { flex: 1; border-top: 2px solid var(--c); padding-top: 6px; font-size: 11px; color: #93a4bd; }
        .stats strong { display: block; font-size: 15px; color: #e6edf7; }
      </style>
      <ha-card>
        <h2></h2>
        <svg viewBox="0 0 400 335">
          <path class="arc" d="M30 100 Q200 -52 370 100"/>
          <circle id="sun" r="7" visibility="hidden"/>
          ${Object.entries(PATHS).map(([k, d]) =>
            `<path class="track" d="${d}"/><path class="flow" id="f-${k}" d="${d}" stroke="${NODES[k].c}"/>`).join('')}
          ${Object.entries(NODES).map(node).join('')}
          ${label(240, 72, 'l-pv', 'start')}
          ${label(58, 218, 'l-bat')}
          ${label(342, 218, 'l-grid')}
          ${label(200, 326, 'l-home')}
        </svg>
        <div class="stats"></div>
      </ha-card>`;

    root.querySelector('h2').textContent = this._config.title;

    const entities = {
      pv: this._config.pv_power, bat: this._config.battery_soc || this._config.battery_power,
      grid: this._config.grid_power, home: this._config.home_power, inv: this._config.inverter_temp,
    };
    for (const [k, id] of Object.entries(entities)) {
      const el = root.getElementById(`n-${k}`);
      const open = () => id && this.dispatchEvent(new CustomEvent('hass-more-info', {
        detail: { entityId: id }, bubbles: true, composed: true,
      }));
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => e.key === 'Enter' && open());
    }
  }

  _num(id) {
    const s = id && this._hass.states[id];
    if (!s) return null;
    const v = parseFloat(s.state);
    if (!Number.isFinite(v)) return null;
    return s.attributes.unit_of_measurement === 'kW' ? v * 1000 : v;
  }

  _fmt(w) {
    if (w === null) return '—';
    const a = Math.abs(w);
    return a >= 1000 ? `${(a / 1000).toFixed(2)} kW` : `${Math.round(a)} W`;
  }

  _flow(key, watts, reverse) {
    const el = this.shadowRoot.getElementById(`f-${key}`);
    const on = watts !== null && Math.abs(watts) > this._config.threshold;
    el.classList.toggle('on', on);
    el.classList.toggle('rev', !!reverse);
    if (!on) return;
    // więcej mocy = szybsze kropki (0,3–2 s)
    const load = Math.min(Math.abs(watts) / this._config.max_power, 1);
    const dur = `${(2 - 1.7 * Math.sqrt(load)).toFixed(1)}s`;
    if (el.style.animationDuration !== dur) el.style.animationDuration = dur;
  }

  _text(id, value) {
    this.shadowRoot.getElementById(id).textContent = value;
  }

  _update() {
    const c = this._config;
    const pv = this._num(c.pv_power);
    let bat = this._num(c.battery_power);   // + ładowanie, - rozładowanie
    let grid = this._num(c.grid_power);     // + pobór, - oddawanie
    if (bat !== null && c.invert_battery) bat = -bat;
    if (grid !== null && c.invert_grid) grid = -grid;
    let home = this._num(c.home_power);
    if (home === null && !c.home_power && pv !== null) {
      home = Math.max(pv + (grid || 0) - (bat || 0), 0);
    }
    const soc = this._num(c.battery_soc);
    const temp = this._num(c.inverter_temp);

    this._text('v-pv', this._fmt(pv));
    this._text('v-bat', soc === null ? '—' : `${Math.round(soc)}%`);
    this._text('v-grid', this._fmt(grid));
    this._text('v-home', this._fmt(home));
    this._text('v-inv', temp === null ? '' : `${Math.round(temp)}°C`);

    const idle = (w) => w === null || Math.abs(w) <= c.threshold;
    this._text('l-pv', 'Produkcja');
    this._text('l-bat', idle(bat) ? 'Bateria' : `${bat > 0 ? 'Ładuje' : 'Oddaje'} ${this._fmt(bat)}`);
    this._text('l-grid', idle(grid) ? 'Sieć' : grid > 0 ? 'Pobór z sieci' : 'Oddawanie');
    this._text('l-home', 'Zużycie domu');

    this._flow('pv', pv, false);
    this._flow('bat', bat, bat > 0);     // ładowanie: z falownika do baterii
    this._flow('grid', grid, grid < 0);  // eksport: z falownika do sieci
    this._flow('home', home, false);

    const ring = this.shadowRoot.getElementById('soc');
    const level = Math.max(0, Math.min(soc || 0, 100));
    ring.style.strokeDasharray = `${level} 100`;
    ring.style.stroke = level <= 20 ? '#ff6b6b' : level <= 50 ? '#ffb627' : '#3ddc97';

    this._sun();
    this._stats();
  }

  _sun() {
    const s = this._hass.states[this._config.sun || 'sun.sun'];
    const dot = this.shadowRoot.getElementById('sun');
    const up = s && s.state === 'above_horizon';
    dot.setAttribute('visibility', up ? 'visible' : 'hidden');
    if (!up) return;
    const set = Date.parse(s.attributes.next_setting);
    const rise = Date.parse(s.attributes.next_rising) - 86400000;
    const t = Math.max(0, Math.min((Date.now() - rise) / (set - rise), 1));
    if (!Number.isFinite(t)) return;
    // punkt na krzywej Béziera M30 100 Q200 -52 370 100
    dot.setAttribute('cx', 30 + 340 * t);
    dot.setAttribute('cy', 100 - 304 * t * (1 - t));
  }

  _stats() {
    const c = this._config;
    const items = [
      [c.today_pv, 'Produkcja dziś', NODES.pv.c],
      [c.today_import, 'Pobór dziś', NODES.grid.c],
      [c.today_export, 'Oddane dziś', NODES.bat.c],
      [c.today_load, 'Zużycie dziś', NODES.home.c],
    ].filter(([id]) => id);
    this.shadowRoot.querySelector('.stats').innerHTML = items.map(([id, name, color]) => {
      const v = parseFloat(this._hass.states[id]?.state);
      return `<div style="--c:${color}"><strong>${Number.isFinite(v) ? v.toFixed(1) + ' kWh' : '—'}</strong>${name}</div>`;
    }).join('');
  }
}

if (!customElements.get('pv-flow-card')) customElements.define('pv-flow-card', PvFlowCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'pv-flow-card',
  name: 'PV Flow Card',
  description: 'Animowany przepływ energii: PV, bateria, dom, sieć',
});
