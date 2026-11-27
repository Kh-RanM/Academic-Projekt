// Globale Referenzen
const calendar      = document.getElementById('calendar');
const yearSelect    = document.getElementById('yearSelect');
const yearDisplay   = document.getElementById('yearDisplay');
const currentYear   = new Date().getFullYear();
const wochentage    = ['KW','Mo','Di','Mi','Do','Fr','Sa','So'];

// Wird per fetch() gefüllt
let feiertageConfig = null;

// 1) Feiertagsdaten aus JSON laden
async function loadFeiertageJson() {
  try {
    const res = await fetch('feiertage.json');
    if (!res.ok) throw new Error(res.statusText);
    feiertageConfig = await res.json();
  } catch (e) {
    console.error('Feiertags-JSON konnte nicht geladen werden:', e);
    feiertageConfig = { statisch: [], dynamisch: [] };
  }
}

// 2) Jahresauswahl befüllen
function populateYearSelect() {
  for (let y = 2000; y <= 2099; y++) {
    const opt = document.createElement('option');
    opt.value       = y;
    opt.textContent = y;
    if (y === currentYear) opt.selected = true;
    yearSelect.appendChild(opt);
  }
}

// 3) Event-Listener setzen
function setUpEventListeners() {
  yearSelect.addEventListener('change', () => erstelleKalender(+yearSelect.value));
  document.getElementById('resetBtn')
          .addEventListener('click', () => {
            yearSelect.value = currentYear;
            erstelleKalender(currentYear);
          });
  document.getElementById('popup-close')
          .addEventListener('click', () => {
            document.getElementById('popup').classList.add('hidden');
          });
  document.getElementById('toggleTopbar')
          .addEventListener('click', () => {
            const topbar = document.getElementById('topbar');
            if (topbar.style.display === 'none') {
              topbar.style.display = 'block';
            } else {
              topbar.style.display = 'none';
            }
          });
  document.getElementById('fab-reset')
          .addEventListener('click', () => {
            yearSelect.value = currentYear;
            erstelleKalender(currentYear);
          });
}

// 4) Berechnung der Feiertage auf Basis von feiertageConfig
function berechneFeiertage(jahr) {
  const statisch = feiertageConfig.statisch.map(f => ({
    name:  f.name,
    datum: new Date(jahr, f.monat - 1, f.tag)
  }));

  const ostern = berechneOstersonntag(jahr);
  const dynamisch = feiertageConfig.dynamisch.map(name => {
    let datum = null;
    switch (name) {
      case 'Karfreitag':      datum = verschiebeDatum(ostern, -2); break;
      case 'Ostermontag':     datum = verschiebeDatum(ostern,  1); break;
      case 'Himmelfahrt':     datum = verschiebeDatum(ostern, 39); break;
      case 'Pfingstmontag':   datum = verschiebeDatum(ostern, 50); break;
      case 'Buß- und Bettag': datum = berechneBussUndBettag(jahr); break;
    }
    return datum ? { name, datum } : null;
  }).filter(x => x);

  return [...statisch, ...dynamisch];
}

// 5) Hilfsfunktionen
function getISOWeekNumber(date) {
  const tmp    = new Date(date);
  const dayNum = tmp.getDay() || 7;
  tmp.setDate(tmp.getDate() + 4 - dayNum);
  const yearStart = new Date(tmp.getFullYear(), 0, 1);
  return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
}

function berechneOstersonntag(jahr) {
  const a = jahr % 19,
        b = Math.floor(jahr/100),
        c = jahr % 100,
        d = Math.floor(b/4),
        e = b % 4,
        f = Math.floor((b + 8)/25),
        g = Math.floor((b - f + 1)/3),
        h = (19*a + b - d - g + 15) % 30,
        i = Math.floor(c/4),
        k = c % 4,
        l = (32 + 2*e + 2*i - h - k) % 7,
        m = Math.floor((a + 11*h + 22*l)/451),
        month = Math.floor((h + l - 7*m + 114)/31),
        day   = ((h + l - 7*m + 114) % 31) + 1;
  return new Date(jahr, month-1, day);
}

