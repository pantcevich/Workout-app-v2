(function initHealthModule() {
  const HEALTH_CACHE_KEY = 'wm_health_cache_v1';
  let healthRows = [];

  function todayRu() {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}.${mm}.${d.getFullYear()}`;
  }

  function ruToIso(ru) {
    const m = String(ru || '').trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (!m) return '';
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }

  function isoToRu(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return '';
    return `${m[3].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[1]}`;
  }

  function getEl(id) {
    return document.getElementById(id);
  }

  function setStatusHint(text) {
    const el = getEl('healthStatusHint');
    if (el) el.textContent = text || '';
  }

  function normalizeKey(s) {
    return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function getRowVal(row, aliases) {
    if (!row || typeof row !== 'object') return '';
    const normAliases = aliases.map(normalizeKey);
    const keys = Object.keys(row);
    for (let i = 0; i < keys.length; i++) {
      if (normAliases.includes(normalizeKey(keys[i]))) {
        return row[keys[i]] == null ? '' : String(row[keys[i]]).trim();
      }
    }
    return '';
  }

  function readCachedRows() {
    try {
      const raw = localStorage.getItem(HEALTH_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeCachedRows(rows) {
    try {
      localStorage.setItem(HEALTH_CACHE_KEY, JSON.stringify(Array.isArray(rows) ? rows : []));
    } catch (_) {}
  }

  function applyRowToForm(dateRu) {
    const keyIso = ruToIso(dateRu);
    const found = healthRows.find((r) => {
      const rd = getRowVal(r, ['дата']);
      return ruToIso(rd) === keyIso && keyIso !== '';
    }) || null;

    const sleepDur = getEl('healthSleepDuration');
    const sleepDeep = getEl('healthSleepDeepPct');
    const activeCal = getEl('healthActiveCalories');
    const steps = getEl('healthSteps');
    const extraAct = getEl('healthExtraActivity');
    const extraDur = getEl('healthExtraDuration');
    const bp = getEl('healthBloodPressure');
    const pulse = getEl('healthPulse');
    const spo2 = getEl('healthSpo2');
    const actLevel = getEl('healthActivityLevel');

    if (!found) {
      if (sleepDur) sleepDur.value = '';
      if (sleepDeep) sleepDeep.value = '';
      if (activeCal) activeCal.value = '';
      if (steps) steps.value = '';
      if (extraAct) extraAct.value = '';
      if (extraDur) extraDur.value = '';
      if (bp) bp.value = '';
      if (pulse) pulse.value = '';
      if (spo2) spo2.value = '';
      if (actLevel) actLevel.value = '';
      setStatusHint('Новая запись');
      return;
    }

    if (sleepDur) sleepDur.value = getRowVal(found, ['сон продолжительность']);
    if (sleepDeep) {
      const rawPct = getRowVal(found, ['сон % глубокой фазы']).replace('%', '').replace(',', '.').trim();
      sleepDeep.value = rawPct;
    }
    if (activeCal) activeCal.value = getRowVal(found, ['активных калорий за день']).replace(/\s+/g, '');
    if (steps) steps.value = getRowVal(found, ['шагов за день']).replace(/\s+/g, '');
    if (extraAct) extraAct.value = getRowVal(found, ['доп. активность', 'доп активность']);
    if (extraDur) extraDur.value = getRowVal(found, ['доп активность часов']);
    if (bp) bp.value = getRowVal(found, ['давление']);
    if (pulse) pulse.value = getRowVal(found, ['пульс']);
    if (spo2) spo2.value = getRowVal(found, ['сатурация']);
    if (actLevel) {
      const lv = getRowVal(found, ['уровень дневной активности']);
      actLevel.value = lv;
    }
    setStatusHint('Запись найдена в таблице');
  }


  function formatDurationHhMm(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const colonMatch = s.match(/^(\d{1,3})\s*:\s*(\d{1,2})$/);
    if (colonMatch) {
      const h = String(parseInt(colonMatch[1], 10));
      const m = colonMatch[2].padStart(2, '0');
      return `${h}:${m}`;
    }
    const digits = s.replace(/\D+/g, '');
    if (digits.length === 3) {
      return `${parseInt(digits.slice(0, 1), 10)}:${digits.slice(1)}`;
    }
    if (digits.length === 4) {
      return `${parseInt(digits.slice(0, 2), 10)}:${digits.slice(2)}`;
    }
    return s;
  }

  function bindDurationInput(inputEl) {
    if (!inputEl) return;
    const applyFormat = () => {
      const formatted = formatDurationHhMm(inputEl.value);
      if (formatted && formatted !== inputEl.value) {
        inputEl.value = formatted;
      }
    };
    inputEl.addEventListener('blur', applyFormat);
    inputEl.addEventListener('change', applyFormat);
  }


  function formatBloodPressure(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const slashMatch = s.match(/^(\d{2,3})\s*[/\\-]\s*(\d{2,3})$/);
    if (slashMatch) {
      return `${parseInt(slashMatch[1], 10)}/${parseInt(slashMatch[2], 10)}`;
    }
    const digits = s.replace(/\D+/g, '');
    if (digits.length === 5) {
      // e.g. 980 -> no, 12078 -> 120/78, 98075 -> 98/075 (rare)
      const sys = parseInt(digits.slice(0, 3), 10);
      if (sys >= 130 && digits[2] === '7' || digits[2] === '8' || digits[2] === '9') {
        return `${parseInt(digits.slice(0, 2), 10)}/${parseInt(digits.slice(2), 10)}`;
      }
      return `${sys}/${parseInt(digits.slice(3), 10)}`;
    }
    if (digits.length === 6) {
      return `${parseInt(digits.slice(0, 3), 10)}/${parseInt(digits.slice(3), 10)}`;
    }
    if (digits.length === 4) {
      // e.g. 1278 -> 120/78? No, safer to split 2/2 or 3/1 only if unambiguous; 9875 -> 98/75
      return `${parseInt(digits.slice(0, 2), 10)}/${parseInt(digits.slice(2), 10)}`;
    }
    return s;
  }

  function bindBloodPressureInput(inputEl) {
    if (!inputEl) return;
    const applyFormat = () => {
      const formatted = formatBloodPressure(inputEl.value);
      if (formatted && formatted !== inputEl.value) {
        inputEl.value = formatted;
      }
    };
    inputEl.addEventListener('blur', applyFormat);
    inputEl.addEventListener('change', applyFormat);
  }

  function collectFormRow() {
    const dateInput = getEl('healthDate');
    const dateRu = (dateInput && dateInput.value.trim()) || todayRu();
    const deepRaw = String(getEl('healthSleepDeepPct')?.value || '').trim();
    const deepFormatted = deepRaw ? (deepRaw.replace('.', ',') + '%') : '';
    return {
      'дата': dateRu,
      'сон часов': formatDurationHhMm(getEl('healthSleepDuration')?.value || ''),
      'сон % глубокой фазы': deepFormatted,
      'активных калорий за день': String(getEl('healthActiveCalories')?.value || '').trim(),
      'шагов за день': String(getEl('healthSteps')?.value || '').trim(),
      'доп. активность': String(getEl('healthExtraActivity')?.value || '').trim(),
      'доп активность часов': formatDurationHhMm(getEl('healthExtraDuration')?.value || ''),
      'давление': formatBloodPressure(getEl('healthBloodPressure')?.value || ''),
      'пульс': String(getEl('healthPulse')?.value || '').trim(),
      'сатурация': String(getEl('healthSpo2')?.value || '').trim(),
      'уровень дневной активности': String(getEl('healthActivityLevel')?.value || '').trim()
    };
  }

  async function loadHealth() {
    if (typeof isLoggedIn === 'function' && !isLoggedIn()) return;
    const btnReload = getEl('btnReloadHealth');
    if (btnReload && typeof setRefreshButtonBusy === 'function') {
      setRefreshButtonBusy('btnReloadHealth', true);
    }
    try {
      const res = await callApi('getHealth');
      const rows = (res && Array.isArray(res.rows)) ? res.rows : [];
      healthRows = rows;
      writeCachedRows(rows);
      const dateVal = getEl('healthDate')?.value.trim() || todayRu();
      applyRowToForm(dateVal);
      if (typeof logMsg === 'function') {
        logMsg(`Загружено записей здоровья: ${rows.length}.`);
      }
    } catch (err) {
      if (typeof logMsg === 'function') {
        logMsg(`Ошибка загрузки здоровья: ${err && err.message ? err.message : err}`);
      }
    } finally {
      if (btnReload && typeof setRefreshButtonBusy === 'function') {
        setRefreshButtonBusy('btnReloadHealth', false);
      }
    }
  }

  async function saveHealth() {
    if (typeof isLoggedIn === 'function' && !isLoggedIn()) {
      if (typeof logMsg === 'function') logMsg('Сначала выполните вход.');
      return;
    }
    const row = collectFormRow();
    const btnSave = getEl('btnSaveHealth');
    if (btnSave) {
      btnSave.disabled = true;
      btnSave.textContent = 'Сохранение...';
    }
    try {
      await callApi('saveHealth', { row });
      const keyIso = ruToIso(row['дата']);
      const idx = healthRows.findIndex((r) => ruToIso(getRowVal(r, ['дата'])) === keyIso && keyIso !== '');
      if (idx >= 0) healthRows[idx] = row;
      else healthRows.push(row);
      writeCachedRows(healthRows);
      setStatusHint('Сохранено в таблицу');
      if (typeof logMsg === 'function') {
        logMsg(`Здоровье сохранено за ${row['дата']}.`);
      }
    } catch (err) {
      if (typeof logMsg === 'function') {
        logMsg(`Ошибка сохранения здоровья: ${err && err.message ? err.message : err}`);
      }
    } finally {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.textContent = 'Сохранить';
      }
    }
  }

  const dateInput = getEl('healthDate');
  const datePicker = getEl('healthDatePicker');
  const btnDatePicker = getEl('btnOpenHealthDatePicker');
  const btnReload = getEl('btnReloadHealth');
  const btnSave = getEl('btnSaveHealth');
  const tabHealthBtn = document.querySelector('[data-tab="health"]');

  if (dateInput && !dateInput.value.trim()) {
    dateInput.value = todayRu();
  }
  if (datePicker && dateInput) {
    const iso = ruToIso(dateInput.value);
    if (iso) datePicker.value = iso;
  }

  healthRows = readCachedRows();
  if (dateInput) {
    applyRowToForm(dateInput.value);
    dateInput.addEventListener('change', () => applyRowToForm(dateInput.value));
    dateInput.addEventListener('blur', () => {
      const iso = ruToIso(dateInput.value);
      if (iso && datePicker) datePicker.value = iso;
      applyRowToForm(dateInput.value);
    });
  }

  if (btnDatePicker && datePicker) {
    btnDatePicker.addEventListener('click', () => {
      if (typeof datePicker.showPicker === 'function') {
        datePicker.showPicker();
      } else {
        datePicker.click();
      }
    });
    datePicker.addEventListener('change', () => {
      const ru = isoToRu(datePicker.value);
      if (ru && dateInput) {
        dateInput.value = ru;
        applyRowToForm(ru);
      }
    });
  }

  bindDurationInput(getEl('healthSleepDuration'));
  bindDurationInput(getEl('healthExtraDuration'));
  bindBloodPressureInput(getEl('healthBloodPressure'));
  if (btnReload) btnReload.addEventListener('click', loadHealth);
  if (btnSave) btnSave.addEventListener('click', saveHealth);

  let loadedOnce = false;
  if (tabHealthBtn) {
    tabHealthBtn.addEventListener('click', () => {
      if (!loadedOnce && typeof isLoggedIn === 'function' && isLoggedIn()) {
        loadedOnce = true;
        loadHealth();
      }
    });
  }

  window.loadHealth = loadHealth;
  window.saveHealth = saveHealth;
})();
