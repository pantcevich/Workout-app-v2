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


  const HEALTH_DRAFT_KEY = 'wm_health_draft_v1';

  function readDraftMap() {
    try {
      const raw = localStorage.getItem(HEALTH_DRAFT_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveDraftForCurrentDate() {
    const dateRu = (getEl('healthDate')?.value || '').trim() || todayRu();
    const keyIso = ruToIso(dateRu) || dateRu;
    const map = readDraftMap();
    const prev = (map[keyIso] && typeof map[keyIso] === 'object') ? map[keyIso] : {};
    const prevCleared = Array.isArray(prev.clearedFields) ? prev.clearedFields : [];
    const fields = {
      sleepDuration: String(getEl('healthSleepDuration')?.value || ''),
      sleepDeepPct: String(getEl('healthSleepDeepPct')?.value || ''),
      activeCalories: String(getEl('healthActiveCalories')?.value || ''),
      steps: String(getEl('healthSteps')?.value || ''),
      extraActivity: String(getEl('healthExtraActivity')?.value || ''),
      extraDuration: String(getEl('healthExtraDuration')?.value || ''),
      bloodPressure: String(getEl('healthBloodPressure')?.value || ''),
      pulse: String(getEl('healthPulse')?.value || ''),
      spo2: String(getEl('healthSpo2')?.value || ''),
      activityLevel: String(getEl('healthActivityLevel')?.value || '')
    };
    const clearedSet = new Set(prevCleared.filter((k) => fields[k] === ''));
    map[keyIso] = Object.assign({ date: dateRu }, fields, { clearedFields: Array.from(clearedSet) });
    try {
      localStorage.setItem(HEALTH_DRAFT_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function applyDraftIfExists(dateRu) {
    const keyIso = ruToIso(dateRu) || dateRu;
    const map = readDraftMap();
    const d = map[keyIso];
    if (!d) return false;
    if (getEl('healthSleepDuration')) getEl('healthSleepDuration').value = d.sleepDuration || '';
    if (getEl('healthSleepDeepPct')) getEl('healthSleepDeepPct').value = d.sleepDeepPct || '';
    if (getEl('healthActiveCalories')) getEl('healthActiveCalories').value = d.activeCalories || '';
    if (getEl('healthSteps')) getEl('healthSteps').value = d.steps || '';
    if (getEl('healthExtraActivity')) getEl('healthExtraActivity').value = d.extraActivity || '';
    if (getEl('healthExtraDuration')) getEl('healthExtraDuration').value = d.extraDuration || '';
    if (getEl('healthBloodPressure')) getEl('healthBloodPressure').value = d.bloodPressure || '';
    if (getEl('healthPulse')) getEl('healthPulse').value = d.pulse || '';
    if (getEl('healthSpo2')) getEl('healthSpo2').value = d.spo2 || '';
    if (getEl('healthActivityLevel')) getEl('healthActivityLevel').value = d.activityLevel || '';
    return true;
  }

  function clearDraftForDate(dateRu) {
    const keyIso = ruToIso(dateRu) || dateRu;
    const map = readDraftMap();
    if (Object.prototype.hasOwnProperty.call(map, keyIso)) {
      delete map[keyIso];
      try {
        localStorage.setItem(HEALTH_DRAFT_KEY, JSON.stringify(map));
      } catch (_) {}
    }
  }

  function markFieldClearedForDate(dateRu, fieldKey) {
    const keyIso = ruToIso(dateRu) || dateRu;
    const map = readDraftMap();
    const existing = (map[keyIso] && typeof map[keyIso] === 'object') ? map[keyIso] : { date: dateRu };
    const cleared = Array.isArray(existing.clearedFields) ? existing.clearedFields.slice() : [];
    if (!cleared.includes(fieldKey)) cleared.push(fieldKey);
    existing[fieldKey] = '';
    existing.clearedFields = cleared;
    map[keyIso] = existing;
    try {
      localStorage.setItem(HEALTH_DRAFT_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function unmarkFieldClearedForDate(dateRu, fieldKey) {
    const keyIso = ruToIso(dateRu) || dateRu;
    const map = readDraftMap();
    const existing = map[keyIso];
    if (!existing || !Array.isArray(existing.clearedFields)) return;
    existing.clearedFields = existing.clearedFields.filter((k) => k !== fieldKey);
    map[keyIso] = existing;
    try {
      localStorage.setItem(HEALTH_DRAFT_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  let healthEditUnlockedForDate = '';
  let isSavingHealth = false;

  const HEALTH_FORM_FIELD_IDS = [
    'healthSleepDuration',
    'healthSleepDeepPct',
    'healthActiveCalories',
    'healthSteps',
    'healthExtraActivity',
    'healthExtraDuration',
    'healthBloodPressure',
    'healthPulse',
    'healthSpo2',
    'healthActivityLevel'
  ];

  function hasSavedRowForDate(dateRu) {
    const keyIso = ruToIso(dateRu);
    if (!keyIso) return false;
    return healthRows.some((r) => ruToIso(getRowVal(r, ['дата'])) === keyIso);
  }

  function setSaveButtonSaving(saving) {
    const btnSave = getEl('btnSaveHealth');
    if (!btnSave) return;
    isSavingHealth = !!saving;
    if (saving) {
      btnSave.disabled = true;
      btnSave.classList.add('is-saving', 'is-disabled');
      btnSave.setAttribute('aria-disabled', 'true');
      btnSave.setAttribute('aria-busy', 'true');
      btnSave.innerHTML = '<span class="health-btn-spinner" aria-hidden="true"></span><span>Сохранение...</span>';
    } else {
      btnSave.classList.remove('is-saving');
      btnSave.removeAttribute('aria-busy');
      btnSave.textContent = 'Сохранить';
      syncSaveButtonState();
    }
  }

  function syncHealthLockState(dateRu) {
    const dispDate = (dateRu || getEl('healthDate')?.value || todayRu()).trim();
    const keyIso = ruToIso(dispDate) || dispDate;
    const exists = hasSavedRowForDate(dispDate);
    const isEditing = exists && healthEditUnlockedForDate === keyIso;
    const locked = exists && !isEditing;

    HEALTH_FORM_FIELD_IDS.forEach((id) => {
      const el = getEl(id);
      if (!el) return;
      el.disabled = locked || isSavingHealth;
    });

    const banner = getEl('healthLockBanner');
    const bannerText = getEl('healthLockBannerText');
    const btnEdit = getEl('btnEditHealth');
    const btnCancel = getEl('btnCancelEditHealth');

    if (banner && bannerText) {
      if (!exists) {
        banner.classList.add('hidden');
        banner.classList.remove('editing-mode');
        bannerText.textContent = '';
        if (btnEdit) btnEdit.classList.add('hidden');
        if (btnCancel) btnCancel.classList.add('hidden');
      } else if (isEditing) {
        banner.classList.remove('hidden');
        banner.classList.add('editing-mode');
        bannerText.textContent = `Режим редактирования записи за ${dispDate}. После правок нажмите «Сохранить».`;
        if (btnEdit) btnEdit.classList.add('hidden');
        if (btnCancel) btnCancel.classList.remove('hidden');
      } else {
        banner.classList.remove('hidden');
        banner.classList.remove('editing-mode');
        bannerText.textContent = `За ${dispDate} уже есть сохранённая запись здоровья. Поля заблокированы для защиты от случайного перезаписывания.`;
        if (btnEdit) btnEdit.classList.remove('hidden');
        if (btnCancel) btnCancel.classList.add('hidden');
      }
    }

    const btnSave = getEl('btnSaveHealth');
    if (btnSave && !isSavingHealth) {
      if (locked) {
        btnSave.disabled = true;
        btnSave.classList.add('is-disabled');
        btnSave.setAttribute('aria-disabled', 'true');
      } else {
        syncSaveButtonState();
      }
    }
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

    const isEditingThisDate = !!(found && healthEditUnlockedForDate === keyIso);
    if (found && !isEditingThisDate) {
      clearDraftForDate(dateRu);
    } else if (applyDraftIfExists(dateRu)) {
      setStatusHint(found ? 'Черновик (не сохранено)' : 'Новая запись (черновик)');
      validateHealthForm();
      syncHealthLockState(dateRu);
      return;
    }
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
      setFieldValidationError(sleepDur, '');
      setFieldValidationError(extraDur, '');
      setFieldValidationError(bp, '');
      syncSaveButtonState(true);
      setStatusHint('Новая запись');
      syncHealthLockState(dateRu);
      return;
    }

    const draftMap = readDraftMap();
    const draftObj = (draftMap[keyIso] && typeof draftMap[keyIso] === 'object') ? draftMap[keyIso] : null;
    const clearedSet = new Set(Array.isArray(draftObj?.clearedFields) ? draftObj.clearedFields : []);

    const pickVal = (fieldKey, rowVal) => {
      if (draftObj && Object.prototype.hasOwnProperty.call(draftObj, fieldKey) && draftObj[fieldKey] !== '') {
        return draftObj[fieldKey];
      }
      if (clearedSet.has(fieldKey)) return '';
      return rowVal;
    };

    if (sleepDur) sleepDur.value = pickVal('sleepDuration', getRowVal(found, ['сон часов', 'сон продолжительность']));
    if (sleepDeep) {
      const rawCell = String(getRowVal(found, ['сон % глубокой фазы']) || '').trim();
      let rawPct = rawCell.replace('%', '').replace(',', '.').trim();
      if (rawCell.indexOf('%') !== -1 && rawPct !== '' && !isNaN(Number(rawPct))) {
        const n = Number(rawPct);
        if (n > 0 && n < 1) rawPct = String(Math.round(n * 10000) / 100);
      }
      sleepDeep.value = pickVal('sleepDeepPct', rawPct);
    }
    if (activeCal) activeCal.value = pickVal('activeCalories', getRowVal(found, ['активных калорий за день']).replace(/\s+/g, ''));
    if (steps) steps.value = pickVal('steps', getRowVal(found, ['шагов за день']).replace(/\s+/g, ''));
    if (extraAct) extraAct.value = pickVal('extraActivity', getRowVal(found, ['доп. активность', 'доп активность']));
    if (extraDur) extraDur.value = pickVal('extraDuration', getRowVal(found, ['доп активность часов']));
    if (bp) bp.value = pickVal('bloodPressure', getRowVal(found, ['давление']));
    if (pulse) pulse.value = pickVal('pulse', getRowVal(found, ['пульс']));
    if (spo2) spo2.value = pickVal('spo2', getRowVal(found, ['сатурация']));
    if (actLevel) {
      const lv = getRowVal(found, ['уровень дневной активности']);
      actLevel.value = pickVal('activityLevel', lv);
    }
    setStatusHint('Запись найдена в таблице');
    validateHealthForm();
    syncHealthLockState(dateRu);
  }


  function setFieldValidationError(inputEl, message) {
    if (!inputEl) return;
    const line = inputEl.closest('.meas-field-line');
    const errId = inputEl.id + 'Error';
    let errEl = document.getElementById(errId);
    if (message) {
      inputEl.classList.add('health-input-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
      if (!errEl && line) {
        errEl = document.createElement('div');
        errEl.id = errId;
        errEl.className = 'health-field-error';
        line.insertAdjacentElement('afterend', errEl);
      }
      if (errEl) errEl.textContent = message;
    } else {
      inputEl.classList.remove('health-input-invalid');
      inputEl.removeAttribute('aria-invalid');
      if (errEl) errEl.remove();
    }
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

  function validateDurationField(inputEl, label, maxHours) {
    if (!inputEl) return { ok: true, value: '' };
    const raw = String(inputEl.value || '').trim();
    if (!raw) {
      setFieldValidationError(inputEl, '');
      return { ok: true, value: '' };
    }
    const formatted = formatDurationHhMm(raw);
    const m = formatted.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) {
      const msg = `${label}: введите время в формате Ч:ММ (например, 7:40 или 0740)`;
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    const hours = parseInt(m[1], 10);
    const mins = parseInt(m[2], 10);
    if (mins < 0 || mins > 59) {
      const msg = `${label}: минуты должны быть от 00 до 59`;
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    if (hours < 0 || hours > maxHours) {
      const msg = `${label}: часы должны быть от 0 до ${maxHours}`;
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    const normalized = `${hours}:${String(mins).padStart(2, '0')}`;
    if (inputEl.value !== normalized) inputEl.value = normalized;
    setFieldValidationError(inputEl, '');
    return { ok: true, value: normalized };
  }

  function bindDurationInput(inputEl, label, maxHours, fieldKey) {
    if (!inputEl || inputEl.dataset.healthDurationBound === 'v2418') return;
    inputEl.dataset.healthDurationBound = 'v2418';

    let isComposing = false;
    inputEl.addEventListener('compositionstart', () => { isComposing = true; });
    inputEl.addEventListener('compositionend', () => { isComposing = false; });

    const commitFormatAndValidate = () => {
      const raw = String(inputEl.value || '').trim();
      const dateRu = (getEl('healthDate')?.value || '').trim() || todayRu();
      if (!raw) {
        inputEl.value = '';
        setFieldValidationError(inputEl, '');
        if (fieldKey) markFieldClearedForDate(dateRu, fieldKey);
        saveDraftForCurrentDate();
        syncSaveButtonState();
        return;
      }
      if (fieldKey) unmarkFieldClearedForDate(dateRu, fieldKey);
      const formatted = formatDurationHhMm(raw);
      if (formatted && formatted !== inputEl.value) {
        inputEl.value = formatted;
      }
      validateDurationField(inputEl, label, maxHours);
      saveDraftForCurrentDate();
    };

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitFormatAndValidate();
        inputEl.blur();
      }
    });
    inputEl.addEventListener('blur', commitFormatAndValidate);
    inputEl.addEventListener('change', commitFormatAndValidate);
    inputEl.addEventListener('input', (e) => {
      if (isComposing) return;
      const val = String(inputEl.value || '');
      const trimmed = val.trim();
      const dateRu = (getEl('healthDate')?.value || '').trim() || todayRu();
      const inputType = e && e.inputType ? e.inputType : '';
      const isDeleting = inputType.indexOf('delete') === 0;

      if (!trimmed) {
        setFieldValidationError(inputEl, '');
        if (fieldKey) markFieldClearedForDate(dateRu, fieldKey);
        saveDraftForCurrentDate();
        syncSaveButtonState();
        return;
      }

      if (fieldKey) unmarkFieldClearedForDate(dateRu, fieldKey);
      if (inputEl.classList.contains('health-input-invalid')) {
        setFieldValidationError(inputEl, '');
      }

      // Live separator insertion for 3-digit (643 -> 6:43) and 4-digit (1134 -> 11:34, including after 1:13 -> 1:134)
      if (!isDeleting) {
        const digits = val.replace(/\D+/g, '');
        if (digits.length === 4) {
          const h4 = parseInt(digits.slice(0, 2), 10);
          const m4 = parseInt(digits.slice(2), 10);
          if (h4 >= 0 && h4 <= maxHours && m4 >= 0 && m4 <= 59) {
            const nextVal = `${h4}:${digits.slice(2)}`;
            if (nextVal !== val) {
              inputEl.value = nextVal;
              try { inputEl.setSelectionRange(nextVal.length, nextVal.length); } catch (_) {}
            }
          }
        } else if (digits.length === 3 && val.indexOf(':') === -1) {
          const nextVal = formatDurationHhMm(digits);
          if (nextVal && nextVal !== val && nextVal.indexOf(':') !== -1) {
            const prevLen = val.length;
            const selStart = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : prevLen;
            inputEl.value = nextVal;
            const nextPos = Math.max(0, Math.min(nextVal.length, selStart + (nextVal.length - prevLen)));
            try { inputEl.setSelectionRange(nextPos, nextPos); } catch (_) {}
          }
        }
      }

      saveDraftForCurrentDate();
      syncSaveButtonState();
    });
  }

  function formatBloodPressure(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const slashMatch = s.match(/^(\d{1,3})\s*[/\\-]\s*(\d{1,3})$/);
    if (slashMatch) {
      return `${parseInt(slashMatch[1], 10)}/${parseInt(slashMatch[2], 10)}`;
    }
    const digits = s.replace(/\D+/g, '');
    if (digits.length === 6) {
      return `${parseInt(digits.slice(0, 3), 10)}/${parseInt(digits.slice(3), 10)}`;
    }
    if (digits.length === 5) {
      const sys3 = parseInt(digits.slice(0, 3), 10);
      const dia2 = parseInt(digits.slice(3), 10);
      if (sys3 >= 90 && sys3 <= 240 && dia2 >= 40 && dia2 <= 140) {
        return `${sys3}/${dia2}`;
      }
      return `${parseInt(digits.slice(0, 2), 10)}/${parseInt(digits.slice(2), 10)}`;
    }
    if (digits.length === 4) {
      return `${parseInt(digits.slice(0, 2), 10)}/${parseInt(digits.slice(2), 10)}`;
    }
    return s;
  }

  function validateBloodPressureField(inputEl) {
    if (!inputEl) return { ok: true, value: '' };
    const raw = String(inputEl.value || '').trim();
    if (!raw) {
      setFieldValidationError(inputEl, '');
      return { ok: true, value: '' };
    }
    const formatted = formatBloodPressure(raw);
    const m = formatted.match(/^(\d{2,3})\/(\d{1,3})$/);
    if (!m) {
      const msg = 'Давление: введите в формате 125/78 (или 125078)';
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    const sys = parseInt(m[1], 10);
    const dia = parseInt(m[2], 10);
    if (sys < 60 || sys > 260 || dia < 30 || dia > 160) {
      const msg = `Давление ${sys}/${dia} вне допустимого диапазона (60–260 / 30–160)`;
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    if (sys <= dia || (sys - dia) < 10) {
      const msg = `давление ${sys}/${dia} свидетельствует об ошибке измерения. Систолическое должно быть мингимум на 10 едениц выше диастолического`;
      setFieldValidationError(inputEl, msg);
      return { ok: false, value: formatted, error: msg };
    }
    if (inputEl.value !== formatted) inputEl.value = formatted;
    setFieldValidationError(inputEl, '');
    return { ok: true, value: formatted };
  }

  function bindBloodPressureInput(inputEl) {
    if (!inputEl || inputEl.dataset.healthBpBound === 'v2415') return;
    inputEl.dataset.healthBpBound = 'v2415';

    const commitFormatAndValidate = () => {
      const raw = String(inputEl.value || '').trim();
      const dateRu = (getEl('healthDate')?.value || '').trim() || todayRu();
      if (!raw) {
        inputEl.value = '';
        setFieldValidationError(inputEl, '');
        markFieldClearedForDate(dateRu, 'bloodPressure');
        saveDraftForCurrentDate();
        syncSaveButtonState();
        return;
      }
      unmarkFieldClearedForDate(dateRu, 'bloodPressure');
      const formatted = formatBloodPressure(raw);
      if (formatted && formatted !== inputEl.value) {
        inputEl.value = formatted;
      }
      validateBloodPressureField(inputEl);
      saveDraftForCurrentDate();
    };

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitFormatAndValidate();
        inputEl.blur();
      }
    });
    inputEl.addEventListener('blur', commitFormatAndValidate);
    inputEl.addEventListener('change', commitFormatAndValidate);
    inputEl.addEventListener('input', () => {
      const val = String(inputEl.value || '').trim();
      const dateRu = (getEl('healthDate')?.value || '').trim() || todayRu();
      if (!val) {
        setFieldValidationError(inputEl, '');
        markFieldClearedForDate(dateRu, 'bloodPressure');
      } else {
        unmarkFieldClearedForDate(dateRu, 'bloodPressure');
        if (inputEl.classList.contains('health-input-invalid')) {
          setFieldValidationError(inputEl, '');
        }
      }
      saveDraftForCurrentDate();
      syncSaveButtonState();
    });
  }

  function validateHealthForm() {
    const sleepRes = validateDurationField(getEl('healthSleepDuration'), 'Сон часов', 24);
    const extraRes = validateDurationField(getEl('healthExtraDuration'), 'Доп активность часов', 24);
    const bpRes = validateBloodPressureField(getEl('healthBloodPressure'));
    const errors = [];
    if (!sleepRes.ok && sleepRes.error) errors.push(sleepRes.error);
    if (!extraRes.ok && extraRes.error) errors.push(extraRes.error);
    if (!bpRes.ok && bpRes.error) errors.push(bpRes.error);
    const ok = errors.length === 0;
    syncSaveButtonState(ok);
    return {
      ok,
      errors,
      sleepValue: sleepRes.value,
      extraValue: extraRes.value,
      bpValue: bpRes.value
    };
  }

  function isDurationValueValid(raw, maxHours) {
    const s = String(raw || '').trim();
    if (!s) return true;
    const formatted = formatDurationHhMm(s);
    const m = formatted.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return false;
    const hours = parseInt(m[1], 10);
    const mins = parseInt(m[2], 10);
    if (mins < 0 || mins > 59) return false;
    if (hours < 0 || hours > maxHours) return false;
    return true;
  }

  function isBloodPressureValueValid(raw) {
    const s = String(raw || '').trim();
    if (!s) return true;
    const formatted = formatBloodPressure(s);
    const m = formatted.match(/^(\d{2,3})\/(\d{1,3})$/);
    if (!m) return false;
    const sys = parseInt(m[1], 10);
    const dia = parseInt(m[2], 10);
    if (sys < 60 || sys > 260 || dia < 30 || dia > 160) return false;
    if (sys <= dia || (sys - dia) < 10) return false;
    return true;
  }

  function syncSaveButtonState(isValid) {
    const btnSave = getEl('btnSaveHealth');
    if (!btnSave) return;
    const valid = typeof isValid === 'boolean'
      ? isValid
      : (
          isDurationValueValid(getEl('healthSleepDuration')?.value || '', 24) &&
          isDurationValueValid(getEl('healthExtraDuration')?.value || '', 24) &&
          isBloodPressureValueValid(getEl('healthBloodPressure')?.value || '')
        );
    btnSave.disabled = !valid;
    btnSave.classList.toggle('is-disabled', !valid);
    btnSave.setAttribute('aria-disabled', String(!valid));
  }

  function collectFormRow() {
    const dateInput = getEl('healthDate');
    const dateRu = (dateInput && dateInput.value.trim()) || todayRu();
    const deepRaw = String(getEl('healthSleepDeepPct')?.value || '').trim().replace('%', '').replace(',', '.');
    const deepFormatted = deepRaw ? deepRaw : '';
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
      renderHealthHistory();
      const dateVal = getEl('healthDate')?.value.trim() || todayRu();
      const keyIso = ruToIso(dateVal) || dateVal;
      const activeId = document.activeElement ? document.activeElement.id : '';
      const isEditingHealth = ['healthSleepDuration', 'healthExtraDuration', 'healthBloodPressure'].includes(activeId);
      const isUnlockedForDate = healthEditUnlockedForDate === keyIso;
      if (!isEditingHealth && !isUnlockedForDate) {
        applyRowToForm(dateVal);
      } else {
        syncHealthLockState(dateVal);
      }
      if (typeof logMsg === 'function') {
        const draftSnap = readDraftMap()[keyIso] || null;
        logMsg(`Загружено записей здоровья: ${rows.length}. draft=${draftSnap ? JSON.stringify(draftSnap) : 'null'}`);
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
    const check = validateHealthForm();
    if (!check.ok) {
      setStatusHint('Ошибка ввода');
      if (typeof logMsg === 'function') {
        logMsg('Ошибка валидации здоровья: ' + check.errors.join('; '));
      }
      return;
    }
    const row = collectFormRow();
    setSaveButtonSaving(true);
    try {
      await callApi('saveHealth', { row });
      const keyIso = ruToIso(row['дата']);
      const idx = healthRows.findIndex((r) => ruToIso(getRowVal(r, ['дата'])) === keyIso && keyIso !== '');
      if (idx >= 0) healthRows[idx] = row;
      else healthRows.push(row);
      writeCachedRows(healthRows);
      renderHealthHistory();
      clearDraftForDate(row['дата']);
      healthEditUnlockedForDate = '';
      setStatusHint('Сохранено в таблицу');
      if (typeof logMsg === 'function') {
        logMsg(`Здоровье сохранено за ${row['дата']}.`);
      }
    } catch (err) {
      if (typeof logMsg === 'function') {
        logMsg(`Ошибка сохранения здоровья: ${err && err.message ? err.message : err}`);
      }
    } finally {
      setSaveButtonSaving(false);
      syncHealthLockState(row['дата']);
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

  bindDurationInput(getEl('healthSleepDuration'), 'Сон часов', 24, 'sleepDuration');
  bindDurationInput(getEl('healthExtraDuration'), 'Доп активность часов', 24, 'extraDuration');
  bindBloodPressureInput(getEl('healthBloodPressure'));
  ['healthSleepDeepPct', 'healthActiveCalories', 'healthSteps', 'healthExtraActivity', 'healthPulse', 'healthSpo2', 'healthActivityLevel'].forEach((id) => {
    const el = getEl(id);
    if (!el) return;
    el.addEventListener('input', saveDraftForCurrentDate);
    el.addEventListener('change', saveDraftForCurrentDate);
  });
  syncSaveButtonState();
  if (btnReload) btnReload.addEventListener('click', loadHealth);
  if (btnSave) btnSave.addEventListener('click', saveHealth);
  const btnEditHealth = getEl('btnEditHealth');
  const btnCancelEditHealth = getEl('btnCancelEditHealth');
  if (btnEditHealth) {
    btnEditHealth.addEventListener('click', () => {
      const dispDate = (dateInput?.value || '').trim() || todayRu();
      healthEditUnlockedForDate = ruToIso(dispDate) || dispDate;
      syncHealthLockState(dispDate);
      getEl('healthSleepDuration')?.focus();
    });
  }
  if (btnCancelEditHealth) {
    btnCancelEditHealth.addEventListener('click', () => {
      const dispDate = (dateInput?.value || '').trim() || todayRu();
      healthEditUnlockedForDate = '';
      clearDraftForDate(dispDate);
      applyRowToForm(dispDate);
    });
  }

  let loadedOnce = false;
  if (tabHealthBtn) {
    tabHealthBtn.addEventListener('click', () => {
      if (!loadedOnce && typeof isLoggedIn === 'function' && isLoggedIn()) {
        loadedOnce = true;
        loadHealth();
      }
    });
  }

  const HEALTH_VISIBLE_FIELDS_KEY = 'wm_health_visible_fields_v1';
  const HEALTH_FIELD_DEFS = [
    { key: 'date', label: 'Дата', inputId: 'healthDate' },
    { key: 'sleepDuration', label: 'Сон часов', inputId: 'healthSleepDuration' },
    { key: 'sleepDeepPct', label: 'Сон % глубокой фазы', inputId: 'healthSleepDeepPct' },
    { key: 'activeCalories', label: 'Активных калорий за день', inputId: 'healthActiveCalories' },
    { key: 'steps', label: 'Шагов за день', inputId: 'healthSteps' },
    { key: 'extraActivity', label: 'Доп. активность', inputId: 'healthExtraActivity' },
    { key: 'extraDuration', label: 'Доп активность часов', inputId: 'healthExtraDuration' },
    { key: 'bloodPressure', label: 'Давление', inputId: 'healthBloodPressure' },
    { key: 'pulse', label: 'Пульс', inputId: 'healthPulse' },
    { key: 'spo2', label: 'Сатурация', inputId: 'healthSpo2' },
    { key: 'activityLevel', label: 'Уровень дневной активности', inputId: 'healthActivityLevel' }
  ];

  let healthFieldsDraftMap = null;

  function readVisibleFieldsMap() {
    const defaults = {};
    HEALTH_FIELD_DEFS.forEach((f) => { defaults[f.key] = true; });
    try {
      const raw = localStorage.getItem(HEALTH_VISIBLE_FIELDS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;
      HEALTH_FIELD_DEFS.forEach((f) => {
        if (typeof parsed[f.key] === 'boolean') defaults[f.key] = parsed[f.key];
      });
      return defaults;
    } catch (_) {
      return defaults;
    }
  }

  function writeVisibleFieldsMap(map) {
    try {
      localStorage.setItem(HEALTH_VISIBLE_FIELDS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function applyHealthFieldVisibility() {
    const vis = readVisibleFieldsMap();
    HEALTH_FIELD_DEFS.forEach((f) => {
      const inputEl = getEl(f.inputId);
      const line = inputEl ? inputEl.closest('.meas-field-line') : null;
      if (line) {
        line.classList.toggle('hidden', vis[f.key] === false);
      }
    });
  }

  function renderHealthFieldsChecklist() {
    const box = getEl('healthFieldsChecklist');
    if (!box) return;
    const vis = healthFieldsDraftMap || readVisibleFieldsMap();
    box.innerHTML = '';
    HEALTH_FIELD_DEFS.forEach((f) => {
      const lbl = document.createElement('label');
      lbl.className = 'health-field-row';
      const span = document.createElement('span');
      span.className = 'health-field-row-label';
      span.textContent = f.label;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = vis[f.key] !== false;
      cb.addEventListener('change', () => {
        if (!healthFieldsDraftMap) healthFieldsDraftMap = readVisibleFieldsMap();
        healthFieldsDraftMap[f.key] = cb.checked;
        persistHealthFieldsModalState(true);
      });
      lbl.appendChild(span);
      lbl.appendChild(cb);
      box.appendChild(lbl);
    });
  }

  const HEALTH_MODAL_STATE_KEY = 'wm_health_fields_modal_state_v1';

  function persistHealthFieldsModalState(isOpen) {
    try {
      if (!isOpen) {
        sessionStorage.removeItem(HEALTH_MODAL_STATE_KEY);
        return;
      }
      sessionStorage.setItem(HEALTH_MODAL_STATE_KEY, JSON.stringify({
        open: true,
        draft: healthFieldsDraftMap || readVisibleFieldsMap()
      }));
    } catch (_) {}
  }

  function setHealthModalScrollLock(locked) {
    try {
      document.documentElement.classList.toggle('health-modal-open', !!locked);
      document.body.classList.toggle('health-modal-open', !!locked);
    } catch (_) {}
  }

  function openHealthFieldsModal(restoreDraft) {
    const modal = getEl('healthFieldsModal');
    const btn = getEl('btnHealthFieldsSettings');
    if (!modal) return;
    if (restoreDraft && typeof restoreDraft === 'object') {
      healthFieldsDraftMap = Object.assign({}, readVisibleFieldsMap(), restoreDraft);
    } else {
      healthFieldsDraftMap = readVisibleFieldsMap();
    }
    renderHealthFieldsChecklist();
    if (typeof openModal === 'function') {
      try { openModal('healthFieldsModal'); } catch (_) { modal.classList.remove('hidden'); }
    } else {
      modal.classList.remove('hidden');
    }
    modal.classList.remove('hidden');
    setHealthModalScrollLock(true);
    if (btn) btn.setAttribute('aria-expanded', 'true');
    persistHealthFieldsModalState(true);
  }

  function closeHealthFieldsModal() {
    const modal = getEl('healthFieldsModal');
    const btn = getEl('btnHealthFieldsSettings');
    if (!modal) return;
    healthFieldsDraftMap = null;
    modal.classList.add('hidden');
    setHealthModalScrollLock(false);
    if (btn) btn.setAttribute('aria-expanded', 'false');
    persistHealthFieldsModalState(false);
  }

  // Guard healthFieldsModal against Escape / external close helpers
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = getEl('healthFieldsModal');
      if (modal && !modal.classList.contains('hidden')) {
        e.stopImmediatePropagation();
      }
    }
  }, true);

  function initHealthFieldsPopover() {
    const btn = getEl('btnHealthFieldsSettings');
    const modal = getEl('healthFieldsModal');
    const btnClose = getEl('btnCloseHealthFieldsModal');
    const btnAll = getEl('btnHealthFieldsSelectAll');
    const btnReset = getEl('btnHealthFieldsResetDefault');
    const btnSave = getEl('btnSaveHealthFields');

    applyHealthFieldVisibility();

    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openHealthFieldsModal();
      });
    }
    if (btnClose) btnClose.addEventListener('click', closeHealthFieldsModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      let touchStartY = 0;
      modal.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
      }, { passive: true });
      modal.addEventListener('touchmove', (e) => {
        if (!e.touches || !e.touches.length) return;
        const dy = e.touches[0].clientY - touchStartY;
        const checklist = getEl('healthFieldsChecklist');
        const atTop = !checklist || checklist.scrollTop <= 0;
        if (dy > 0 && atTop && e.cancelable) {
          e.preventDefault();
        }
      }, { passive: false });
    }
    if (btnAll) {
      btnAll.addEventListener('click', () => {
        const all = {};
        HEALTH_FIELD_DEFS.forEach((f) => { all[f.key] = true; });
        healthFieldsDraftMap = all;
        renderHealthFieldsChecklist();
        persistHealthFieldsModalState(true);
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        const cleared = {};
        HEALTH_FIELD_DEFS.forEach((f) => { cleared[f.key] = false; });
        healthFieldsDraftMap = cleared;
        renderHealthFieldsChecklist();
        persistHealthFieldsModalState(true);
      });
    }
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        const next = healthFieldsDraftMap || readVisibleFieldsMap();
        writeVisibleFieldsMap(next);
        applyHealthFieldVisibility();
        closeHealthFieldsModal();
      });
    }
  }

  initHealthFieldsPopover();


  const HEALTH_HISTORY_SORT_KEY = 'wm_health_history_sort_v1';
  let healthHistoryExpandedIso = '';

  function getWeekdayRu(dateRu) {
    const iso = ruToIso(dateRu);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return '';
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(dt.getTime())) return '';
    const names = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    return names[dt.getDay()] || '';
  }

  function readHealthHistorySort() {
    try {
      const v = localStorage.getItem(HEALTH_HISTORY_SORT_KEY);
      return v === 'asc' ? 'asc' : 'desc';
    } catch (_) {
      return 'desc';
    }
  }

  function writeHealthHistorySort(v) {
    try {
      localStorage.setItem(HEALTH_HISTORY_SORT_KEY, v === 'asc' ? 'asc' : 'desc');
    } catch (_) {}
  }

  function formatHealthHistoryMetricValue(key, rawVal) {
    const s = String(rawVal == null ? '' : rawVal).trim();
    if (!s) return '—';
    if (key === 'sleepDeepPct') {
      const clean = s.replace('%', '').replace(',', '.').trim();
      const n = Number(clean);
      if (s.indexOf('%') !== -1 && !isNaN(n) && n > 0 && n < 1) {
        return `${Math.round(n * 10000) / 100} %`;
      }
      return `${clean.replace('.', ',')} %`;
    }
    if (key === 'activeCalories') return `${s} ккал`;
    if (key === 'pulse') return `${s} уд/мин`;
    if (key === 'spo2') return `${s} %`;
    return s;
  }

  function getRowMetricEntries(row) {
    const map = readVisibleFieldsMap();
    const defs = [
      { key: 'sleepDuration', label: 'Сон часов', aliases: ['сон часов', 'сон продолжительность'] },
      { key: 'sleepDeepPct', label: 'Сон % глубокой фазы', aliases: ['сон % глубокой фазы'] },
      { key: 'activeCalories', label: 'Активных калорий за день', aliases: ['активных калорий за день'] },
      { key: 'steps', label: 'Шагов за день', aliases: ['шагов за день'] },
      { key: 'extraActivity', label: 'Доп. активность', aliases: ['доп. активность', 'доп активность'] },
      { key: 'extraDuration', label: 'Доп активность часов', aliases: ['доп активность часов'] },
      { key: 'bloodPressure', label: 'Давление', aliases: ['давление'] },
      { key: 'pulse', label: 'Пульс', aliases: ['пульс'] },
      { key: 'spo2', label: 'Сатурация', aliases: ['сатурация'] },
      { key: 'activityLevel', label: 'Уровень дневной активности', aliases: ['уровень дневной активности'] }
    ];
    const visible = defs.filter((d) => map[d.key] !== false);
    const items = [];
    visible.forEach((d) => {
      const raw = getRowVal(row, d.aliases);
      if (String(raw || '').trim() !== '') {
        items.push({ key: d.key, label: d.label, value: formatHealthHistoryMetricValue(d.key, raw) });
      }
    });
    return { items, totalCount: defs.length };
  }

  function switchToHealthTodayTab() {
    const btn = document.querySelector('[data-health-subtab="today"]');
    if (btn) {
      btn.click();
    }
    document.querySelectorAll('[data-health-subtab]').forEach((b) => {
      const active = b.getAttribute('data-health-subtab') === 'today';
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const panels = {
      today: getEl('healthSubtabToday'),
      history: getEl('healthSubtabHistory'),
      charts: getEl('healthSubtabCharts')
    };
    Object.keys(panels).forEach((k) => {
      if (panels[k]) panels[k].classList.toggle('hidden', k !== 'today');
    });
  }

  function unlockHealthFormInputs() {
    const container = getEl('healthSubtabToday') || document;
    container.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.id === 'healthDate' || el.id === 'healthDatePicker') return;
      if (el.disabled) el.disabled = false;
      if (el.readOnly && el.tagName !== 'SELECT') el.readOnly = false;
    });
  }

  function openHealthRowForEdit(dateRu) {
    const dateInput = getEl('healthDate');
    const datePicker = getEl('healthDatePicker');
    const iso = ruToIso(dateRu);
    if (dateInput) {
      dateInput.value = dateRu;
      dateInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (datePicker && iso) {
      datePicker.value = iso;
    }
    healthEditUnlockedForDate = iso || dateRu;
    applyRowToForm(dateRu);
    unlockHealthFormInputs();
    switchToHealthTodayTab();
    const firstEditable = getEl('healthSleepDuration') || getEl('healthSleepDeepPct') || dateInput;
    if (firstEditable && typeof firstEditable.focus === 'function') {
      firstEditable.focus();
    }
    if (typeof logMsg === 'function') {
      logMsg(`Открыто редактирование здоровья за ${dateRu}.`);
    }
  }

  function formatDateRuSafe(val) {
    if (typeof formatDateRu === 'function') {
      const out = formatDateRu(val);
      if (out) return out;
    }
    const s = String(val == null ? '' : val).trim();
    if (!s) return '';
    const mRu = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
    if (mRu) return `${mRu[1].padStart(2, '0')}.${mRu[2].padStart(2, '0')}.${mRu[3]}`;
    const mIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (mIso) return `${mIso[3]}.${mIso[2]}.${mIso[1]}`;
    return s;
  }


  const HEALTH_HISTORY_SETTINGS_KEY = 'wm_health_history_settings_v1';
  const HEALTH_SUMMARY_DEFS = [
    { key: 'sleepDuration', label: 'Сон часов', aliases: ['сон часов', 'сон продолжительность'] },
    { key: 'sleepDeepPct', label: 'Сон % глубокой фазы', aliases: ['сон % глубокой фазы'] },
    { key: 'activeCalories', label: 'Активных калорий за день', aliases: ['активных калорий за день'] },
    { key: 'steps', label: 'Шагов за день', aliases: ['шагов за день'] },
    { key: 'extraActivity', label: 'Доп. активность', aliases: ['доп. активность', 'доп активность'] },
    { key: 'extraDuration', label: 'Доп активность часов', aliases: ['доп активность часов'] },
    { key: 'bloodPressure', label: 'Давление', aliases: ['давление'] },
    { key: 'pulse', label: 'Пульс', aliases: ['пульс'] },
    { key: 'spo2', label: 'Сатурация', aliases: ['сатурация'] },
    { key: 'activityLevel', label: 'Уровень дневной активности', aliases: ['уровень дневной активности'] }
  ];
  let healthHistoryDraftSettings = null;

  function getHealthHistorySettings() {
    const std = window.HistorySettingsStandard;
    const defaultKeys = HEALTH_SUMMARY_DEFS.slice(0, 3).map((d) => d.key);
    const fallback = {
      sort: readHealthHistorySort(),
      dateFrom: '',
      dateTo: '',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      summaryKeys: defaultKeys
    };
    if (std) {
      const loaded = std.load(HEALTH_HISTORY_SETTINGS_KEY, fallback);
      if (!Array.isArray(loaded.summaryKeys)) loaded.summaryKeys = defaultKeys;
      return loaded;
    }
    return fallback;
  }

  function saveHealthHistorySettings(cfg) {
    const std = window.HistorySettingsStandard;
    const norm = std ? std.save(HEALTH_HISTORY_SETTINGS_KEY, cfg) : cfg;
    writeHealthHistorySort(norm.sort === 'asc' ? 'asc' : 'desc');
    return norm;
  }

  function renderHealthHistorySummaryChecklist(selectedKeys) {
    const box = getEl('healthHistSummaryChecklist');
    if (!box) return;
    const set = new Set(Array.isArray(selectedKeys) ? selectedKeys : []);
    box.innerHTML = '';
    HEALTH_SUMMARY_DEFS.forEach((d) => {
      const lbl = document.createElement('label');
      lbl.className = 'health-hist-summary-row';
      const span = document.createElement('span');
      span.textContent = d.label;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = set.has(d.key);
      cb.addEventListener('change', () => {
        if (!healthHistoryDraftSettings) return;
        const next = new Set(healthHistoryDraftSettings.summaryKeys || []);
        if (cb.checked) next.add(d.key);
        else next.delete(d.key);
        healthHistoryDraftSettings.summaryKeys = Array.from(next);
      });
      lbl.appendChild(span);
      lbl.appendChild(cb);
      box.appendChild(lbl);
    });
  }

  function openHealthHistorySettingsModal() {
    const modal = getEl('healthHistorySettingsModal');
    if (!modal) return;
    const cur = getHealthHistorySettings();
    healthHistoryDraftSettings = Object.assign({}, cur, {
      weekdays: (cur.weekdays || []).slice(),
      summaryKeys: (cur.summaryKeys || []).slice()
    });
    const fromEl = getEl('healthHistDateFrom');
    const toEl = getEl('healthHistDateTo');
    if (fromEl) fromEl.value = healthHistoryDraftSettings.dateFrom || '';
    if (toEl) toEl.value = healthHistoryDraftSettings.dateTo || '';
    const fromTxt = getEl('healthHistDateFromText');
    const toTxt = getEl('healthHistDateToText');
    const toRu = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
    if (fromTxt) fromTxt.value = toRu(healthHistoryDraftSettings.dateFrom || '');
    if (toTxt) toTxt.value = toRu(healthHistoryDraftSettings.dateTo || '');

    const wdSet = new Set(healthHistoryDraftSettings.weekdays || []);
    modal.querySelectorAll('input[data-health-hist-wd]').forEach((cb) => {
      const day = Number(cb.getAttribute('data-health-hist-wd'));
      cb.checked = wdSet.has(day);
    });
    renderHealthHistorySummaryChecklist(healthHistoryDraftSettings.summaryKeys);

    if (typeof openModal === 'function') {
      try { openModal('healthHistorySettingsModal'); } catch (_) { modal.classList.remove('hidden'); }
    } else {
      modal.classList.remove('hidden');
    }
    modal.classList.remove('hidden');
  }

  function closeHealthHistorySettingsModal() {
    const modal = getEl('healthHistorySettingsModal');
    if (!modal) return;
    healthHistoryDraftSettings = null;
    modal.classList.add('hidden');
  }

  (function initHealthHistorySettingsModal() {
    const btnAllTime = getEl('btnHealthHistoryAllTime');
    const btnSumAll = getEl('btnHealthHistSummaryAll');
    const btnSumNone = getEl('btnHealthHistSummaryNone');
    const btnSave = getEl('btnSaveHealthHistorySettings');
    const modal = getEl('healthHistorySettingsModal');

    if (btnAllTime) {
      btnAllTime.addEventListener('click', () => {
        const fromEl = getEl('healthHistDateFrom');
        const toEl = getEl('healthHistDateTo');
        if (fromEl) fromEl.value = '';
        if (toEl) toEl.value = '';
        const fromTxt = getEl('healthHistDateFromText');
        const toTxt = getEl('healthHistDateToText');
        if (fromTxt) fromTxt.value = '';
        if (toTxt) toTxt.value = '';
        if (healthHistoryDraftSettings) {
          healthHistoryDraftSettings.dateFrom = '';
          healthHistoryDraftSettings.dateTo = '';
          healthHistoryDraftSettings.weekdays = [0, 1, 2, 3, 4, 5, 6];
        }
        if (modal) {
          modal.querySelectorAll('input[data-health-hist-wd]').forEach((cb) => { cb.checked = true; });
        }
      });
    }
    if (btnSumAll) {
      btnSumAll.addEventListener('click', () => {
        const allKeys = HEALTH_SUMMARY_DEFS.map((d) => d.key);
        if (healthHistoryDraftSettings) healthHistoryDraftSettings.summaryKeys = allKeys.slice();
        renderHealthHistorySummaryChecklist(allKeys);
      });
    }
    if (btnSumNone) {
      btnSumNone.addEventListener('click', () => {
        if (healthHistoryDraftSettings) healthHistoryDraftSettings.summaryKeys = [];
        renderHealthHistorySummaryChecklist([]);
      });
    }
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        const cur = getHealthHistorySettings();
        const fromEl = getEl('healthHistDateFrom');
        const toEl = getEl('healthHistDateTo');
        const wds = [];
        if (modal) {
          modal.querySelectorAll('input[data-health-hist-wd]').forEach((cb) => {
            if (cb.checked) wds.push(Number(cb.getAttribute('data-health-hist-wd')));
          });
        }
        const draftKeys = (healthHistoryDraftSettings && Array.isArray(healthHistoryDraftSettings.summaryKeys))
          ? healthHistoryDraftSettings.summaryKeys
          : cur.summaryKeys;
        saveHealthHistorySettings({
          sort: cur.sort,
          dateFrom: fromEl ? fromEl.value : '',
          dateTo: toEl ? toEl.value : '',
          weekdays: wds.length ? wds : [0, 1, 2, 3, 4, 5, 6],
          summaryKeys: draftKeys
        });
        closeHealthHistorySettingsModal();
        renderHealthHistory();
      });
    }
  })();

  function renderHealthHistory() {
    const box = getEl('healthHistoryList');
    const sortSel = getEl('healthHistorySort');
    if (!box) return;

    const histSettings = getHealthHistorySettings();
    const sortDir = histSettings.sort === 'asc' ? 'asc' : 'desc';
    if (sortSel && sortSel.value !== sortDir) sortSel.value = sortDir;

    let rows = Array.isArray(healthRows) ? healthRows.slice() : [];
    if (!rows.length) rows = readCachedRows();
    const toSortKey = (row) => {
      const raw = String(getRowVal(row, ['дата']) || '').trim();
      const iso = ruToIso(raw);
      if (iso) return iso;
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
      if (m) return `${m[1]}-${m[2]}-${m[3]}`;
      return raw;
    };
    if (window.HistorySettingsStandard) {
      rows = window.HistorySettingsStandard.filterRows(rows, histSettings, toSortKey);
    }
    rows.sort((a, b) => {
      const ia = toSortKey(a);
      const ib = toSortKey(b);
      return sortDir === 'asc' ? ia.localeCompare(ib) : ib.localeCompare(ia);
    });

    if (!rows.length) {
      box.innerHTML = '<div class="card muted" style="text-align:center;padding:24px 16px;">Записей здоровья пока нет.</div>';
      return;
    }



    box.innerHTML = '';
    rows.forEach((row) => {
      const dateRu = formatDateRuSafe(getRowVal(row, ['дата'])) || String(getRowVal(row, ['дата']) || '');
      const iso = ruToIso(dateRu) || dateRu;
      const weekday = getWeekdayRu(dateRu);
      const { items, totalCount } = getRowMetricEntries(row);
      const isOpen = healthHistoryExpandedIso === iso;

      const card = document.createElement('div');
      card.className = 'health-history-card' + (isOpen ? ' is-open' : '');

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'health-history-header';
      header.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

      const left = document.createElement('span');
      left.className = 'health-history-header-left';
      left.innerHTML = `<span class="health-history-date">${dateRu}</span>` + (weekday ? `<span class="health-history-weekday">(${weekday})</span>` : '');

      const right = document.createElement('span');
      right.className = 'health-history-header-right';
      right.textContent = `${items.length} / ${totalCount} ${isOpen ? '▲' : '▼'}`;

      header.appendChild(left);
      header.appendChild(right);

      header.addEventListener('click', () => {
        healthHistoryExpandedIso = (healthHistoryExpandedIso === iso) ? '' : iso;
        renderHealthHistory();
      });

      card.appendChild(header);

      if (!isOpen && Array.isArray(histSettings.summaryKeys) && histSettings.summaryKeys.length) {
        const sumSet = new Set(histSettings.summaryKeys);
        const pills = [];
        HEALTH_SUMMARY_DEFS.forEach((d) => {
          if (!sumSet.has(d.key)) return;
          const raw = getRowVal(row, d.aliases);
          if (String(raw || '').trim() !== '') {
            pills.push(`${d.label}: ${formatHealthHistoryMetricValue(d.key, raw)}`);
          }
        });
        if (pills.length) {
          const pillsEl = document.createElement('div');
          pillsEl.className = 'health-history-summary-pills';
          pills.forEach((txt) => {
            const pill = document.createElement('span');
            pill.className = 'health-history-summary-pill';
            pill.textContent = txt;
            pillsEl.appendChild(pill);
          });
          card.appendChild(pillsEl);
        }
      }

      if (isOpen) {
        const body = document.createElement('div');
        body.className = 'health-history-body';

        const grid = document.createElement('div');
        grid.className = 'health-history-grid';

        if (!items.length) {
          const empty = document.createElement('div');
          empty.className = 'muted';
          empty.textContent = 'Нет заполненных параметров для отображения.';
          grid.appendChild(empty);
        } else {
          items.forEach((m) => {
            const cell = document.createElement('div');
            cell.className = 'health-history-metric';
            cell.innerHTML = `<div class="health-history-metric-label">${m.label}</div><div class="health-history-metric-value">${m.value}</div>`;
            grid.appendChild(cell);
          });
        }

        body.appendChild(grid);

        const actions = document.createElement('div');
        actions.className = 'health-history-actions';
        const btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.className = 'secondary small';
        btnEdit.textContent = 'Изменить';
        btnEdit.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openHealthRowForEdit(dateRu);
        });
        actions.appendChild(btnEdit);
        body.appendChild(actions);

        card.appendChild(body);
      }

      box.appendChild(card);
    });
  }

  (function bindHealthHistoryControls() {
    const sortSel = getEl('healthHistorySort');
    const cfgBtn = getEl('btnHealthHistoryOpenFields');
    if (sortSel) {
      const curSettings = getHealthHistorySettings();
      sortSel.value = curSettings.sort === 'asc' ? 'asc' : 'desc';
      sortSel.addEventListener('change', () => {
        const nextSort = sortSel.value === 'asc' ? 'asc' : 'desc';
        const cur = getHealthHistorySettings();
        saveHealthHistorySettings(Object.assign({}, cur, { sort: nextSort }));
        renderHealthHistory();
      });
    }
    if (cfgBtn) {
      cfgBtn.addEventListener('click', () => openHealthHistorySettingsModal());
    }
  })();

  renderHealthHistory();
  window.loadHealth = loadHealth;
  window.saveHealth = saveHealth;
  window.getHealthRowsForReport = function getHealthRowsForReport() {
    if (Array.isArray(healthRows) && healthRows.length) return healthRows.slice();
    return readCachedRows();
  };
  window.formatHealthMetricForReport = function formatHealthMetricForReport(key, rawVal) {
    return formatHealthHistoryMetricValue(key, rawVal);
  };
  window.HEALTH_REPORT_DEFS = HEALTH_SUMMARY_DEFS.slice();

  (function bindHealthModalSwipeGuard() {
    let startY = 0;
    document.addEventListener('touchstart', (e) => {
      const modal = getEl('healthFieldsModal');
      if (!modal || modal.classList.contains('hidden')) return;
      if (e.touches && e.touches.length) startY = e.touches[0].clientY;
    }, { passive: true, capture: true });

    document.addEventListener('touchmove', (e) => {
      const modal = getEl('healthFieldsModal');
      if (!modal || modal.classList.contains('hidden')) return;
      if (!e.touches || !e.touches.length) return;
      const dy = e.touches[0].clientY - startY;
      const checklist = getEl('healthFieldsChecklist');
      const target = e.target;
      const insideChecklist = !!(checklist && target && checklist.contains(target));
      const atTop = !insideChecklist || checklist.scrollTop <= 0;
      if (dy > 0 && atTop) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false, capture: true });
  })();

})();

  try {
    const rawState = sessionStorage.getItem(HEALTH_MODAL_STATE_KEY);
    if (rawState) {
      const parsed = JSON.parse(rawState);
      if (parsed && parsed.open) {
        const restoreNow = () => openHealthFieldsModal(parsed.draft || null);
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => setTimeout(restoreNow, 120), { once: true });
        } else {
          setTimeout(restoreNow, 120);
        }
      }
    }
  } catch (_) {}