function verschiebeDatum(datum, tage) {
  const n = new Date(datum);
  n.setDate(n.getDate() + tage);
  return n;
}

function berechneBussUndBettag(jahr) {
  const nov23    = new Date(jahr, 10, 23),
        wochentg = nov23.getDay(),
        diff     = (wochentg >= 3) ? wochentg - 3 : 7 - (3 - wochentg);
  return new Date(jahr, 10, 23 - diff - 7);
}

// 6) Popup-Funktion
function zeigePopup(text) {
  const popup     = document.getElementById('popup');
  const popupText = document.getElementById('popup-text');
  popupText.textContent = text;
  popup.classList.remove('hidden');
}

// 7) Kalender rendern
function erstelleKalender(jahr) {
  calendar.innerHTML   = '';
  yearDisplay.textContent = jahr;
  document.title       = 'Kalender für ' + jahr;

  const feiertage = berechneFeiertage(jahr);
  const today      = new Date();

  for (let m = 0; m < 12; m++) {
    const monat    = new Date(jahr, m);
    const div      = document.createElement('div');
    div.className  = 'month';
    const name     = monat.toLocaleString('de-DE', { month: 'long' });
    div.innerHTML  = `<h3>${name}</h3>`;

    const labelRow = document.createElement('div');
    labelRow.className = 'labels';
    wochentage.forEach(wt => {
      const lbl = document.createElement('div');
      lbl.textContent = wt;
      labelRow.appendChild(lbl);
    });
    div.appendChild(labelRow);

    const daysWrapper = document.createElement('div');
    daysWrapper.className = 'days';
    const daysInMonth = new Date(jahr, m+1, 0).getDate();

    let currentWeek = null, row = [], firstWeek = true;

    for (let d = 1; d <= daysInMonth; d++) {
      const date     = new Date(jahr, m, d);
      const wd       = date.getDay() === 0 ? 7 : date.getDay();

      if (!row.length || wd === 1) {
        if (row.length) {
          const kwCell = document.createElement('div');
          kwCell.className = 'day kw-col';
          kwCell.textContent = currentWeek;
          daysWrapper.appendChild(kwCell);
          row.forEach(c => daysWrapper.appendChild(c));
          firstWeek = false;
        }
        row = [];
        currentWeek = getISOWeekNumber(date);
        const emptyStart = wd === 1 ? 0 : wd - 1;
        for (let e = 0; e < emptyStart; e++) {
          const empty = document.createElement('div');
          empty.className = 'day out-of-kw';
          row.push(empty);
        }
      }

      const cell = document.createElement('div');
      cell.className = 'day';
      cell.textContent = d;

      // entfernt: keine automatische Markierung von out-of-kw um Feiertage korrekt darzustellen

const fh = feiertage.find(f =>
  f.datum instanceof Date &&
  f.datum.getFullYear() === date.getFullYear() &&
  f.datum.getMonth() === date.getMonth() &&
  f.datum.getDate() === date.getDate()
);


      if (fh) {
        cell.classList.add('holiday');
        cell.title = fh.name;
        cell.addEventListener('click', () => zeigePopup(`Feiertag: ${fh.name}`));
      }

      if (today.getFullYear()===jahr && today.getMonth()===m && today.getDate()===d) {
        cell.classList.add('today');
      }

      row.push(cell);
    }

    if (row.length) {
      const kwCell = document.createElement('div');
      kwCell.className = 'day kw-col';
      kwCell.textContent = currentWeek;
      daysWrapper.appendChild(kwCell);
      row.forEach(c => daysWrapper.appendChild(c));
    }

    div.appendChild(daysWrapper);
    calendar.appendChild(div);
  }
}

// 8) Init nach DOM ready
document.addEventListener('DOMContentLoaded', async () => {
  await loadFeiertageJson();
  populateYearSelect();
  setUpEventListeners();
  erstelleKalender(currentYear);
});
