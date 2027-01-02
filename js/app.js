(function () {
      const STORAGE_KEY = 'workout_pwa_diet_history_settings_v1';
      function readCfg() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            return {
              sort: p && p.sort === 'asc' ? 'asc' : 'desc',
              dateFrom: p && typeof p.dateFrom === 'string' ? p.dateFrom : '',
              dateTo: p && typeof p.dateTo === 'string' ? p.dateTo : ''
            };
          }
        } catch (_) {}
        return { sort: 'desc', dateFrom: '', dateTo: '' };
      }
      function writeCfg(cfg) {
        const clean = {
          sort: cfg && cfg.sort === 'asc' ? 'asc' : 'desc',
          dateFrom: cfg && typeof cfg.dateFrom === 'string' ? cfg.dateFrom : '',
          dateTo: cfg && typeof cfg.dateTo === 'string' ? cfg.dateTo : ''
        };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (_) {}
        return clean;
      }
      let draftSort = readCfg().sort;
      function syncSortUi(mode) {
        draftSort = mode === 'asc' ? 'asc' : 'desc';
        const d = document.getElementById('btnDietHistSortDesc');
        const a = document.getElementById('btnDietHistSortAsc');
        if (d) d.className = draftSort === 'desc' ? 'small primary' : 'small secondary';
        if (a) a.className = draftSort === 'asc' ? 'small primary' : 'small secondary';
      }
      function isoToRu(iso) {
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
      }
      function ruToIso(ru) {
        const s = String(ru || '').trim();
        const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (mIso) return s;
        const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
        if (!mRu) return '';
        const d = Number(mRu[1]), mo = Number(mRu[2]), y = Number(mRu[3]);
        if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      function openPickerFor(pickerId) {
        const p = document.getElementById(pickerId);
        if (!p) return;
        try {
          if (typeof p.showPicker === 'function') {
            p.showPicker();
            return;
          }
        } catch (_) {}
        p.focus();
        p.click();
      }
      function openModalSafe() {
        const cfg = readCfg();
        syncSortUi(cfg.sort);
        const f = document.getElementById('dietHistDateFrom');
        const t = document.getElementById('dietHistDateTo');
        const fp = document.getElementById('dietHistDateFromPicker');
        const tp = document.getElementById('dietHistDateToPicker');
        if (f) f.value = isoToRu(cfg.dateFrom);
        if (t) t.value = isoToRu(cfg.dateTo);
        if (fp) fp.value = cfg.dateFrom || '';
        if (tp) tp.value = cfg.dateTo || '';
        const m = document.getElementById('dietHistorySettingsModal');
        if (!m) return;
        const z = (typeof window.modalZCounter === 'number' ? window.modalZCounter : 1005) + 10;
        window.modalZCounter = z;
        m.style.zIndex = String(z);
        m.classList.remove('hidden');
      }
      function closeModalSafe() {
        const m = document.getElementById('dietHistorySettingsModal');
        if (m) m.classList.add('hidden');
      }
      document.addEventListener('click', function (ev) {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        if (target.closest('#btnOpenDietHistorySettingsModal')) {
          ev.preventDefault();
          ev.stopPropagation();
          openModalSafe();
          return;
        }
        if (target.closest('#btnDietHistSortDesc')) {
          ev.preventDefault();
          syncSortUi('desc');
          return;
        }
        if (target.closest('#btnDietHistSortAsc')) {
          ev.preventDefault();
          syncSortUi('asc');
          return;
        }
        if (target.closest('#btnDietHistShowAll')) {
          ev.preventDefault();
          writeCfg({ sort: 'desc', dateFrom: '', dateTo: '' });
          syncSortUi('desc');
          const f = document.getElementById('dietHistDateFrom');
          const t = document.getElementById('dietHistDateTo');
          if (f) f.value = '';
          if (t) t.value = '';
          closeModalSafe();
          const btnReload = document.getElementById('btnReloadDiet');
          if (typeof window.renderDietHistoryView_ === 'function') {
            try { window.renderDietHistoryView_(); } catch (_) {}
          } else if (btnReload) {
            btnReload.click();
          }
          return;
        }
        if (target.closest('#btnDietHistDateFromPicker')) {
          ev.preventDefault();
          const f = document.getElementById('dietHistDateFrom');
          const fp = document.getElementById('dietHistDateFromPicker');
          if (fp && f) fp.value = ruToIso(f.value) || fp.value || '';
          openPickerFor('dietHistDateFromPicker');
          return;
        }
        if (target.closest('#btnDietHistDateToPicker')) {
          ev.preventDefault();
          const t = document.getElementById('dietHistDateTo');
          const tp = document.getElementById('dietHistDateToPicker');
          if (tp && t) tp.value = ruToIso(t.value) || tp.value || '';
          openPickerFor('dietHistDateToPicker');
          return;
        }
        if (target.closest('#btnSaveDietHistorySettings')) {
          ev.preventDefault();
          const f = document.getElementById('dietHistDateFrom');
          const t = document.getElementById('dietHistDateTo');
          writeCfg({
            sort: draftSort,
            dateFrom: f ? ruToIso(f.value) : '',
            dateTo: t ? ruToIso(t.value) : ''
          });
          closeModalSafe();
          if (typeof window.renderDietHistoryView_ === 'function') {
            try { window.renderDietHistoryView_(); } catch (_) {}
          }
          return;
        }
        if (target.closest('[data-close-modal="dietHistorySettingsModal"]')) {
          ev.preventDefault();
          closeModalSafe();
        }
      }, true);
      document.addEventListener('change', function (ev) {
        const t = ev.target;
        if (!t) return;
        if (t.id === 'dietHistDateFromPicker') {
          const f = document.getElementById('dietHistDateFrom');
          if (f) f.value = isoToRu(t.value);
        } else if (t.id === 'dietHistDateToPicker') {
          const to = document.getElementById('dietHistDateTo');
          if (to) to.value = isoToRu(t.value);
        }
      }, true);
      function triggerImmediateHistoryRender() {
        if (typeof window.renderDietHistoryView_ === 'function') {
          try { window.renderDietHistoryView_(); } catch (_) {}
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', triggerImmediateHistoryRender, { once: true });
      } else {
        setTimeout(triggerImmediateHistoryRender, 0);
      }
    })();

function getUserDataFieldValue(id) {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    }
    function setUserDataFieldValue(id, val) {
      const el = document.getElementById(id);
      if (el) el.value = val == null ? '' : String(val);
    }

    const APP_VERSION = '2.453';
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbw6GBNE5Ey0s3eWg3dpNSGGor1KrJ2_zNGQNSPCQyLsg0SsvLuV3XwR_d6Xyc-ib-6qrw/exec';
    const HOLD_SAVE_DURATION_MS = 4000;
    const AVG_DAYS_PER_MONTH = 30.4375;

    const WEEKDAYS = [
      { id: 1, short: 'Пн', label: 'Понедельник' },
      { id: 2, short: 'Вт', label: 'Вторник' },
      { id: 3, short: 'Ср', label: 'Среда' },
      { id: 4, short: 'Чт', label: 'Четверг' },
      { id: 5, short: 'Пт', label: 'Пятница' },
      { id: 6, short: 'Сб', label: 'Суббота' },
      { id: 0, short: 'Вс', label: 'Воскресенье' }
    ];

      const safeJsonParse_ = (raw, fallback = null) => {
        if (typeof raw !== 'string' || !raw.trim()) return fallback;
        try {
          return JSON.parse(raw);
        } catch (_) {
          return fallback;
        }
      };
      const safeClone_ = (val, fallback = null) => {
        if (val === null || val === undefined) return fallback;
        try {
          if (typeof structuredClone === 'function') return structuredClone(val);
        } catch (_) {}
        try {
          return JSON.parse(JSON.stringify(val));
        } catch (_) {
          return fallback;
        }
      };

    const STORAGE_KEYS = {
      session: 'workout_pwa_session_v2_26',
      draft: 'workout_pwa_draft_v2_26',
      nextWorkout: 'workout_pwa_next_v2_26',
      analytics: 'workout_pwa_analytics_v2_26',
      strategyByUser: 'workout_pwa_strategy_by_user_v2_26',
      activeTab: 'workout_pwa_active_tab_v2_138',
      measurementDraft: 'workout_pwa_measurement_draft_v2_138',
      universalDraft: 'workout_pwa_universal_draft_v2_140',
      measurementsCache: 'workout_pwa_measurements_cache_v2_141',
      profileCache: 'workout_pwa_profile_cache_v2_145',
      measurementVisibleFields: 'workout_pwa_meas_visible_fields_v2_159',
      measurementChartSeries: 'workout_pwa_meas_chart_series_v2_164',
      measurementCustomCharts: 'workout_pwa_meas_custom_charts_v2_168',
      userDataVisibility: 'workout_pwa_user_data_visibility_v2_150',
      dayReportConfig: 'workout_pwa_day_report_config_v2_186',
      dietNotes: 'workout_pwa_diet_notes_v2_190',
      dietCache: 'workout_pwa_diet_cache_v2_193'
    };

      const SESSION_ALIVE_KEY = 'workout_pwa_session_alive_v2_370';
      window.__coldStartClearedDietDraft = false;
      try {
        if (!sessionStorage.getItem(SESSION_ALIVE_KEY)) {
          sessionStorage.setItem(SESSION_ALIVE_KEY, '1');
          window.__coldStartClearedDietDraft = true;
          localStorage.removeItem(STORAGE_KEYS.universalDraft);
          localStorage.removeItem(STORAGE_KEYS.dietNotes);
          localStorage.removeItem(STORAGE_KEYS.measurementDraft);
          localStorage.removeItem(STORAGE_KEYS.draft);
        }
      } catch (_) {}

    const state = {
      apiUrl: WEB_APP_URL,
      authGeneration: 0,
      username: '',
      password: '',
      token: '',
      spreadsheetId: '',
      spreadsheetUrl: '',
      workoutData: null,
      strategyStartDate: '',
      splitDurationMonths: '',
      splitEndDate: '',
      deloadPeriod: '',
      deloadDepth: '',
      splitSessions: [],
      expandedWorkoutTitle: '',
      strategyItems: [],
      wizardStep: 1,
      editingIndex: null
    };

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function logMsg(msg) {
      const box = document.getElementById('logBox');
      const now = new Date().toLocaleTimeString('ru-RU');
      box.textContent = `[${now}] ${msg}
` + box.textContent;
    }

    
    let activeSyncOpsCount = 0;
    window.activeSyncOpsCount = 0;
    const SYNC_WATCHDOG_MS = 25000;
    const inflightSyncCalls_ = new Map();
    let syncWatchdogTimer_ = null;

    function resetSyncCountersAndUi_(reason) {
      activeSyncOpsCount = 0;
      window.activeSyncOpsCount = 0;
      callApi._syncCount = 0;
      inflightSyncCalls_.clear();
      if (syncWatchdogTimer_) {
        clearTimeout(syncWatchdogTimer_);
        syncWatchdogTimer_ = null;
      }
      const bar = document.getElementById('topStatusBar');
      if (bar) bar.classList.remove('is-loading');
      ['btnReloadWorkout', 'btnLoadAnalytics', 'btnReloadJournal', 'btnLoadProfile', 'btnReloadMeasurements', 'btnReloadDiet', 'btnSaveMeasurement'].forEach(id => {
        setRefreshButtonBusy(id, false);
      });
      if (reason && typeof logMsg === 'function') {
        logMsg('Сброс счётчика загрузки: ' + reason);
      }
    }

    function armSyncWatchdog_() {
      if (syncWatchdogTimer_) clearTimeout(syncWatchdogTimer_);
      syncWatchdogTimer_ = setTimeout(() => {
        const now = Date.now();
        const stuck = [];
        inflightSyncCalls_.forEach((info, id) => {
          const ageSec = ((now - info.startedAt) / 1000).toFixed(1);
          stuck.push(`#${id} ${info.action} (${ageSec}s)`);
        });
        if (stuck.length > 0 || activeSyncOpsCount > 0 || (callApi._syncCount || 0) > 0) {
          console.warn('[SYNC WATCHDOG] Зависшие запросы:', stuck.join(', ') || 'нет деталей');
          resetSyncCountersAndUi_('таймаут запросов (' + (stuck.join(', ') || 'счётчик > 0') + ')');
        }
      }, SYNC_WATCHDOG_MS);
    }

    window.resetSyncCountersAndUi_ = resetSyncCountersAndUi_;

    function setRefreshButtonBusy(btnOrId, busy) {
      const el = typeof btnOrId === 'string' ? document.getElementById(btnOrId) : btnOrId;
      if (!el) return;
      const isBusy = Boolean(busy);
      el.classList.toggle('is-refreshing', isBusy);
      el.setAttribute('aria-busy', isBusy ? 'true' : 'false');
      if (!el.classList.contains('refresh-icon-btn')) {
        if (isBusy) {
          if (!el.hasAttribute('data-prev-disabled')) {
            el.setAttribute('data-prev-disabled', el.disabled ? '1' : '0');
          }
          el.disabled = true;
        } else if (el.hasAttribute('data-prev-disabled')) {
          const wasDisabled = el.getAttribute('data-prev-disabled') === '1';
          el.disabled = wasDisabled;
          el.removeAttribute('data-prev-disabled');
        }
      }
    }

    function updateStatusTicker() {
      const bar = document.getElementById('topStatusBar');
      const viewport = bar ? bar.querySelector('.top-status-viewport') : null;
      const el = document.getElementById('syncStatus');
      if (!viewport || !el) return;

      el.classList.remove('is-scrolling');
      el.style.removeProperty('--ticker-duration');

      const textWidth = el.scrollWidth;
      const boxWidth = viewport.clientWidth;
      if (textWidth > boxWidth + 2 && boxWidth > 0) {
        const distance = textWidth + boxWidth;
        const speedPxPerSec = 55;
        const duration = Math.max(6, Math.min(24, distance / speedPxPerSec));
        el.style.setProperty('--ticker-duration', duration.toFixed(1) + 's');
        el.classList.add('is-scrolling');
      }
    }

    function setActiveSyncAnimation(active) {
      activeSyncOpsCount = Math.max(0, activeSyncOpsCount + (active ? 1 : -1));
      window.activeSyncOpsCount = activeSyncOpsCount;
      const isBusy = activeSyncOpsCount > 0;
      const bar = document.getElementById('topStatusBar');
      if (bar) {
        bar.classList.toggle('is-loading', isBusy);
      }
      if (!isBusy) {
        if (syncWatchdogTimer_) {
          clearTimeout(syncWatchdogTimer_);
          syncWatchdogTimer_ = null;
        }
        ['btnReloadWorkout', 'btnLoadAnalytics', 'btnReloadJournal', 'btnLoadProfile', 'btnReloadMeasurements', 'btnReloadDiet', 'btnSaveMeasurement'].forEach(id => {
          setRefreshButtonBusy(id, false);
        });
      } else {
        armSyncWatchdog_();
      }
    }

    function setSyncStatus(text, type = 'ok') {
      const bar = document.getElementById('topStatusBar');
      const el = document.getElementById('syncStatus');
      if (!el) return;
      el.textContent = String(text ?? '');
      if (bar) {
        const cls = ['top-status-bar'];
        if (type === 'warn' || type === 'err' || type === 'error') {
          cls.push(type === 'error' ? 'err' : type);
        } else {
          cls.push('ok');
        }
        if (activeSyncOpsCount > 0) cls.push('is-loading');
        bar.className = cls.join(' ');
      }
      requestAnimationFrame(updateStatusTicker);
    }

    window.addEventListener('resize', () => {
      requestAnimationFrame(updateStatusTicker);
    });
    document.addEventListener('DOMContentLoaded', () => {
      requestAnimationFrame(updateStatusTicker);
    });

    function setAuthModalError(message = '') {
      const errBox = document.getElementById('authModalError');
      if (!errBox) return;
      const clean = String(message || '').trim();
      if (!clean) {
        errBox.textContent = '';
        errBox.classList.add('hidden');
      } else {
        errBox.textContent = clean;
        errBox.classList.remove('hidden');
      }
    }

    function setAuthButtonsLoading(isLoading) {
      const btnLogin = document.getElementById('btnModalLogin');
      const btnReg = document.getElementById('btnModalRegister');
      const loading = Boolean(isLoading);
      if (btnLogin) {
        btnLogin.disabled = loading;
        btnLogin.classList.toggle('is-loading', loading);
        btnLogin.innerHTML = loading
          ? '<span class="auth-btn-spinner" aria-hidden="true"></span><span>Войти</span>'
          : 'Войти';
      }
      if (btnReg) {
        btnReg.disabled = loading;
        btnReg.classList.toggle('is-loading', loading);
        btnReg.innerHTML = loading
          ? '<span class="auth-btn-spinner" aria-hidden="true"></span><span>Зарегистрироваться</span>'
          : 'Зарегистрироваться';
      }
    }

    function bindPressFeedback(el) {
      if (!el) return;
      const pressOn = () => el.classList.add('btn-pressed');
      const pressOff = () => el.classList.remove('btn-pressed');
      el.addEventListener('pointerdown', pressOn);
      el.addEventListener('pointerup', pressOff);
      el.addEventListener('pointerleave', pressOff);
      el.addEventListener('pointercancel', pressOff);
    }

    function defaultWorkoutTitle(index) {
      const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К', 'Л', 'М'];
      return letters[index] ? `Тренировка ${letters[index]}` : `Тренировка ${index + 1}`;
    }

    function formatDateRuLocal(dateObj) {
      if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return '';
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const yyyy = dateObj.getFullYear();
      return `${dd}.${mm}.${yyyy}`;
    }

    function formatDateIsoLocal(dateObj) {
      if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return '';
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const yyyy = dateObj.getFullYear();
      return `${yyyy}-${mm}-${dd}`;
    }

    function getNextMondayDate(fromDate = new Date()) {
      const d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
      const day = d.getDay();
      const daysUntilMonday = day === 1 ? 7 : ((8 - day) % 7);
      d.setDate(d.getDate() + daysUntilMonday);
      return d;
    }

    function parseDdMmYyyyToDate(str) {
      const clean = String(str || '').trim();
      const match = clean.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (!match) return null;
      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      if (month < 1 || month > 12 || day < 1 || day > 31) return null;
      const dt = new Date(year, month - 1, day);
      if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
        return null;
      }
      return dt;
    }

    function isoToDdMmYyyy(isoStr) {
      const clean = String(isoStr || '').trim();
      const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) return '';
      return `${match[3]}.${match[2]}.${match[1]}`;
    }

    function resolveStartDateObject(rawValue = null) {
      const val = rawValue !== null ? String(rawValue).trim() : String(state.strategyStartDate || '').trim();
      if (!val || val.toLowerCase().includes('следующий понедельник')) {
        return getNextMondayDate(new Date());
      }
      const parsedRu = parseDdMmYyyyToDate(val);
      if (parsedRu) return parsedRu;
      const isoMatch = val.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (isoMatch) {
        return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      }
      return getNextMondayDate(new Date());
    }

    function getEffectiveStartDateRu(rawValue = null) {
      return formatDateRuLocal(resolveStartDateObject(rawValue));
    }

    function getModalStartDateRaw() {
      const modalStartInput = document.getElementById('strategyStartDateText');
      const modalEl = document.getElementById('newStrategyModal');
      if (modalStartInput && modalEl && !modalEl.classList.contains('hidden')) {
        return modalStartInput.value.trim();
      }
      return state.strategyStartDate;
    }

    function calculateEndDateFromMonths(monthsVal, startDateRaw = null) {
      const months = Number(String(monthsVal ?? '').replace(',', '.').trim());
      if (!months || months <= 0 || isNaN(months)) return '';

      const baseStart = resolveStartDateObject(startDateRaw);
      const target = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate());
      const wholeMonths = Math.floor(months);
      const fracDays = Math.round((months - wholeMonths) * AVG_DAYS_PER_MONTH);

      if (wholeMonths > 0) {
        target.setMonth(target.getMonth() + wholeMonths);
      }
      if (fracDays > 0) {
        target.setDate(target.getDate() + fracDays);
      }

      return formatDateRuLocal(target);
    }

    function calculateMonthsFromEndDate(endDateVal, startDateRaw = null) {
      const endDate = parseDdMmYyyyToDate(endDateVal);
      if (!endDate) return '';

      const baseStart = resolveStartDateObject(startDateRaw);
      const startMidnight = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate());
      const endMidnight = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

      if (endMidnight <= startMidnight) return '';

      const diffMs = endMidnight.getTime() - startMidnight.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      const rawMonths = diffDays / AVG_DAYS_PER_MONTH;

      const nearestHalf = Math.round(rawMonths * 2) / 2;
      if (nearestHalf >= 0.5 && Math.abs(rawMonths - nearestHalf) <= 0.12) {
        return String(nearestHalf);
      }
      return String(Number(rawMonths.toFixed(1)));
    }

    function getDaysLabel(days) {
      if (!Array.isArray(days) || days.length === 0) return '';
      return WEEKDAYS.filter(d => days.includes(d.id)).map(d => d.short).join(', ');
    }

    function formatSessionScheduleBadges(session) {
      const parts = [];
      const daysStr = getDaysLabel(session.days);
      if (daysStr) parts.push(daysStr);
      if (session.restDays !== '' && session.restDays !== undefined && session.restDays !== null) {
        const r = Number(session.restDays);
        if (!isNaN(r) && r >= 0) {
          parts.push(`отдых после: ${r} дн.`);
        }
      }
      return parts.join(' • ');
    }

    function syncDurationInputsInModal() {
      const monthsInp = document.getElementById('splitDurationMonthsInput');
      const endDateTextInp = document.getElementById('splitEndDateText');
      const endDatePickerInp = document.getElementById('splitEndDatePicker');
      if (!monthsInp || !endDateTextInp || !endDatePickerInp) return;

      const mStr = state.splitDurationMonths ? String(state.splitDurationMonths).trim() : '';
      let eStr = state.splitEndDate ? String(state.splitEndDate).trim() : '';

      if (!eStr && mStr) {
        eStr = calculateEndDateFromMonths(mStr, getModalStartDateRaw());
      }

      monthsInp.value = mStr;
      endDateTextInp.value = eStr;

      const parsedEnd = parseDdMmYyyyToDate(eStr);
      if (parsedEnd) {
        endDatePickerInp.value = formatDateIsoLocal(parsedEnd);
      } else {
        const startObj = resolveStartDateObject(getModalStartDateRaw());
        const defaultEnd = new Date(startObj.getFullYear(), startObj.getMonth() + 2, startObj.getDate());
        endDatePickerInp.value = formatDateIsoLocal(defaultEnd);
      }
    }

    function syncStartDateInputsFromState() {
      const textInp = document.getElementById('strategyStartDateText');
      const pickerInp = document.getElementById('strategyStartDatePicker');
      if (!textInp || !pickerInp) return;

      const resolved = resolveStartDateObject(state.strategyStartDate);
      pickerInp.value = formatDateIsoLocal(resolved);

      if (!state.strategyStartDate || state.strategyStartDate.toLowerCase().includes('следующий понедельник')) {
        textInp.value = '';
        textInp.placeholder = 'Следующий понедельник!';
      } else {
        textInp.value = state.strategyStartDate;
      }
    }

    function getStrategyUserKey(username = null) {
      const u = String(username !== null ? username : state.username || '').trim().toLowerCase();
      return u || '__guest__';
    }

    function readStrategyStore() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.strategyByUser);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch (e) {
        logMsg('Ошибка чтения хранилища стратегий: ' + e.message);
      }
      return {};
    }

    function writeStrategyForUser(username, payload) {
      const store = readStrategyStore();
      const key = getStrategyUserKey(username);
      store[key] = payload;
      localStorage.setItem(STORAGE_KEYS.strategyByUser, JSON.stringify(store));
    }

    function hasActiveStrategyData(obj) {
      if (!obj) return false;
      const hasSessions = Array.isArray(obj.splitSessions) && obj.splitSessions.length > 0;
      const hasItems = Array.isArray(obj.strategyItems) && obj.strategyItems.length > 0;
      const hasStart = Boolean(String(obj.strategyStartDate || '').trim());
      const hasDuration = Boolean(String(obj.splitDurationMonths || '').trim()) || Boolean(String(obj.splitEndDate || '').trim());
      const hasDeload = String(obj.deloadPeriod || '').trim() !== '' || String(obj.deloadDepth || '').trim() !== '';
      return hasSessions || hasItems || hasStart || hasDuration || hasDeload;
    }

    function resetStrategyStateToEmpty(persistForCurrentUser = true) {
      state.strategyStartDate = '';
      state.splitDurationMonths = '';
      state.splitEndDate = '';
      state.deloadPeriod = '';
      state.deloadDepth = '';
      state.splitSessions = [];
      state.expandedWorkoutTitle = '';
      state.strategyItems = [];
      if (persistForCurrentUser) {
        writeStrategyForUser(state.username, {
          strategyStartDate: '',
          splitDurationMonths: '',
          splitEndDate: '',
          deloadPeriod: '',
          deloadDepth: '',
          splitSessions: [],
          expandedWorkoutTitle: '',
          strategyItems: []
        });
      }
      syncStartDateInputsFromState();
      syncDurationInputsInModal();
      renderStrategySummaryMeta();
      renderSplitBadge();
      renderSplitWorkoutsAccordion();
    }

    function normalizeStrategyPayload(rawStrategy, fallbackExpanded = '') {
      const sessions = Array.isArray(rawStrategy.splitSessions)
        ? rawStrategy.splitSessions.map((s, idx) => {
            const rawTitle = String(s.title || s.name || '').trim();
            const title = rawTitle
              ? (rawTitle.toLowerCase().startsWith('тренировка') ? rawTitle : `Тренировка ${rawTitle}`)
              : defaultWorkoutTitle(idx);
            return {
              title,
              days: Array.isArray(s.days) ? s.days.map(Number) : [],
              restDays: s.restDays !== undefined ? String(s.restDays) : ''
            };
          })
        : [];

      const startDate = String(rawStrategy.strategyStartDate || '');
      let durationMonths = rawStrategy.splitDurationMonths !== undefined && rawStrategy.splitDurationMonths !== null
        ? String(rawStrategy.splitDurationMonths).trim()
        : '';
      let endDate = rawStrategy.splitEndDate !== undefined && rawStrategy.splitEndDate !== null
        ? String(rawStrategy.splitEndDate).trim()
        : '';

      if (!endDate && durationMonths) {
        endDate = calculateEndDateFromMonths(durationMonths, startDate);
      } else if (!durationMonths && endDate) {
        durationMonths = calculateMonthsFromEndDate(endDate, startDate);
      }

      const deloadPeriod = rawStrategy.deloadPeriod !== undefined && rawStrategy.deloadPeriod !== null
        ? String(rawStrategy.deloadPeriod).trim()
        : '';
      const deloadDepth = rawStrategy.deloadDepth !== undefined && rawStrategy.deloadDepth !== null
        ? String(rawStrategy.deloadDepth).replace('%', '').trim()
        : '';

      const items = Array.isArray(rawStrategy.strategyItems)
        ? rawStrategy.strategyItems.map(item => {
            const wRaw = String(item.workout || '').trim();
            const wTitle = wRaw
              ? (wRaw.toLowerCase().startsWith('тренировка') ? wRaw : `Тренировка ${wRaw}`)
              : ((sessions[0] && sessions[0].title) || 'Тренировка А');
            return {
              workout: wTitle,
              exercise: item.exercise !== undefined && item.exercise !== null ? String(item.exercise) : 'Упражнение',
              startWeight: item.startWeight ?? 0,
              startSets: item.startSets ?? 0,
              startReps: item.startReps ?? 0,
              startRir: item.startRir ?? 0,
              stepWeight: item.stepWeight ?? 2.5,
              targetWeight: item.targetWeight ?? 0,
              targetSets: item.targetSets ?? 0,
              targetReps: item.targetReps ?? 0,
              targetRir: item.targetRir ?? 0
            };
          })
        : [];

      const expanded = '';

      return {
        strategyStartDate: startDate,
        splitDurationMonths: durationMonths,
        splitEndDate: endDate,
        deloadPeriod,
        deloadDepth,
        splitSessions: sessions,
        expandedWorkoutTitle: expanded,
        strategyItems: items
      };
    }

    function applyServerStrategyState(serverStrategy) {
      if (!isLoggedIn()) return;
      const localSaved = readStrategyStore()[getStrategyUserKey(state.username)];
      const serverConfigured = Boolean(serverStrategy && (serverStrategy.isConfigured || hasActiveStrategyData(serverStrategy)));

      if (serverConfigured) {
        const normalized = normalizeStrategyPayload(serverStrategy, '');
        state.strategyStartDate = normalized.strategyStartDate;
        state.splitDurationMonths = normalized.splitDurationMonths;
        state.splitEndDate = normalized.splitEndDate;
        state.deloadPeriod = normalized.deloadPeriod;
        state.deloadDepth = normalized.deloadDepth;
        state.splitSessions = normalized.splitSessions;
        state.expandedWorkoutTitle = normalized.expandedWorkoutTitle;
        state.strategyItems = normalized.strategyItems;
        writeStrategyForUser(state.username, normalized);
      } else if (localSaved && hasActiveStrategyData(localSaved)) {
        const normalized = normalizeStrategyPayload(localSaved, localSaved.expandedWorkoutTitle);
        state.strategyStartDate = normalized.strategyStartDate;
        state.splitDurationMonths = normalized.splitDurationMonths;
        state.splitEndDate = normalized.splitEndDate;
        state.deloadPeriod = normalized.deloadPeriod;
        state.deloadDepth = normalized.deloadDepth;
        state.splitSessions = normalized.splitSessions;
        state.expandedWorkoutTitle = normalized.expandedWorkoutTitle;
        state.strategyItems = normalized.strategyItems;
      } else {
        resetStrategyStateToEmpty(false);
      }

      syncStartDateInputsFromState();
      syncDurationInputsInModal();
      renderStrategySummaryMeta();
      renderSplitBadge();
      renderSplitWorkoutsAccordion();
    }

    function saveStrategyBuilderState() {
      const payload = {
        strategyStartDate: state.strategyStartDate,
        splitDurationMonths: state.splitDurationMonths,
        splitEndDate: state.splitEndDate,
        deloadPeriod: state.deloadPeriod,
        deloadDepth: state.deloadDepth,
        splitSessions: state.splitSessions,
        expandedWorkoutTitle: state.expandedWorkoutTitle,
        strategyItems: state.strategyItems
      };
      writeStrategyForUser(state.username, payload);
      renderStrategySummaryMeta();
      renderSplitBadge();
      renderSplitWorkoutsAccordion();
    }

    function renderStrategySummaryMeta() {
      const metaEl = document.getElementById('strategySummaryMeta');
      if (!metaEl) return;
      const hasAnyConfig =
        state.splitSessions.length > 0 ||
        state.strategyItems.length > 0 ||
        Boolean(state.strategyStartDate) ||
        Boolean(state.splitDurationMonths) ||
        Boolean(state.splitEndDate) ||
        state.deloadPeriod !== '' ||
        state.deloadDepth !== '';

      if (!hasAnyConfig) {
        metaEl.textContent = 'Стратегия и сплит ещё не настроены. Нажмите «Настроить сплит» для создания.';
        return;
      }
      const resolved = resolveStartDateObject(state.strategyStartDate);
      const isNextMon = !state.strategyStartDate || state.strategyStartDate.toLowerCase().includes('следующий понедельник');
      const label = isNextMon
        ? `Следующий понедельник! (${formatDateRuLocal(resolved) || '—'})`
        : state.strategyStartDate;

      const parts = [`Начинаем с: ${label}`];
      const computedEnd = state.splitEndDate || calculateEndDateFromMonths(state.splitDurationMonths, state.strategyStartDate);
      if (computedEnd || state.splitDurationMonths) {
        const endParts = [];
        if (computedEnd) endParts.push(`заканчиваем ${computedEnd}`);
        if (state.splitDurationMonths) endParts.push(`через ${state.splitDurationMonths} мес.`);
        parts.push(endParts.join(' '));
      }
      if (state.deloadPeriod !== '' || state.deloadDepth !== '') {
        const pTxt = state.deloadPeriod !== '' ? `каждые ${state.deloadPeriod} тр.` : '';
        const dTxt = state.deloadDepth !== '' ? `глубина ${state.deloadDepth}%` : '';
        parts.push(`Разгрузка: ${[pTxt, dTxt].filter(Boolean).join(', ')}`);
      }
      metaEl.textContent = parts.join(' • ');
    }

    function loadStrategyBuilderState() {
      if (!isLoggedIn()) {
        resetStrategyStateToEmpty(false);
        return;
      }
      const store = readStrategyStore();
      const saved = store[getStrategyUserKey(state.username)];
      if (saved && hasActiveStrategyData(saved)) {
        const normalized = normalizeStrategyPayload(saved, '');
        state.strategyStartDate = normalized.strategyStartDate;
        state.splitDurationMonths = normalized.splitDurationMonths;
        state.splitEndDate = normalized.splitEndDate;
        state.deloadPeriod = normalized.deloadPeriod;
        state.deloadDepth = normalized.deloadDepth;
        state.splitSessions = normalized.splitSessions;
        state.expandedWorkoutTitle = normalized.expandedWorkoutTitle;
        state.strategyItems = normalized.strategyItems;
      } else {
        state.strategyStartDate = '';
        state.splitDurationMonths = '';
        state.splitEndDate = '';
        state.deloadPeriod = '';
        state.deloadDepth = '';
        state.splitSessions = [];
        state.expandedWorkoutTitle = '';
        state.strategyItems = [];
      }

      syncStartDateInputsFromState();
      syncDurationInputsInModal();
      renderStrategySummaryMeta();
      renderSplitBadge();
      renderSplitWorkoutsAccordion();
    }

    function renderSplitBadge() {
      const badge = document.getElementById('splitBadge');
      const count = state.splitSessions.length;
      if (count === 0) {
        badge.textContent = 'Сплит не настроен';
        return;
      }
      const shortNames = state.splitSessions.map(s => s.title.replace(/^тренировка\s+/i, '')).join(', ');
      badge.textContent = `Сплит: ${count} тр. (${shortNames})`;
    }

    function renderSplitWorkoutsAccordion() {
      const container = document.getElementById('splitWorkoutsAccordion');
      container.innerHTML = '';

      if (!state.splitSessions.length) {
        container.innerHTML = '<div class="meta-line">Список тренировок пуст. Нажмите «Настроить сплит», чтобы задать сплит, а затем добавьте упражнения в тренировки.</div>';
        return;
      }

      state.splitSessions.forEach(session => {
        const isExpanded = state.expandedWorkoutTitle === session.title;
        const scheduleBadge = formatSessionScheduleBadges(session);
        const exForWorkout = state.strategyItems
          .map((item, globalIdx) => ({ item, globalIdx }))
          .filter(entry => entry.item.workout === session.title);

        const box = document.createElement('div');
        box.className = 'split-workout-box' + (isExpanded ? ' active-workout' : '');

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'split-workout-toggle';
        toggleBtn.innerHTML = `
          <div>
            <strong>${escapeHtml(session.title)}</strong>
            ${scheduleBadge ? `<span class="badge" style="margin-left: 8px;">${escapeHtml(scheduleBadge)}</span>` : ''}
          </div>
          <span class="meta-line" style="margin: 0;">Упражнений: ${exForWorkout.length} • ${isExpanded ? 'Скрыть ▲' : 'Открыть ▼'}</span>
        `;
        toggleBtn.addEventListener('click', () => {
          state.expandedWorkoutTitle = isExpanded ? '' : session.title;
          saveStrategyBuilderState();
        });
        box.appendChild(toggleBtn);

        if (isExpanded) {
          const body = document.createElement('div');
          body.className = 'split-workout-body';

          const topActions = document.createElement('div');
          topActions.className = 'row';
          topActions.style.marginBottom = '10px';
          topActions.innerHTML = `
            <button type="button" class="small primary" data-add-for-workout="${escapeHtml(session.title)}">+ Добавить упражнение в «${escapeHtml(session.title)}»</button>
          `;
          body.appendChild(topActions);

          if (exForWorkout.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'meta-line';
            empty.textContent = 'В этой тренировке пока нет упражнений. Нажмите кнопку выше, чтобы добавить.';
            body.appendChild(empty);
          } else {
            exForWorkout.forEach(({ item, globalIdx }, idx) => {
              const card = document.createElement('div');
              card.className = 'strategy-card';
              card.innerHTML = `
                <div class="strategy-card-top">
                  <strong>${idx + 1}. ${escapeHtml(item.exercise)}</strong>
                  <div class="row">
                    <button type="button" class="small" data-edit-strategy="${globalIdx}">Изменить</button>
                    <button type="button" class="small danger" data-del-strategy="${globalIdx}">Удалить</button>
                  </div>
                </div>
                <div class="strategy-summary">
                  <strong>Старт:</strong> ${item.startWeight ?? 0} кг • ${item.startSets ?? 0}×${item.startReps ?? 0} RIR ${item.startRir ?? 0}
                  &nbsp;|&nbsp;
                  <strong>Цель:</strong> ${item.targetWeight ?? 0} кг • ${item.targetSets ?? 0}×${item.targetReps ?? 0} RIR ${item.targetRir ?? 0}
                </div>
              `;
              body.appendChild(card);
            });
          }

          box.appendChild(body);
        }

        container.appendChild(box);
      });

      container.querySelectorAll('[data-add-for-workout]').forEach(btn => {
        bindPressFeedback(btn);
        btn.addEventListener('click', () => {
          const wTitle = btn.getAttribute('data-add-for-workout');
          openExerciseWizard(null, wTitle);
        });
      });

      container.querySelectorAll('[data-edit-strategy]').forEach(btn => {
        bindPressFeedback(btn);
        btn.addEventListener('click', () => {
          const index = Number(btn.getAttribute('data-edit-strategy'));
          openExerciseWizard(index);
        });
      });

      container.querySelectorAll('[data-del-strategy]').forEach(btn => {
        bindPressFeedback(btn);
        btn.addEventListener('click', () => {
          const index = Number(btn.getAttribute('data-del-strategy'));
          const removed = state.strategyItems[index];
          state.strategyItems.splice(index, 1);
          saveStrategyBuilderState();
          if (removed) {
            logMsg(`Удалено упражнение: ${removed.exercise}`);
          }
        });
      });
    }

    function buildStrategyRowsForSheet() {
      const resolvedStart = getEffectiveStartDateRu(state.strategyStartDate);
      const monthsNum = Number(String(state.splitDurationMonths || '').replace(',', '.').trim());
      const hasMonths = Boolean(state.splitDurationMonths) && !isNaN(monthsNum) && monthsNum > 0;
      const computedEndDate = state.splitEndDate || (hasMonths ? calculateEndDateFromMonths(monthsNum, state.strategyStartDate) : '');
      const deloadPeriodVal = state.deloadPeriod !== '' && !isNaN(Number(state.deloadPeriod))
        ? Number(state.deloadPeriod)
        : '';
      const deloadDepthVal = state.deloadDepth !== '' && !isNaN(Number(state.deloadDepth))
        ? Number(state.deloadDepth)
        : '';

      if (state.strategyItems.length > 0) {
        return state.strategyItems.map(item => {
          const session = state.splitSessions.find(s => s.title === item.workout);
          const daysStr = session && session.days && session.days.length ? getDaysLabel(session.days) : '';
          const row = {
            'Дата старта': resolvedStart,
            'Дата завершения': computedEndDate,
            'Дата окончания': computedEndDate,
            'Тренировка': item.workout || 'Тренировка А',
            'Упражнение': item.exercise || '',
            'Старт вес': Number(item.startWeight ?? 0),
            'Старт подходов': Number(item.startSets ?? 0),
            'Старт повторений': Number(item.startReps ?? 0),
            'Старт RIR': Number(item.startRir ?? 0),
            'Цель вес': Number(item.targetWeight ?? 0),
            'Цель подходов': Number(item.targetSets ?? 0),
            'Цель повторений': Number(item.targetReps ?? 0),
            'Цель RIR': Number(item.targetRir ?? 0),
            'Шаг веса': Number(item.stepWeight ?? 2.5),
            'Период разгрузки': (item.deloadPeriod !== undefined && item.deloadPeriod !== '' && Number.isFinite(Number(item.deloadPeriod))) ? Number(item.deloadPeriod) : deloadPeriodVal,
            'Глубина разгрузки': (item.deloadDepth !== undefined && item.deloadDepth !== '' && Number.isFinite(Number(item.deloadDepth))) ? Number(item.deloadDepth) : deloadDepthVal
          };
          if (daysStr) {
            row['День недели'] = daysStr;
            row['Дни недели'] = daysStr;
          }
          if (session && session.restDays !== '' && session.restDays !== undefined) {
            const r = Number(session.restDays);
            if (!isNaN(r) && r >= 0) {
              row['Дней отдыха'] = r;
              row['Дней отдыха после'] = r;
            }
          }
          if (hasMonths) {
            row['Срок (мес.)'] = monthsNum;
          }
          return row;
        });
      }

      return state.splitSessions.map(session => {
        const daysStr = session.days && session.days.length ? getDaysLabel(session.days) : '';
        const row = {
          'Дата старта': resolvedStart,
          'Дата завершения': computedEndDate,
          'Дата окончания': computedEndDate,
          'Тренировка': session.title || 'Тренировка А',
          'Упражнение': '',
          'Период разгрузки': deloadPeriodVal,
          'Глубина разгрузки': deloadDepthVal
        };
        if (daysStr) {
          row['День недели'] = daysStr;
          row['Дни недели'] = daysStr;
        }
        if (session.restDays !== '' && session.restDays !== undefined) {
          const r = Number(session.restDays);
          if (!isNaN(r) && r >= 0) {
            row['Дней отдыха'] = r;
            row['Дней отдыха после'] = r;
          }
        }
        if (hasMonths) {
          row['Срок (мес.)'] = monthsNum;
        }
        return row;
      });
    }

    let modalZCounter = 1005;
    function openModal(id) {
      const el = document.getElementById(id);
      if (!el) return;
      modalZCounter += 1;
      el.style.zIndex = String(modalZCounter);
      el.classList.remove('hidden');
    }

    function closeModal(id) {
      document.getElementById(id).classList.add('hidden');
    }

    function collectDraftSessionsFromDom() {
      const items = Array.from(document.querySelectorAll('#splitDraftSessionsList [data-session-card]'));
      return items.map((card, i) => {
        const titleInp = card.querySelector('input[data-session-title]');
        const restInp = card.querySelector('input[data-session-rest]');
        const checkedDays = Array.from(card.querySelectorAll('input[type="checkbox"][data-day-id]:checked'))
          .map(cb => Number(cb.getAttribute('data-day-id')));
        const rawTitle = titleInp ? titleInp.value.trim() : '';
        return {
          title: rawTitle || defaultWorkoutTitle(i),
          days: checkedDays,
          restDays: restInp ? restInp.value.trim() : ''
        };
      });
    }

    function renderSplitDraftSessions(count, baseSessions = []) {
      const container = document.getElementById('splitDraftSessionsList');
      const n = Math.max(1, Math.min(12, parseInt(count, 10) || 1));
      container.innerHTML = '';

      for (let i = 0; i < n; i++) {
        const prev = baseSessions[i];
        const titleVal = prev && prev.title ? prev.title : defaultWorkoutTitle(i);
        const selectedDays = prev && Array.isArray(prev.days) ? prev.days : [];
        const restVal = prev && prev.restDays !== undefined ? prev.restDays : '';

        const rowDiv = document.createElement('div');
        rowDiv.className = 'sub-card';
        rowDiv.setAttribute('data-session-card', String(i));
        rowDiv.style.padding = '12px';
        rowDiv.style.marginBottom = '10px';

        const chipsHtml = WEEKDAYS.map(d => {
          const checked = selectedDays.includes(d.id);
          return `
            <label class="day-chip ${checked ? 'checked' : ''}">
              <input type="checkbox" data-day-id="${d.id}" ${checked ? 'checked' : ''} />
              ${d.short}
            </label>
          `;
        }).join('');

        rowDiv.innerHTML = `
          <div class="split-session-stack">
            <label>
              Название тренировки
              <input type="text" data-session-title value="${escapeHtml(titleVal)}" placeholder="${escapeHtml(defaultWorkoutTitle(i))}" />
            </label>
            <label>
              Дней отдыха после тренировки
              <input type="number" min="0" max="30" step="1" data-session-rest value="${escapeHtml(restVal)}" placeholder="например: 2" />
            </label>
            <div>
              <div style="font-size: 0.82rem; color: var(--muted); margin-bottom: 4px;">День недели</div>
              <div class="days-row">${chipsHtml}</div>
            </div>
          </div>
        `;
        container.appendChild(rowDiv);
      }

      container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', () => {
          const chip = cb.closest('.day-chip');
          if (chip) chip.classList.toggle('checked', cb.checked);
        });
      });
    }

    function openConfigureSplitModal() {
      document.getElementById('newStrategyModalTitle').textContent = 'Настроить сплит';
      syncStartDateInputsFromState();
      syncDurationInputsInModal();
      const count = state.splitSessions.length || 3;
      document.getElementById('splitSessionsCountInput').value = count;
      renderSplitDraftSessions(count, state.splitSessions);
      openModal('newStrategyModal');
      logMsg('Открыто окно «Настроить сплит».');
    }

    function saveStrategyFromModal() {
      const textVal = document.getElementById('strategyStartDateText').value.trim();
      let nextStartDate = '';
      if (!textVal || textVal.toLowerCase().includes('следующий понедельник')) {
        nextStartDate = '';
      } else {
        const parsed = parseDdMmYyyyToDate(textVal);
        if (!parsed) {
          logMsg('Введите дату старта в формате DD.MM.YYYY или выберите в календаре.');
          document.getElementById('strategyStartDateText').focus();
          return;
        }
        nextStartDate = formatDateRuLocal(parsed);
      }

      const monthsInp = document.getElementById('splitDurationMonthsInput');
      const endDateTextInp = document.getElementById('splitEndDateText');

      let monthsRaw = monthsInp.value.replace(',', '.').trim();
      let endDateRaw = endDateTextInp.value.trim();

      let parsedEndDate = null;
      if (endDateRaw) {
        parsedEndDate = parseDdMmYyyyToDate(endDateRaw);
        if (!parsedEndDate) {
          logMsg('Введите дату завершения сплита в формате DD.MM.YYYY или выберите в календаре.');
          endDateTextInp.focus();
          return;
        }
        endDateRaw = formatDateRuLocal(parsedEndDate);
        endDateTextInp.value = endDateRaw;
      }

      let parsedMonthsNum = monthsRaw !== '' ? Number(monthsRaw) : NaN;
      if (monthsRaw !== '' && (isNaN(parsedMonthsNum) || parsedMonthsNum <= 0)) {
        logMsg('Укажите корректное количество месяцев длительности сплита (больше 0).');
        monthsInp.focus();
        return;
      }

      if (!isNaN(parsedMonthsNum) && parsedMonthsNum > 0 && !endDateRaw) {
        endDateRaw = calculateEndDateFromMonths(parsedMonthsNum, nextStartDate);
        endDateTextInp.value = endDateRaw;
      } else if (endDateRaw && (isNaN(parsedMonthsNum) || parsedMonthsNum <= 0)) {
        const calcM = calculateMonthsFromEndDate(endDateRaw, nextStartDate);
        if (calcM) {
          monthsRaw = calcM;
          parsedMonthsNum = Number(calcM);
          monthsInp.value = calcM;
        }
      }

      state.strategyStartDate = nextStartDate;
      state.splitDurationMonths = (!isNaN(parsedMonthsNum) && parsedMonthsNum > 0) ? String(parsedMonthsNum) : '';
      state.splitEndDate = endDateRaw || '';

      const count = Math.max(1, Math.min(12, parseInt(document.getElementById('splitSessionsCountInput').value, 10) || 3));
      const nextSessions = collectDraftSessionsFromDom().slice(0, count);
      while (nextSessions.length < count) {
        nextSessions.push({ title: defaultWorkoutTitle(nextSessions.length), days: [], restDays: '' });
      }

      const oldToNewTitle = {};
      state.splitSessions.forEach((oldSess, idx) => {
        if (nextSessions[idx]) {
          oldToNewTitle[oldSess.title] = nextSessions[idx].title;
        }
      });

      state.splitSessions = nextSessions;

      const mappedExpanded = oldToNewTitle[state.expandedWorkoutTitle] || state.expandedWorkoutTitle;
      if (!nextSessions.some(s => s.title === mappedExpanded)) {
        state.expandedWorkoutTitle = '';
      } else {
        state.expandedWorkoutTitle = mappedExpanded;
      }

      state.strategyItems = state.strategyItems.map(item => {
        const updatedWorkout = oldToNewTitle[item.workout] || item.workout;
        const targetWorkout = nextSessions.some(s => s.title === updatedWorkout)
          ? updatedWorkout
          : ((nextSessions[0] && nextSessions[0].title) || updatedWorkout);
        return Object.assign({}, item, {
          workout: targetWorkout
        });
      });

      saveStrategyBuilderState();
      closeModal('newStrategyModal');
      const effectiveStart = getEffectiveStartDateRu(state.strategyStartDate);
      const endNote = state.splitEndDate
        ? `, заканчиваем ${state.splitEndDate}${state.splitDurationMonths ? ` (через ${state.splitDurationMonths} мес.)` : ''}`
        : (state.splitDurationMonths ? `, через ${state.splitDurationMonths} мес.` : '');
      const deloadNote = (state.deloadPeriod || state.deloadDepth)
        ? `, разгрузка: каждые ${state.deloadPeriod || '—'} тр. (${state.deloadDepth || '0'}%)`
        : '';
      logMsg(`Сплит применён: дата старта ${effectiveStart}${endNote}, тренировок в сплите: ${count}${deloadNote}.`);
    }

    function populateWorkoutSelect(selectedWorkout) {
      const select = document.getElementById('wizWorkoutSelect');
      const titles = state.splitSessions.map(s => s.title);
      if (selectedWorkout && !titles.includes(selectedWorkout)) {
        titles.push(selectedWorkout);
      }

      select.innerHTML = '';
      titles.forEach(wTitle => {
        const opt = document.createElement('option');
        opt.value = wTitle;
        opt.textContent = wTitle;
        if (wTitle === selectedWorkout) opt.selected = true;
        select.appendChild(opt);
      });
    }

    function openExerciseWizard(editIndex = null, defaultWorkout = '') {
      state.editingIndex = editIndex;
      const isEdit = editIndex !== null && state.strategyItems[editIndex];
      const fallbackWorkout = defaultWorkout
        || state.expandedWorkoutTitle
        || (state.splitSessions[0] && state.splitSessions[0].title)
        || 'Тренировка А';
      const item = isEdit ? state.strategyItems[editIndex] : {
        workout: fallbackWorkout,
        exercise: '',
        startWeight: '',
        startSets: '',
        startReps: '',
        startRir: '',
        targetWeight: '',
        targetSets: '',
        targetReps: '',
        targetRir: '',
        stepWeight: ''
      };

      document.getElementById('exerciseWizardTitle').textContent = isEdit ? 'Редактировать упражнение' : 'Добавить упражнение';
      document.getElementById('btnWizardFinish').textContent = isEdit ? 'Сохранить упражнение' : 'Добавить в стратегию';
      populateWorkoutSelect(item.workout);
      document.getElementById('wizExerciseName').value = item.exercise || '';

      document.getElementById('wizStartWeight').value = item.startWeight ?? '';
      document.getElementById('wizStartSets').value = item.startSets ?? '';
      document.getElementById('wizStartReps').value = item.startReps ?? '';
      document.getElementById('wizStartRir').value = item.startRir ?? '';
      document.getElementById('wizStepWeight').value = item.stepWeight ?? '';

      document.getElementById('wizTargetWeight').value = item.targetWeight ?? '';
      document.getElementById('wizTargetSets').value = item.targetSets ?? '';
      document.getElementById('wizTargetReps').value = item.targetReps ?? '';
      document.getElementById('wizTargetRir').value = item.targetRir ?? '';
      const pEl = document.getElementById('wizDeloadPeriod');
      const dEl = document.getElementById('wizDeloadDepth');
      const parsedP = Number(item.deloadPeriod);
      const parsedD = Number(item.deloadDepth);
      if (pEl) pEl.value = (item.deloadPeriod !== undefined && item.deloadPeriod !== '' && Number.isFinite(parsedP) && parsedP > 0) ? String(parsedP) : '6';
      if (dEl) dEl.value = (item.deloadDepth !== undefined && item.deloadDepth !== '' && Number.isFinite(parsedD) && parsedD >= 0) ? String(parsedD) : '10';

      openModal('exerciseWizardModal');
      setTimeout(() => document.getElementById('wizExerciseName').focus(), 20);
    }

    function finishExerciseWizard() {
      const name = document.getElementById('wizExerciseName').value.trim();
      if (!name) {
        document.getElementById('wizExerciseName').focus();
        logMsg('Укажите название упражнения (например, «Жим штанги лежа»).');
        return;
      }

      const chosenWorkout = document.getElementById('wizWorkoutSelect').value || (state.splitSessions[0] && state.splitSessions[0].title) || 'Тренировка А';

      const newItem = {
        workout: chosenWorkout,
        exercise: name,
        startWeight: Number(document.getElementById('wizStartWeight').value || 0),
        startSets: Number(document.getElementById('wizStartSets').value || 0),
        startReps: Number(document.getElementById('wizStartReps').value || 0),
        startRir: Number(document.getElementById('wizStartRir').value || 0),
        stepWeight: Number(document.getElementById('wizStepWeight').value || 2.5),
        targetWeight: Number(document.getElementById('wizTargetWeight').value || 0),
        targetSets: Number(document.getElementById('wizTargetSets').value || 0),
        targetReps: Number(document.getElementById('wizTargetReps').value || 0),
        targetRir: Number(document.getElementById('wizTargetRir').value || 0),
        deloadPeriod: (function() {
          const v = document.getElementById('wizDeloadPeriod')?.value;
          const n = Number(String(v ?? '').trim());
          return (v !== '' && v !== undefined && Number.isFinite(n) && n > 0) ? n : 6;
        })(),
        deloadDepth: (function() {
          const v = document.getElementById('wizDeloadDepth')?.value;
          const n = Number(String(v ?? '').trim());
          return (v !== '' && v !== undefined && Number.isFinite(n) && n >= 0) ? n : 10;
        })()
      };

      state.expandedWorkoutTitle = chosenWorkout;

      if (state.editingIndex !== null && state.strategyItems[state.editingIndex]) {
        state.strategyItems[state.editingIndex] = newItem;
        logMsg(`Обновлено упражнение «${newItem.exercise}» (${newItem.workout}).`);
      } else {
        state.strategyItems.push(newItem);
        logMsg(`Добавлено упражнение «${newItem.exercise}» в «${newItem.workout}».`);
      }

      saveStrategyBuilderState();
      closeModal('exerciseWizardModal');
    }

    function isLoggedIn() {
      return Boolean(state.username && state.token);
    }

    function syncProfileUsernameField() {
      const profUserInp = document.getElementById('profUsername');
      if (!profUserInp) return;
      profUserInp.value = state.username || '';
      profUserInp.placeholder = isLoggedIn() ? '' : 'вход не выполнен';
    }

    function clearProfileFields() {
      setProfileLockedMetricDisplay('profHeight', '', 'см');
      setProfileLockedMetricDisplay('profWeight', '', 'кг');
      document.getElementById('profNotes').value = '';
      syncProfileUsernameField();
    }

    function clearWorkoutAndAnalyticsUi() {
      state.workoutData = null;
      localStorage.removeItem(STORAGE_KEYS.nextWorkout);
      localStorage.removeItem(STORAGE_KEYS.draft);
      localStorage.removeItem(STORAGE_KEYS.analytics);
      renderExercises(null);
      renderAnalytics({ summary: { totalSessions: 0, totalEntries: 0, totalVolume: 0 }, exercises: [], byExercise: {} });
    }

    function updateAuthUi() {
      const headerBtn = document.getElementById('btnHeaderAuth');
      const headerUserEl = document.getElementById('headerUsernameBadge');
      if (isLoggedIn()) {
        headerBtn.textContent = 'Выйти';
        headerBtn.className = 'danger';
        if (headerUserEl) {
          headerUserEl.textContent = state.username;
          headerUserEl.classList.remove('hidden');
        }
      } else {
        headerBtn.textContent = 'Войти';
        headerBtn.className = 'primary';
        if (headerUserEl) {
          headerUserEl.textContent = '';
          headerUserEl.classList.add('hidden');
        }
      }
      syncProfileUsernameField();
    }

    function openAuthModal() {
      setAuthModalError('');
      document.getElementById('modalUsernameInput').value = state.username || '';
      document.getElementById('modalPasswordInput').value = '';
      openModal('authModal');
      setTimeout(() => document.getElementById('modalUsernameInput').focus(), 20);
    }

    function loadSession() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.session);
        if (raw) {
          const parsed = JSON.parse(raw);
          Object.assign(state, parsed);
          state.apiUrl = WEB_APP_URL;
        }
      } catch (e) {
        logMsg('Ошибка чтения локальной сессии: ' + e.message);
      }
      updateAuthUi();
    }

    function saveSession() {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({
        apiUrl: WEB_APP_URL,
        username: state.username,
        password: state.password,
        token: state.token,
        spreadsheetId: state.spreadsheetId,
        spreadsheetUrl: state.spreadsheetUrl
      }));
      updateAuthUi();
    }

        const API_MAX_CONCURRENCY = 2;
    const IDEMPOTENT_API_ACTIONS_ = new Set([
      'getDiet',
      'getRecipes',
      'getMeasurements',
      'getProfile',
      'analytics',
      'nextWorkout'
    ]);
    const apiQueue_ = [];
    let apiActiveSlots_ = 0;

    function runInApiQueue_(taskFn) {
      return new Promise((resolve, reject) => {
        apiQueue_.push({ taskFn, resolve, reject });
        drainApiQueue_();
      });
    }

    function drainApiQueue_() {
      while (apiActiveSlots_ < API_MAX_CONCURRENCY && apiQueue_.length > 0) {
        const item = apiQueue_.shift();
        apiActiveSlots_++;
        Promise.resolve()
          .then(item.taskFn)
          .then(
            (val) => {
              apiActiveSlots_--;
              drainApiQueue_();
              item.resolve(val);
            },
            (err) => {
              apiActiveSlots_--;
              drainApiQueue_();
              item.reject(err);
            }
          );
      }
    }

    function isRetryableApiError_(err) {
      if (!err) return false;
      const msg = String(err.message || err).toLowerCase();
      if (msg.includes('http 404')) return false;
      if (err.name === 'AbortError' || msg.includes('watchdog timeout')) return true;
      if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('cors')) return true;
      if (msg.includes('load failed') || msg.includes('unexpected token') || msg.includes('json')) return true;
      if (msg.includes('http 502') || msg.includes('http 503') || msg.includes('http 504') || msg.includes('http 429')) return true;
      return false;
    }

    function sleepApiRetry_(ms) {
      return new Promise((r) => setTimeout(r, ms));
    }

    async function callApi(action, payload = {}, explicitCredentials = null, fetchOptions = null) {
      const apiUrl = WEB_APP_URL;
      if (!apiUrl) {
        throw new Error('Не задан URL Web App');
      }

      const credUser = explicitCredentials && explicitCredentials.username !== undefined
        ? explicitCredentials.username
        : state.username;
      const credPass = explicitCredentials && explicitCredentials.password !== undefined
        ? explicitCredentials.password
        : state.password;
      const credToken = explicitCredentials && explicitCredentials.token !== undefined
        ? explicitCredentials.token
        : state.token;

      const body = Object.assign({
        action,
        username: credUser,
        password: credPass,
        token: credToken
      }, payload);

      const canRetry = IDEMPOTENT_API_ACTIONS_.has(action) && !(fetchOptions && fetchOptions.noRetry);
      const maxRetries = canRetry ? 2 : 0;
      const serializedBody = JSON.stringify(body);

      const callId = (callApi._callSeq = (callApi._callSeq || 0) + 1);
      const startedAt = Date.now();
      inflightSyncCalls_.set(callId, { action, startedAt });
      callApi._syncCount = (callApi._syncCount || 0) + 1;
      setActiveSyncAnimation(true);

      try {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const effectiveTimeoutMs = (action === 'analytics' || action === 'calculateDietKbju')
            ? Math.max(SYNC_WATCHDOG_MS, 45000)
            : SYNC_WATCHDOG_MS;
          const reqTimeout = setTimeout(() => {
            const ageSec = ((Date.now() - startedAt) / 1000).toFixed(1);
            console.warn(`[API HANG] #${callId} ${action} (попытка ${attempt + 1}/${maxRetries + 1}) выполняется уже ${ageSec}s`);
            if (abortCtrl) abortCtrl.abort(new Error(`Watchdog timeout (${ageSec}s)`));
          }, effectiveTimeoutMs);

          try {
            const data = await runInApiQueue_(async () => {
              const reqInit = {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: serializedBody,
                signal: (fetchOptions && fetchOptions.signal) ? fetchOptions.signal : (abortCtrl ? abortCtrl.signal : undefined)
              };
              const response = await fetch(apiUrl, reqInit);
              if (response && response.status >= 500) {
                throw new Error(`HTTP ${response.status}`);
              }
              const rawText = await response.text();
              const parsed = safeJsonParse_(rawText, null);
              if (!parsed || typeof parsed !== 'object') {
                const snippet = String(rawText || '').trim().slice(0, 120);
                throw new Error(`Некорректный ответ API (HTTP ${response ? response.status : '?'}): ${snippet || 'пустой ответ'}`);
              }
              if (!parsed.ok) {
                throw new Error(parsed.error || 'Ошибка API');
              }
              return parsed;
            });
            return data;
          } catch (err) {
            const retryable = attempt < maxRetries && isRetryableApiError_(err);
            if (!retryable) {
              throw err;
            }
            const delayMs = 900 * (attempt + 1);
            console.warn(`[API RETRY] #${callId} ${action} повтор через ${delayMs}ms из-за:`, err && err.message ? err.message : err);
            if (typeof logMsg === 'function') {
              logMsg(`Повтор запроса ${action} (попытка ${attempt + 2}/${maxRetries + 1})...`);
            }
            await sleepApiRetry_(delayMs);
          } finally {
            clearTimeout(reqTimeout);
          }
        }
      } finally {
        inflightSyncCalls_.delete(callId);
        callApi._syncCount = Math.max(0, (callApi._syncCount || 1) - 1);
        if (callApi._syncCount === 0) {
          activeSyncOpsCount = 0;
          window.activeSyncOpsCount = 0;
          if (syncWatchdogTimer_) {
            clearTimeout(syncWatchdogTimer_);
            syncWatchdogTimer_ = null;
          }
          const bar = document.getElementById('topStatusBar');
          if (bar) bar.classList.remove('is-loading');
          ['btnReloadWorkout', 'btnLoadAnalytics', 'btnReloadJournal', 'btnLoadProfile', 'btnReloadMeasurements', 'btnReloadDiet', 'btnSaveMeasurement'].forEach(id => {
            setRefreshButtonBusy(id, false);
          });
        } else {
          setActiveSyncAnimation(false);
        }
      }
    }

    function renderExercises(data) {
      const container = document.getElementById('exercisesContainer');
      const meta = document.getElementById('workoutMeta');
      container.innerHTML = '';

      if (!data || !Array.isArray(data.exercises) || data.exercises.length === 0) {
        meta.textContent = data && data.completedAll ? 'Все плановые тренировки выполнены' : 'Нет упражнений для отображения';
        container.innerHTML = '<div class="meta-line">Загрузите тренировку или проверьте лист «данные тренировок».</div>';
        return;
      }

      meta.textContent = `${data.workoutName || 'Тренировка'} • план: ${data.planDate || 'без даты'}`;

      let draft = {};
      try {
        const draftRaw = localStorage.getItem(STORAGE_KEYS.draft);
        draft = draftRaw ? JSON.parse(draftRaw) : {};
      } catch (_) {
        draft = {};
      }

      data.exercises.forEach((ex, idx) => {
        const exDraft = (draft.exercises && draft.exercises[ex.rowIndex]) ? draft.exercises[ex.rowIndex] : null;
        const planW = ex.correctedPlan && ex.correctedPlan.weight != null ? ex.correctedPlan.weight : (ex.plan ? ex.plan.weight : '');
        const planSets = ex.correctedPlan && ex.correctedPlan.sets ? ex.correctedPlan.sets : (ex.plan && ex.plan.sets ? ex.plan.sets : 3);
        const planReps = ex.correctedPlan && ex.correctedPlan.reps != null ? ex.correctedPlan.reps : (ex.plan ? ex.plan.reps : '');
        const planRir = ex.correctedPlan && ex.correctedPlan.rir != null ? ex.correctedPlan.rir : (ex.plan ? ex.plan.rir : 2);

        const setsCount = Math.max(Number(planSets) || 3, (ex.factSets || []).length);
        let setInputsHtml = '';

        for (let s = 1; s <= setsCount; s++) {
          const fromFact = (ex.factSets || []).find(f => Number(f.setNumber) === s);
          const draftVal = exDraft && exDraft.sets && exDraft.sets[s] !== undefined ? exDraft.sets[s] : '';
          const val = draftVal !== '' ? draftVal : (fromFact ? fromFact.value : '');
          setInputsHtml += `
            <label class="set-field-label">
              <span>Подход ${s}</span>
              <div class="input-with-suffix">
                <input type="number" step="1" min="0" data-row="${ex.rowIndex}" data-set="${s}" class="set-input" value="${escapeHtml(val)}" placeholder="${escapeHtml(planReps ?? '')}" />
                <span class="input-unit-suffix">повт.</span>
              </div>
            </label>
          `;
        }

        const weightVal = exDraft && exDraft.factWeight !== undefined && exDraft.factWeight !== ''
          ? exDraft.factWeight
          : (ex.factWeight !== '' && ex.factWeight != null ? ex.factWeight : (planW ?? ''));
        const rirVal = exDraft && exDraft.factRir !== undefined && exDraft.factRir !== '' ? exDraft.factRir : (ex.factRir !== '' && ex.factRir != null ? ex.factRir : (planRir ?? 2));
        const lastDoneWeightPart = (ex.lastDone && ex.lastDone.factWeight !== undefined && ex.lastDone.factWeight !== null && ex.lastDone.factWeight !== '')
          ? `${ex.lastDone.factWeight} кг • `
          : '';
        const lastDoneText = ex.lastDone
          ? `Прошлый факт (${ex.lastDone.factDate || '—'}): ${lastDoneWeightPart}[${(ex.lastDone.sets || []).join(', ')}], RIR ${ex.lastDone.factRir || '—'}`
          : 'Прошлый факт: нет данных';

        const card = document.createElement('div');
        card.className = 'exercise-item';
        card.setAttribute('data-row-index', String(ex.rowIndex ?? idx));
        card.setAttribute('data-ex-idx', String(idx));
        const initialPlanText = `План: ${(ex.plan && ex.plan.weight != null && ex.plan.weight !== '') ? ex.plan.weight : '—'} кг • ${(ex.plan && ex.plan.sets != null && ex.plan.sets !== '') ? ex.plan.sets : '—'}×${(ex.plan && ex.plan.reps != null && ex.plan.reps !== '') ? ex.plan.reps : '—'} RIR ${(ex.plan && ex.plan.rir != null && ex.plan.rir !== '') ? ex.plan.rir : '—'}`;
        card.innerHTML = `
          <div class="exercise-header">
            <span class="exercise-title">${idx + 1}. ${escapeHtml(ex.exercise)}</span>
            <span class="badge">Задача: ${escapeHtml(planW ?? '—')} кг • ${escapeHtml(planSets)}×${escapeHtml(planReps ?? '—')} RIR ${escapeHtml(planRir)}</span>
          </div>
          <div class="ex-info-marquee" aria-label="${escapeHtml(initialPlanText)} • ${escapeHtml(lastDoneText)}">
            <div class="ex-info-track">
              <div class="ex-info-segment">
                <span class="ex-initial-plan-line">${escapeHtml(initialPlanText)}</span>
                <span class="ex-last-done-right">${escapeHtml(lastDoneText)}</span>
              </div>
              <div class="ex-info-segment ex-info-clone" aria-hidden="true">
                <span class="ex-initial-plan-line">${escapeHtml(initialPlanText)}</span>
                <span class="ex-last-done-right">${escapeHtml(lastDoneText)}</span>
              </div>
            </div>
          </div>
          <div class="sets-grid">${setInputsHtml}</div>
          <div class="ex-bottom-controls">
            <label class="fact-weight-label">
              <span>Факт вес</span>
              <div class="input-with-suffix suffix-kg">
                <input type="number" step="0.5" min="0" data-row="${ex.rowIndex}" class="weight-input" value="${escapeHtml(weightVal)}" placeholder="${escapeHtml(planW ?? '')}" />
                <span class="input-unit-suffix">кг</span>
              </div>
            </label>
            <label class="fact-rir-label">
              <span>Факт RIR</span>
              <input type="number" step="0.5" min="0" max="10" data-row="${ex.rowIndex}" class="rir-input" value="${escapeHtml(rirVal)}" />
            </label>
            <button
              type="button"
              class="small fill-plan-btn"
              data-row="${ex.rowIndex}"
              data-target-weight="${escapeHtml(planW ?? '')}"
              data-target-reps="${escapeHtml(planReps ?? '')}"
              data-target-rir="${escapeHtml(planRir ?? 2)}"
            >Подставить задачу${planReps !== '' && planReps !== null && planReps !== undefined ? ` (${escapeHtml(planReps)})` : ''}</button>
          </div>
        `;
        container.appendChild(card);
      });

      container.querySelectorAll('.fill-plan-btn').forEach(btn => {
        bindPressFeedback(btn);
        btn.addEventListener('click', () => {
          const rowIdx = btn.getAttribute('data-row');
          const weightTargetVal = btn.getAttribute('data-target-weight');
          const repsVal = btn.getAttribute('data-target-reps');
          const rirTargetVal = btn.getAttribute('data-target-rir');
          const cardEl = btn.closest('.exercise-item');
          if (!cardEl) return;

          const weightInp = cardEl.querySelector('.weight-input');
          if (weightInp && weightTargetVal !== '' && weightTargetVal !== null && weightTargetVal !== undefined) {
            weightInp.value = weightTargetVal;
          }
          if (repsVal !== '' && repsVal !== null && repsVal !== undefined) {
            cardEl.querySelectorAll('.set-input').forEach(inp => {
              inp.value = repsVal;
            });
          }
          const rirInp = cardEl.querySelector('.rir-input');
          if (rirInp && rirTargetVal !== '' && rirTargetVal !== null && rirTargetVal !== undefined) {
            rirInp.value = rirTargetVal;
          }
          saveWorkoutDraftToStorage(data);

          const exObj = (data && Array.isArray(data.exercises))
            ? data.exercises.find(item => String(item.rowIndex) === String(rowIdx))
            : null;
          const exName = exObj && exObj.exercise ? exObj.exercise : `строка ${rowIdx}`;
          logMsg(`Подставлен план в «${exName}»: повторения = ${repsVal || '—'}, RIR = ${rirTargetVal || 2}.`);
        });
      });

      applyCompletedDateLockState();
      scheduleExerciseInfoMarquees();
    }

    let exMarqueeResizeObserver = null;

    function updateExerciseInfoMarquees() {
      document.querySelectorAll('.ex-info-marquee').forEach(box => {
        box.classList.remove('is-overflowing');
        box.style.removeProperty('--marquee-shift');
        box.style.removeProperty('--marquee-duration');

        const track = box.querySelector('.ex-info-track');
        const primary = box.querySelector('.ex-info-segment:not(.ex-info-clone)');
        if (!primary || !track) return;

        track.style.animation = 'none';
        track.style.transform = 'translateX(0px)';

        const styles = getComputedStyle(box);
        const padL = parseFloat(styles.paddingLeft) || 0;
        const padR = parseFloat(styles.paddingRight) || 0;
        const innerW = Math.max(0, box.clientWidth - padL - padR);
        const primaryW = Math.ceil(primary.getBoundingClientRect().width);

        if (innerW > 0 && primaryW > innerW + 1) {
          const durationSec = Math.max(7, Number((primaryW / 38).toFixed(2)));
          box.style.setProperty('--marquee-shift', `${primaryW}px`);
          box.style.setProperty('--marquee-duration', `${durationSec}s`);
          box.classList.add('is-overflowing');
          track.style.transform = '';
          track.style.animation = '';
          void track.offsetWidth;
        } else {
          track.style.transform = '';
          track.style.animation = '';
        }
      });
    }

    function scheduleExerciseInfoMarquees() {
      requestAnimationFrame(() => {
        updateExerciseInfoMarquees();
        setTimeout(updateExerciseInfoMarquees, 120);
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      exMarqueeResizeObserver = new ResizeObserver(() => {
        scheduleExerciseInfoMarquees();
      });
      document.addEventListener('DOMContentLoaded', () => {
        const container = document.getElementById('exercisesContainer');
        if (container) exMarqueeResizeObserver.observe(container);
      });
    }

    window.addEventListener('resize', scheduleExerciseInfoMarquees);
    window.addEventListener('orientationchange', scheduleExerciseInfoMarquees);

    let workoutEditUnlockedDateKey = '';
      window.__unlockWorkoutEditForDate_ = function(dateIso) {
        const clean = (typeof normalizeDateKey === 'function') ? normalizeDateKey(dateIso) : String(dateIso || '').trim();
        if (clean) workoutEditUnlockedDateKey = clean;
      };

    function normalizeDateKey(rawVal) {
      const s = String(rawVal || '').trim();
      if (!s) return '';
      const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (isoMatch) {
        return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
      }
      const dt = parseDdMmYyyyToDate(s);
      if (dt) return formatDateIsoLocal(dt);
      return '';
    }

    function getFactDateInputIso() {
      const el = document.getElementById('factDateInput');
      if (!el) return '';
      return normalizeDateKey(el.value);
    }

    function setFactDateInputFromIso(isoStr) {
      const textEl = document.getElementById('factDateInput');
      const pickerEl = document.getElementById('factDatePicker');
      if (!isoStr) {
        if (textEl) textEl.value = '';
        if (pickerEl) pickerEl.value = '';
        return;
      }
      const cleanIso = normalizeDateKey(isoStr) || isoStr;
      if (textEl) textEl.value = isoToDdMmYyyy(cleanIso);
      if (pickerEl) pickerEl.value = cleanIso;
    }

    function extractFactFromCandidate(cand, fallbackDate) {
      if (!cand || typeof cand !== 'object') return null;
      const setsMap = {};
      if (Array.isArray(cand.factSets)) {
        cand.factSets.forEach((sItem, idx) => {
          if (sItem && typeof sItem === 'object') {
            const setN = Number(sItem.setNumber) || (idx + 1);
            if (sItem.reps !== undefined && sItem.reps !== null && sItem.reps !== '') {
              setsMap[setN] = String(sItem.reps);
            } else if (sItem.value !== undefined && sItem.value !== null && sItem.value !== '') {
              setsMap[setN] = String(sItem.value);
            }
          } else if (sItem !== undefined && sItem !== null && sItem !== '') {
            setsMap[idx + 1] = String(sItem);
          }
        });
      }
      if (Array.isArray(cand.sets)) {
        cand.sets.forEach((sItem, idx) => {
          if (sItem && typeof sItem === 'object') {
            const setN = Number(sItem.setNumber) || (idx + 1);
            if (sItem.reps !== undefined && sItem.reps !== null && sItem.reps !== '') {
              setsMap[setN] = String(sItem.reps);
            }
          } else if (sItem !== undefined && sItem !== null && sItem !== '') {
            setsMap[idx + 1] = String(sItem);
          }
        });
      }
      if (cand.factSet1 !== undefined && cand.factSet1 !== null && cand.factSet1 !== '') setsMap[1] = String(cand.factSet1);
      if (cand.factSet2 !== undefined && cand.factSet2 !== null && cand.factSet2 !== '') setsMap[2] = String(cand.factSet2);
      if (cand.factSet3 !== undefined && cand.factSet3 !== null && cand.factSet3 !== '') setsMap[3] = String(cand.factSet3);

      const weightVal = (cand.factWeight !== undefined && cand.factWeight !== null && cand.factWeight !== '')
        ? String(cand.factWeight)
        : ((cand.weight !== undefined && cand.weight !== null && cand.weight !== '') ? String(cand.weight) : '');

      const rirVal = (cand.factRir !== undefined && cand.factRir !== null && cand.factRir !== '')
        ? String(cand.factRir)
        : ((cand.rir !== undefined && cand.rir !== null && cand.rir !== '') ? String(cand.rir) : '');

      if (Object.keys(setsMap).length > 0 || rirVal !== '' || weightVal !== '') {
        return {
          sets: setsMap,
          factWeight: weightVal,
          factRir: rirVal,
          factDate: cand.factDate || fallbackDate || ''
        };
      }
      return null;
    }

    function findSavedFactForExerciseOnDate(ex, dateIso, analyticsData, exIndex = 0) {
      if (!dateIso || !ex) return null;
      const exNameNorm = String(ex.exercise || '').trim().toLowerCase();
      const workoutNameNorm = String((state.workoutData && state.workoutData.workoutName) || '').trim().toLowerCase();

      if (ex.factDate && normalizeDateKey(ex.factDate) === dateIso) {
        const directFact = extractFactFromCandidate(ex, ex.factDate);
        if (directFact) return directFact;
      }

      if (ex.lastDone && typeof ex.lastDone === 'object') {
        const ldKey = normalizeDateKey(ex.lastDone.factDate || ex.lastDone.date || ex.lastDone.planDate || '');
        if (ldKey === dateIso) {
          const ldFact = extractFactFromCandidate(ex.lastDone, ex.lastDone.factDate || isoToDdMmYyyy(dateIso));
          if (ldFact) return ldFact;
        }
      }

      const candidates = [];
      if (Array.isArray(ex.history)) {
        ex.history.forEach(h => candidates.push({ ...h, __priority: 3 }));
      }
      if (Array.isArray(ex.points)) {
        ex.points.forEach(pt => {
          if (ptHasFact(pt)) candidates.push({ ...pt, __priority: 3 });
        });
      }
      if (analyticsData && Array.isArray(analyticsData.exercises)) {
        analyticsData.exercises.forEach(aEx => {
          const sameName = String(aEx.exercise || '').trim().toLowerCase() === exNameNorm;
          if (sameName && Array.isArray(aEx.points)) {
            aEx.points.forEach(pt => {
              if (ptHasFact(pt)) {
                const sameSplit = !workoutNameNorm || !aEx.split || String(aEx.split || '').trim().toLowerCase() === workoutNameNorm;
                candidates.push({ ...pt, __priority: sameSplit ? 4 : 2 });
              }
            });
          }
        });
      }

      candidates.sort((a, b) => (a.__priority || 1) - (b.__priority || 1));

      for (let i = candidates.length - 1; i >= 0; i--) {
        const cand = candidates[i];
        const candDateKey = normalizeDateKey(cand.factDate || cand.date || cand.planDate || '');
        if (candDateKey && candDateKey === dateIso) {
          const extracted = extractFactFromCandidate(cand, cand.factDate || isoToDdMmYyyy(dateIso));
          if (extracted) return extracted;
        }
      }

      // Если по точному названию упражнения за эту дату факта нет, но в аналитике за эту дату
      // есть выполненные записи (например, другая тренировка в тот же день), берём запись по индексу упражнения
      if (analyticsData && Array.isArray(analyticsData.exercises)) {
        const dateFacts = [];
        analyticsData.exercises.forEach((aEx, aIdx) => {
          if (Array.isArray(aEx.points)) {
            aEx.points.forEach(pt => {
              if (!ptHasFact(pt)) return;
              const k = normalizeDateKey(pt.factDate || pt.date || pt.planDate || '');
              if (k === dateIso) {
                const extracted = extractFactFromCandidate(pt, pt.factDate || isoToDdMmYyyy(dateIso));
                if (extracted) {
                  dateFacts.push({ ...extracted, __aIdx: aIdx });
                }
              }
            });
          }
        });
        if (dateFacts.length > 0) {
          const picked = dateFacts[exIndex] || dateFacts[dateFacts.length - 1];
          return {
            sets: picked.sets,
            factRir: picked.factRir,
            factDate: picked.factDate || isoToDdMmYyyy(dateIso),
            fromOtherWorkout: true
          };
        }
      }

      return null;
    }

    function countAnyFactsOnDate(dateIso, data, analyticsData) {
      if (!dateIso) return 0;
      let count = 0;
      const exercises = (data && Array.isArray(data.exercises)) ? data.exercises : [];
      exercises.forEach(ex => {
        if (findSavedFactForExerciseOnDate(ex, dateIso, null)) count++;
      });
      if (count > 0) return count;

      if (analyticsData && Array.isArray(analyticsData.exercises)) {
        analyticsData.exercises.forEach(aEx => {
          if (Array.isArray(aEx.points)) {
            aEx.points.forEach(pt => {
              if (!ptHasFact(pt)) return;
              const k = normalizeDateKey(pt.factDate || pt.date || pt.planDate || '');
              if (k === dateIso) count++;
            });
          }
        });
      }
      return count;
    }

    
    let workoutOriginalBeforeDateSwitch = null;
    let workoutSwitchedDateKey = '';

    function findWorkoutSessionByDate(dateIso, analyticsData) {
      if (!dateIso || !analyticsData || !Array.isArray(analyticsData.exercises)) return null;
      const items = [];
      let splitName = '';
      let planDate = '';
      analyticsData.exercises.forEach((aEx, exIdx) => {
        const pts = (typeof buildTrajectoryPoints === 'function') ? buildTrajectoryPoints(aEx.points) : [];
        pts.forEach(pt => {
          if (!pt || !pt.hasFact) return;
          const k = normalizeDateKey(pt.factDate || pt.date || pt.planDate || '');
          if (k !== dateIso) return;
          if (!splitName && aEx.split) splitName = String(aEx.split || '').trim();
          if (!planDate && (pt.planDate || pt.date)) planDate = String(pt.planDate || pt.date || '').trim();
          const setsArr = Array.isArray(pt.factSets) ? pt.factSets : [pt.factSet1, pt.factSet2, pt.factSet3];
          const resolvedRowIndex = pt.rowIndex || aEx.rowIndex || '';
          items.push({
            rowIndex: resolvedRowIndex,
            exerciseName: aEx.exercise || `Упражнение ${exIdx + 1}`,
            exercise: aEx.exercise || `Упражнение ${exIdx + 1}`,
            split: aEx.split || splitName || 'Тренировка',
            planDate: pt.planDate || pt.date || '',
            originalPlanDate: pt.planDate || pt.date || '',
            factDate: pt.factDate || isoToDdMmYyyy(dateIso),
            originalFactDate: pt.factDate || isoToDdMmYyyy(dateIso),
            planWeight: pt.planWeight ?? '',
            planSets: pt.planSets ?? 3,
            planReps: pt.planReps ?? '',
            targetRir: pt.targetRir ?? 2,
            corrWeight: pt.corrWeight ?? '',
            factWeight: pt.factWeight ?? '',
            factSets: setsArr,
            factRir: pt.factRir ?? 2,
            lastDone: {
              factDate: pt.factDate || isoToDdMmYyyy(dateIso),
              factWeight: pt.factWeight ?? '',
              sets: setsArr,
              factRir: pt.factRir ?? 2
            }
          });
        });
      });
      if (!items.length) return null;
      return {
        workoutName: splitName || 'Тренировка',
        planDate: planDate || isoToDdMmYyyy(dateIso),
        exercises: items
      };
    }

    function syncWorkoutViewForSelectedDate() {
      const dateIso = getFactDateInputIso();
      let analyticsData = currentAnalyticsPayload;
      if (!analyticsData) {
        try {
          const cachedA = localStorage.getItem(STORAGE_KEYS.analytics);
          if (cachedA) analyticsData = JSON.parse(cachedA);
        } catch (_) {}
      }
      const matchedSession = findWorkoutSessionByDate(dateIso, analyticsData);
      if (matchedSession) {
        if (!workoutOriginalBeforeDateSwitch && state.workoutData) {
          workoutOriginalBeforeDateSwitch = safeClone_(state.workoutData, state.workoutData);
        }
        if (workoutSwitchedDateKey !== dateIso) {
          workoutSwitchedDateKey = dateIso;
          state.workoutData = matchedSession;
          if (typeof renderExercises === 'function') {
            renderExercises(matchedSession);
          }
          // Pre-populate inputs for the matched session exercises
          matchedSession.exercises.forEach((ex, idx) => {
            const rowKey = String(ex.rowIndex ?? idx);
            const wInp = document.querySelector(`.weight-input[data-row="${rowKey}"]`);
            const rInp = document.querySelector(`.rir-input[data-row="${rowKey}"]`);
            if (wInp && ex.factWeight !== '' && ex.factWeight !== null && ex.factWeight !== undefined) {
              wInp.value = String(ex.factWeight);
            }
            if (rInp && ex.factRir !== '' && ex.factRir !== null && ex.factRir !== undefined) {
              rInp.value = String(ex.factRir);
            }
            const sets = Array.isArray(ex.factSets) ? ex.factSets : [];
            sets.forEach((val, sIdx) => {
              if (val === null || val === undefined || val === '') return;
              const sInp = document.querySelector(`.set-input[data-row="${rowKey}"][data-set="${sIdx + 1}"]`);
              if (sInp) sInp.value = String(val);
            });
          });
        }
      } else if (workoutOriginalBeforeDateSwitch && workoutSwitchedDateKey) {
        state.workoutData = workoutOriginalBeforeDateSwitch;
        workoutOriginalBeforeDateSwitch = null;
        workoutSwitchedDateKey = '';
        if (typeof renderExercises === 'function') {
          renderExercises(state.workoutData);
        }
        if (typeof applyDraftToWorkoutInputs === 'function') {
          applyDraftToWorkoutInputs(state.workoutData);
        }
      }
    }

    function applyCompletedDateLockState() {
      syncWorkoutViewForSelectedDate();
      const data = state.workoutData;
      const container = document.getElementById('exercisesContainer');
      const banner = document.getElementById('factDateStatusBanner');
      const bannerText = document.getElementById('factDateStatusText');
      const btnEdit = document.getElementById('btnEditCompletedWorkout');
      const btnCancelEdit = document.getElementById('btnCancelEditCompletedWorkout');
      const btnSubmit = document.getElementById('btnSubmitWorkout');
      if (!container) return;

      const dateIso = getFactDateInputIso();
      let analyticsData = currentAnalyticsPayload;
      if (!analyticsData) {
        try {
          const cachedA = localStorage.getItem(STORAGE_KEYS.analytics);
          if (cachedA) analyticsData = JSON.parse(cachedA);
        } catch (_) {}
      }

      const exercises = (data && Array.isArray(data.exercises)) ? data.exercises : [];
      const matchedByRow = {};
      const matchedByIdx = {};
      let matchedCount = 0;

      exercises.forEach((ex, idx) => {
        const found = findSavedFactForExerciseOnDate(ex, dateIso, analyticsData, idx);
        if (found) {
          matchedByRow[String(ex.rowIndex ?? idx)] = found;
          matchedByIdx[String(idx)] = found;
          matchedCount++;
        }
      });

      const hasSavedOnDate = matchedCount > 0;
      const totalFactsAnyWorkoutOnDate = hasSavedOnDate ? matchedCount : countAnyFactsOnDate(dateIso, data, analyticsData);
      const isUnlockedForEdit = hasSavedOnDate && workoutEditUnlockedDateKey === dateIso;
      const shouldLock = hasSavedOnDate && !isUnlockedForEdit;

      container.querySelectorAll('.exercise-item').forEach((card, idx) => {
        const rowAttr = card.getAttribute('data-row-index');
        const idxAttr = card.getAttribute('data-ex-idx') || String(idx);
        const savedFact = (rowAttr && matchedByRow[rowAttr]) || matchedByIdx[idxAttr] || null;

        if (savedFact) {
          card.querySelectorAll('.set-input').forEach(inp => {
            const sNum = inp.getAttribute('data-set');
            if (savedFact.sets && savedFact.sets[sNum] !== undefined) {
              inp.value = savedFact.sets[sNum];
            }
            inp.disabled = shouldLock;
          });
          const weightInp = card.querySelector('.weight-input');
          if (weightInp) {
            if (savedFact.factWeight !== undefined && savedFact.factWeight !== '') {
              weightInp.value = savedFact.factWeight;
            }
            weightInp.disabled = shouldLock;
          }
          const rirInp = card.querySelector('.rir-input');
          if (rirInp) {
            if (savedFact.factRir !== '') {
              rirInp.value = savedFact.factRir;
            }
            rirInp.disabled = shouldLock;
          }
          card.querySelectorAll('.fill-plan-btn').forEach(btn => {
            btn.disabled = shouldLock;
          });
          card.classList.toggle('fact-locked', shouldLock);
        } else {
          card.querySelectorAll('.set-input').forEach(inp => {
            inp.disabled = false;
          });
          const weightInp = card.querySelector('.weight-input');
          if (weightInp) weightInp.disabled = false;
          const rirInp = card.querySelector('.rir-input');
          if (rirInp) rirInp.disabled = false;
          card.querySelectorAll('.fill-plan-btn').forEach(btn => {
            btn.disabled = false;
          });
          card.classList.remove('fact-locked');
        }
      });

      if (banner && bannerText && btnEdit) {
        const dispDate = dateIso ? isoToDdMmYyyy(dateIso) : (document.getElementById('factDateInput').value || '');
        if (hasSavedOnDate) {
          banner.classList.remove('hidden');
          if (isUnlockedForEdit) {
            banner.classList.add('editing-mode');
            bannerText.textContent = `Режим исправления: данные за ${dispDate} разблокированы. Внесите правки и нажмите «Сохранить тренировку и пересчитать план».`;
            btnEdit.classList.add('hidden');
            if (btnCancelEdit) btnCancelEdit.classList.remove('hidden');
          } else {
            banner.classList.remove('editing-mode');
            bannerText.textContent = `За ${dispDate} уже есть сохранённый факт (${matchedCount} упр.). Поля заблокированы для защиты от случайного перезаписывания.`;
            btnEdit.classList.remove('hidden');
            if (btnCancelEdit) btnCancelEdit.classList.add('hidden');
          }
        } else if (totalFactsAnyWorkoutOnDate > 0) {
          banner.classList.remove('hidden');
          banner.classList.add('editing-mode');
          bannerText.textContent = `В таблице за ${dispDate} уже записан факт по другой тренировке (${totalFactsAnyWorkoutOnDate} упр.). По текущей тренировке записей за эту дату нет.`;
          btnEdit.classList.add('hidden');
          if (btnCancelEdit) btnCancelEdit.classList.add('hidden');
        } else {
          banner.classList.add('hidden');
          banner.classList.remove('editing-mode');
          bannerText.textContent = '';
          btnEdit.classList.add('hidden');
          if (btnCancelEdit) btnCancelEdit.classList.add('hidden');
        }
      }

      if (btnSubmit) {
        btnSubmit.disabled = shouldLock;
      }
      applyDraftToWorkoutInputs(data);
    }


    function getWorkoutDraftScopedKey(workoutData) {
      const activeWorkout = workoutData || (typeof state !== 'undefined' ? state.workoutData : null);
      const userKey = (typeof state !== 'undefined' && state && state.username) ? String(state.username).trim() : 'guest';
      const wName = (activeWorkout && activeWorkout.workoutName) ? String(activeWorkout.workoutName).trim() : 'default';
      const pDate = (activeWorkout && activeWorkout.planDate) ? String(activeWorkout.planDate).trim() : '';
      return `${STORAGE_KEYS.draft}::${userKey}::${wName}::${pDate}`;
    }

    function buildCurrentWorkoutDraftObject() {
      const payload = typeof collectWorkoutPayload === 'function'
        ? collectWorkoutPayload()
        : { factDate: '', exercises: [] };
      const mapByRow = {};
      (payload.exercises || []).forEach(item => {
        if (item && item.rowIndex !== undefined && item.rowIndex !== null) {
          mapByRow[String(item.rowIndex)] = item;
        }
      });
      return {
        factDate: payload.factDate || '',
        exercises: mapByRow
      };
    }

    function saveWorkoutDraftToStorage(workoutData) {
      try {
        const draftObj = buildCurrentWorkoutDraftObject();
        const serialized = JSON.stringify(draftObj);
        localStorage.setItem(STORAGE_KEYS.draft, serialized);
        localStorage.setItem(getWorkoutDraftScopedKey(workoutData), serialized);
      } catch (_) {}
    }

    function loadWorkoutDraftFromStorage(workoutData) {
      try {
        const rawMain = localStorage.getItem(STORAGE_KEYS.draft);
        if (rawMain) {
          const parsed = JSON.parse(rawMain);
          if (parsed && typeof parsed === 'object') {
            if (!parsed.exercises && Array.isArray(parsed.items)) {
              const converted = {};
              parsed.items.forEach(it => {
                if (it && it.rowIndex !== undefined && it.rowIndex !== null) {
                  converted[String(it.rowIndex)] = it;
                }
              });
              return { factDate: parsed.factDate || '', exercises: converted };
            }
            return parsed;
          }
        }
        const scopedRaw = localStorage.getItem(getWorkoutDraftScopedKey(workoutData));
        if (scopedRaw) {
          return JSON.parse(scopedRaw);
        }
        return null;
      } catch (_) {
        return null;
      }
    }

    function clearWorkoutDraftFromStorage(workoutData) {
      try {
        localStorage.removeItem(STORAGE_KEYS.draft);
        localStorage.removeItem(getWorkoutDraftScopedKey(workoutData));
      } catch (_) {}
    }

    function applyDraftToWorkoutInputs(workoutData) {
      const draft = loadWorkoutDraftFromStorage(workoutData);
      if (!draft || !draft.exercises || typeof draft.exercises !== 'object') return;

      if (draft.factDate) {
        const dateInput = document.getElementById('factDateInput');
        const pickerEl = document.getElementById('factDatePicker');
        const ruDate = typeof isoToDdMmYyyy === 'function' ? isoToDdMmYyyy(draft.factDate) : draft.factDate;
        if (dateInput && ruDate) {
          dateInput.value = ruDate;
        }
        if (pickerEl && typeof normalizeDateKey === 'function') {
          const iso = normalizeDateKey(draft.factDate);
          if (iso) pickerEl.value = iso;
        }
      }

      document.querySelectorAll('.exercise-item').forEach(card => {
        if (card.classList.contains('fact-locked')) return;
        const rowKey = card.getAttribute('data-row-index');
        const saved = rowKey ? draft.exercises[rowKey] : null;
        if (!saved) return;

        if (saved.sets && typeof saved.sets === 'object') {
          card.querySelectorAll('.set-input').forEach(inp => {
            const sNum = inp.getAttribute('data-set');
            if (sNum && saved.sets[sNum] !== undefined && saved.sets[sNum] !== '') {
              inp.value = saved.sets[sNum];
            }
          });
        }

        const weightInp = card.querySelector('.weight-input');
        if (weightInp && saved.factWeight !== undefined && saved.factWeight !== '') {
          weightInp.value = saved.factWeight;
        }

        const rirInp = card.querySelector('.rir-input');
        if (rirInp && saved.factRir !== undefined && saved.factRir !== '') {
          rirInp.value = saved.factRir;
        }
      });
    }

    function bindWorkoutDraftAutosave() {
      if (window.__workoutDraftAutosaveBound) return;
      window.__workoutDraftAutosaveBound = true;
      const container = document.getElementById('exercisesContainer') || document.body;
      const handler = () => saveWorkoutDraftToStorage(typeof state !== 'undefined' ? state.workoutData : null);
      container.addEventListener('input', handler);
      container.addEventListener('change', handler);
      container.addEventListener('blur', handler, true);
      const dateInput = document.getElementById('factDateInput');
      if (dateInput) {
        dateInput.addEventListener('input', handler);
        dateInput.addEventListener('change', handler);
      }
      const datePicker = document.getElementById('factDatePicker');
      if (datePicker) {
        datePicker.addEventListener('change', handler);
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) handler();
      });
      window.addEventListener('pagehide', handler);
      window.addEventListener('beforeunload', handler);
    }
    function collectWorkoutPayload() {
      const factDate = getFactDateInputIso() || document.getElementById('factDateInput').value.trim();
      const workoutMeta = state.workoutData || {};
      const splitName = String(workoutMeta.workoutName || '').trim();
      const exList = Array.isArray(workoutMeta.exercises) ? workoutMeta.exercises : [];
      const cards = Array.from(document.querySelectorAll('.exercise-item'));

      if (cards.length > 0) {
        const enriched = cards.map((card, idx) => {
          const metaEx = exList[idx] || {};
          const attrRow = card.getAttribute('data-row-index');
          const rowNum = Number(metaEx.rowIndex || attrRow || 0) || '';
          const sets = {};
          card.querySelectorAll('.set-input').forEach(inp => {
            const setNum = inp.getAttribute('data-set');
            if (setNum) sets[setNum] = inp.value;
          });
          const wInp = card.querySelector('.weight-input');
          let factWeight = '';
          if (wInp) {
            const rawW = String(wInp.value ?? '').trim();
            factWeight = rawW !== '' ? rawW : String(wInp.getAttribute('placeholder') ?? '').trim();
          }
          const rInp = card.querySelector('.rir-input');
          const factRir = rInp ? String(rInp.value ?? '').trim() : '';

          return {
            rowIndex: rowNum,
            exercise: metaEx.exercise || metaEx.exerciseName || '',
            split: metaEx.split || splitName || '',
            planDate: metaEx.planDate || workoutMeta.planDate || '',
            originalPlanDate: metaEx.originalPlanDate || metaEx.planDate || workoutMeta.planDate || '',
            originalFactDate: metaEx.originalFactDate || metaEx.factDate || '',
            factDate: factDate,
            sets: sets,
            factWeight: factWeight,
            factRir: factRir
          };
        });
        return {
          factDate,
          exercises: enriched
        };
      }

      const byRow = {};
      document.querySelectorAll('.set-input').forEach(inp => {
        const rowIndex = inp.getAttribute('data-row');
        const setNum = inp.getAttribute('data-set');
        if (!byRow[rowIndex]) {
          byRow[rowIndex] = { rowIndex: Number(rowIndex), sets: {}, factWeight: '', factRir: '' };
        }
        byRow[rowIndex].sets[setNum] = inp.value;
      });
      document.querySelectorAll('.weight-input').forEach(inp => {
        const rowIndex = inp.getAttribute('data-row');
        if (!byRow[rowIndex]) {
          byRow[rowIndex] = { rowIndex: Number(rowIndex), sets: {}, factWeight: '', factRir: '' };
        }
        const rawW = String(inp.value ?? '').trim();
        byRow[rowIndex].factWeight = rawW !== '' ? rawW : String(inp.getAttribute('placeholder') ?? '').trim();
      });
      document.querySelectorAll('.rir-input').forEach(inp => {
        const rowIndex = inp.getAttribute('data-row');
        if (!byRow[rowIndex]) {
          byRow[rowIndex] = { rowIndex: Number(rowIndex), sets: {}, factWeight: '', factRir: '' };
        }
        byRow[rowIndex].factRir = inp.value;
      });
      return {
        factDate,
        exercises: Object.values(byRow)
      };
    }

    function saveDraftLocal() {
      const payload = collectWorkoutPayload();
      const mapByRow = {};
      payload.exercises.forEach(item => {
        mapByRow[item.rowIndex] = item;
      });
      localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify({
        factDate: payload.factDate,
        exercises: mapByRow
      }));
      setSyncStatus('Черновик сохранён локально', 'warn');
      logMsg('Черновик тренировки сохранён в localStorage.');
    }

    async function loadNextWorkout() {
      if (!isLoggedIn()) {
        logMsg('Вход не выполнен — загрузка тренировки пропущена.');
        return;
      }
      const reqGen = state.authGeneration;
      setRefreshButtonBusy('btnReloadWorkout', true);
      try {
        const res = await callApi('nextWorkout');
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        workoutOriginalBeforeDateSwitch = null;
        workoutSwitchedDateKey = '';
        state.workoutData = res;
        localStorage.setItem(STORAGE_KEYS.nextWorkout, JSON.stringify(res));
        renderExercises(res);
        applyDraftToWorkoutInputs(res);
        setSyncStatus('Синхронизировано с Google Таблицей', 'ok');
        logMsg(`Загружена тренировка: ${res.workoutName || 'нет активных'} (упражнений: ${(res.exercises || []).length}).`);
      } catch (err) {
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        const cached = localStorage.getItem(STORAGE_KEYS.nextWorkout);
        if (cached) {
          const parsed = safeJsonParse_(cached, null);
        if (!parsed) { setSyncStatus('Оффлайн-кэш повреждён', 'warn'); return; }
          state.workoutData = parsed;
          renderExercises(parsed);
          applyDraftToWorkoutInputs(parsed);
          setSyncStatus('Оффлайн-кэш', 'warn');
        }
        logMsg('Ошибка загрузки тренировки: ' + err.message);
      } finally {
        setRefreshButtonBusy('btnReloadWorkout', false);
      }
    }

    async function submitWorkout() {
      const payload = collectWorkoutPayload();
      saveDraftLocal();
      const reqGen = state.authGeneration;
      try {
        setSyncStatus('Отправка в таблицу...', 'warn');
        const res = await callApi('saveWorkout', payload);
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        const savedDateIso = getFactDateInputIso();
        const wasSwitchedDate = Boolean(workoutSwitchedDateKey);
        workoutEditUnlockedDateKey = '';
        workoutSwitchedDateKey = '';
        workoutOriginalBeforeDateSwitch = null;
        try {
          localStorage.removeItem(STORAGE_KEYS.draft);
          Object.keys(localStorage).forEach(k => {
            if (k && k.indexOf('workout_pwa_draft_') === 0) {
              localStorage.removeItem(k);
            }
          });
        } catch (_) {}
        setSyncStatus('Сохранено и пересчитано', 'ok');
        logMsg(`Тренировка сохранена. Обновлено строк: ${res.updatedRows}, столбцов факта: ${res.factColumnsCount}.`);
        await loadAnalytics({ source: 'after_save_workout' });
        if (wasSwitchedDate && savedDateIso) {
          setFactDateInputFromIso(savedDateIso);
          applyCompletedDateLockState();
        } else {
          await loadNextWorkout();
        }
      } catch (err) {
        if (reqGen !== state.authGeneration) return;
        setSyncStatus('Ошибка сохранения (черновик сохранён)', 'warn');
        logMsg('Ошибка сохранения тренировки: ' + err.message);
      }
    }

    let _loadAnalyticsInflightPromise_ = null;
    let _lastAnalyticsCompletedAt_ = 0;
    const ANALYTICS_MIN_INTERVAL_MS_ = 4000;

    async function loadAnalytics(opts = {}) {
      const force = Boolean(opts && opts.force);
      const source = (opts && opts.source) ? String(opts.source) : 'unspecified';
      if (!isLoggedIn()) {
        logMsg('Вход не выполнен — загрузка аналитики пропущена.');
        return;
      }
      if (_loadAnalyticsInflightPromise_) {
        return _loadAnalyticsInflightPromise_;
      }
      const now = Date.now();
      if (!force && _lastAnalyticsCompletedAt_ > 0 && (now - _lastAnalyticsCompletedAt_) < ANALYTICS_MIN_INTERVAL_MS_) {
        return;
      }
      const reqGen = state.authGeneration;
      setRefreshButtonBusy('btnLoadAnalytics', true);
      setRefreshButtonBusy('btnReloadJournal', true);
      const runPromise = (async () => {
      try {
        let res;
        try {
          res = await callApi('analytics');
        } catch (firstErr) {
          const msg = String(firstErr && firstErr.message || '');
          if (/failed to fetch|networkerror|load failed/i.test(msg)) {
            await new Promise(r => setTimeout(r, 600));
            res = await callApi('analytics');
          } else {
            throw firstErr;
          }
        }
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        currentAnalyticsPayload = res;
        localStorage.setItem(STORAGE_KEYS.analytics, JSON.stringify(res));
        renderAnalytics(res);
        applyCompletedDateLockState();
        logMsg(`Аналитика обновлена (${source}).`);
      } catch (err) {
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        const cached = localStorage.getItem(STORAGE_KEYS.analytics);
        if (cached) {
          try {
            renderAnalytics(JSON.parse(cached));
          } catch (_) {}
        }
        logMsg('Ошибка аналитики: ' + err.message);
      } finally {
        _lastAnalyticsCompletedAt_ = Date.now();
        setRefreshButtonBusy('btnLoadAnalytics', false);
        setRefreshButtonBusy('btnReloadJournal', false);
      }
      })();
      _loadAnalyticsInflightPromise_ = runPromise;
      try {
        return await runPromise;
      } finally {
        if (_loadAnalyticsInflightPromise_ === runPromise) {
          _loadAnalyticsInflightPromise_ = null;
        }
      }
    }

    let analyticsChartInstances = [];
    let currentAnalyticsPayload = null;

    function toFiniteNumOrNull(v) {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(String(v).replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    }

    function fmtWeightVal(v) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '—';
      return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
    }

    function fmtRirVal(v) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '2';
      return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
    }

    // Приведение веса и повторений к целевым повторениям и RIR 2 по формуле Эпли
    function calcEqWeightEpley(weight, reps, targetReps, rirVal = 2, targetRir = 2) {
      if (!Number.isFinite(weight) || weight <= 0) return null;
      const actReps = Number.isFinite(reps) && reps > 0 ? reps : targetReps;
      const goalReps = Number.isFinite(targetReps) && targetReps > 0 ? targetReps : actReps;
      if (!Number.isFinite(actReps) || actReps <= 0 || !Number.isFinite(goalReps) || goalReps <= 0) {
        return weight;
      }
      const effAct = Math.max(1, actReps + ((Number.isFinite(rirVal) ? rirVal : 2) - 2));
      const effGoal = Math.max(1, goalReps + ((Number.isFinite(targetRir) ? targetRir : 2) - 2));
      const oneRm = weight * (1 + effAct / 30);
      return Number((oneRm / (1 + effGoal / 30)).toFixed(2));
    }

    function ptHasFact(pt) {
      if (!pt || typeof pt !== 'object') return false;
      if (pt.isCompleted === true) return true;
      if (pt.factDate && String(pt.factDate).trim() !== '') return true;
      const s1 = toFiniteNumOrNull(pt.factSet1);
      const s2 = toFiniteNumOrNull(pt.factSet2);
      const s3 = toFiniteNumOrNull(pt.factSet3);
      if (s1 !== null || s2 !== null || s3 !== null) return true;
      if (Array.isArray(pt.sets) && pt.sets.some(s => toFiniteNumOrNull(s && s.reps) !== null)) return true;
      return false;
    }

    function buildTrajectoryPoints(rawPoints) {
      const list = Array.isArray(rawPoints) ? rawPoints : [];
      let lastCompletedIdx = -1;
      for (let i = 0; i < list.length; i++) {
        if (ptHasFact(list[i])) {
          lastCompletedIdx = i;
        }
      }
      const maxCorrIdx = lastCompletedIdx + 1;

      return list.map((pt, idx) => {
        const planW = toFiniteNumOrNull(pt.planWeight);
        const planSets = toFiniteNumOrNull(pt.planSets) ?? 3;
        const planReps = toFiniteNumOrNull(pt.planReps);
        const targetRir = toFiniteNumOrNull(pt.targetRir) ?? 2;

        const corrW = toFiniteNumOrNull(pt.corrWeight);
        const corrSets = toFiniteNumOrNull(pt.corrSets) ?? planSets;
        const corrReps = toFiniteNumOrNull(pt.corrReps);
        const corrRir = toFiniteNumOrNull(pt.corrRir) ?? targetRir;

        const hasFact = ptHasFact(pt);
        const rawSets = [
          toFiniteNumOrNull(pt.factSet1),
          toFiniteNumOrNull(pt.factSet2),
          toFiniteNumOrNull(pt.factSet3)
        ];
        if (Array.isArray(pt.sets)) {
          pt.sets.forEach((s, sIdx) => {
            if (sIdx >= 3) {
              const extraN = toFiniteNumOrNull(s && s.reps);
              if (extraN !== null) rawSets.push(extraN);
            }
          });
        }
        const factSets = rawSets.filter(v => v !== null);
        const factRir = toFiniteNumOrNull(pt.rir);

        let corrEqWeight = null;
        let hasCorrPlan = false;
        const hasExplicitCorr = (corrW !== null || corrReps !== null);
        if (idx <= maxCorrIdx && (hasFact || hasExplicitCorr)) {
          const effCorrW = corrW !== null ? corrW : planW;
          const effCorrReps = corrReps !== null ? corrReps : planReps;
          corrEqWeight = calcEqWeightEpley(
            effCorrW,
            effCorrReps,
            planReps !== null ? planReps : effCorrReps,
            corrRir,
            2
          );
          hasCorrPlan = corrEqWeight !== null;
        }

        const factW = toFiniteNumOrNull(pt.factWeight);
        let factEqWeight = null;
        if (hasFact && factSets.length > 0) {
          const workW = factW !== null ? factW : (corrW !== null ? corrW : planW);
          const avgReps = factSets.reduce((a, b) => a + b, 0) / factSets.length;
          const goalReps = planReps !== null ? planReps : (corrReps !== null ? corrReps : avgReps);
          factEqWeight = calcEqWeightEpley(
            workW,
            avgReps,
            goalReps,
            factRir !== null ? factRir : 2,
            2
          );
        }

        const dateStr = String(pt.factDate || pt.planDate || pt.date || '').trim();
        return {
          date: dateStr,
          factWeight: factW,
          planDate: String(pt.planDate || '').trim(),
          factDate: String(pt.factDate || '').trim(),
          planWeight: planW,
          planSets,
          planReps,
          targetRir,
          corrWeight: corrW,
          corrSets,
          corrReps,
          corrRir,
          corrEqWeight,
          hasCorrPlan,
          hasFact,
          factSets,
          factRir,
          factEqWeight
        };
      });
    }

    function findDefaultActivePoint(points) {
      if (!Array.isArray(points) || !points.length) return -1;
      for (let i = points.length - 1; i >= 0; i--) {
        if (points[i].hasFact) return i;
      }
      for (let i = points.length - 1; i >= 0; i--) {
        if (points[i].hasCorrPlan) return i;
      }
      return 0;
    }

    function fmtHardPlanLine(pt) {
      const w = fmtWeightVal(pt.planWeight);
      const s = pt.planSets ? Math.round(pt.planSets) : 3;
      const r = pt.planReps !== null ? Math.round(pt.planReps) : '—';
      const rir = fmtRirVal(pt.targetRir);
      if (w === '—' && r === '—') return '—';
      return `${w} кг ${s}×${r} RIR${rir}`;
    }

    function fmtCorrPlanLine(pt) {
      if (!pt.hasCorrPlan || pt.corrEqWeight === null) {
        return '— (рассчитывается после выполнения предыдущей тренировки)';
      }
      const w = fmtWeightVal(pt.corrWeight !== null ? pt.corrWeight : pt.planWeight);
      const s = pt.corrSets ? Math.round(pt.corrSets) : 3;
      const r = pt.corrReps !== null ? Math.round(pt.corrReps) : (pt.planReps !== null ? Math.round(pt.planReps) : '—');
      const rir = fmtRirVal(pt.corrRir);
      const eqStr = fmtWeightVal(pt.corrEqWeight);
      const goalR = pt.planReps !== null ? Math.round(pt.planReps) : r;
      return `${w} кг ${s}×${r} RIR${rir} (экв. ${eqStr} кг 3×${goalR} RIR2)`;
    }

    function fmtFactLine(pt) {
      if (!pt || !pt.hasFact) {
        return { text: 'Ещё не выполнено', empty: true };
      }
      const workW = (pt.factWeight !== null && pt.factWeight !== undefined)
        ? pt.factWeight
        : (pt.corrWeight !== null ? pt.corrWeight : pt.planWeight);
      const wStr = fmtWeightVal(workW);
      const sets = pt.factSets || [];
      const setCount = sets.length > 0 ? sets.length : 3;
      let repsDisp = '—';
      if (sets.length > 0) {
        const allSame = sets.every(v => v === sets[0]);
        repsDisp = allSame ? String(Math.round(sets[0])) : sets.map(v => String(Math.round(v))).join('/');
      }
      const rirStr = pt.factRir !== null ? `RIR${fmtRirVal(pt.factRir)}` : 'RIR2';
      let base = `${wStr} кг ${setCount}×${repsDisp} ${rirStr}`;
      if (pt.factEqWeight !== null && Number.isFinite(pt.factEqWeight)) {
        const goalR = pt.planReps !== null ? Math.round(pt.planReps) : (pt.corrReps !== null ? Math.round(pt.corrReps) : repsDisp);
        base += ` (экв. ${fmtWeightVal(pt.factEqWeight)} кг 3×${goalR} RIR2)`;
      }
      return { text: base, empty: false };
    }

    function updateChartPointInfo(inst) {
      const datePill = document.getElementById(`exChartDate_${inst.idx}`);
      const hardEl = document.getElementById(`exStatHard_${inst.idx}`);
      const corrEl = document.getElementById(`exStatCorr_${inst.idx}`);
      const factEl = document.getElementById(`exStatFact_${inst.idx}`);
      if (!hardEl || !corrEl || !factEl) return;

      if (!inst.points.length || inst.activeIndex < 0) {
        if (datePill) datePill.textContent = '—';
        hardEl.textContent = '—';
        corrEl.textContent = '—';
        factEl.textContent = 'Ещё не выполнено';
        factEl.className = 'ex-stat-val muted-empty';
        return;
      }

      const pt = inst.points[inst.activeIndex];
      if (datePill) {
        const labelDate = pt.factDate ? `${pt.date} (факт)` : (pt.planDate ? `${pt.date} (план)` : (pt.date || '—'));
        datePill.textContent = labelDate;
      }
      hardEl.textContent = fmtHardPlanLine(pt);
      corrEl.textContent = fmtCorrPlanLine(pt);
      const factInfo = fmtFactLine(pt);
      factEl.textContent = factInfo.text;
      factEl.className = factInfo.empty ? 'ex-stat-val muted-empty' : 'ex-stat-val';
    }

    function redrawAllChartsOnResize() {
      measurementChartInstances.forEach(inst => drawMeasurementSeriesCanvas(inst));
    }

    function drawExerciseTrajectoryCanvas(inst) {
      const canvas = document.getElementById(`exChartCanvas_${inst.idx}`);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width || (canvas.parentElement ? canvas.parentElement.clientWidth - 12 : 320)));
      const height = 205;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const points = inst.points || [];
      if (!points.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Нет точек плана или факта для построения графика', width / 2, height / 2);
        ctx.restore();
        return;
      }

      const padLeft = 40;
      const padRight = 12;
      const padTop = 14;
      const padBottom = 26;
      const plotW = Math.max(40, width - padLeft - padRight);
      const plotH = Math.max(40, height - padTop - padBottom);

      const vals = [];
      points.forEach(p => {
        if (p.planWeight !== null && Number.isFinite(p.planWeight)) vals.push(p.planWeight);
        if (p.corrEqWeight !== null && Number.isFinite(p.corrEqWeight)) vals.push(p.corrEqWeight);
        if (p.factEqWeight !== null && Number.isFinite(p.factEqWeight)) vals.push(p.factEqWeight);
      });

      let minV = vals.length ? Math.min(...vals) : 0;
      let maxV = vals.length ? Math.max(...vals) : 50;
      if (minV === maxV) {
        minV = Math.max(0, minV - 5);
        maxV = maxV + 5;
      } else {
        const span = maxV - minV;
        minV = Math.max(0, Math.floor((minV - span * 0.08) / 2.5) * 2.5);
        maxV = Math.ceil((maxV + span * 0.08) / 2.5) * 2.5;
      }

      const yTicks = 4;
      ctx.font = '10px sans-serif';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= yTicks; t++) {
        const ratio = t / yTicks;
        const yVal = maxV - ratio * (maxV - minV);
        const y = padTop + ratio * plotH;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        ctx.fillText(fmtWeightVal(yVal), padLeft - 6, y);
      }

      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.fillText('кг', 4, padTop - 4);

      const count = points.length;
      const getX = (i) => (count === 1 ? padLeft + plotW / 2 : padLeft + (i / (count - 1)) * plotW);
      const getY = (val) => padTop + ((maxV - val) / (maxV - minV)) * plotH;

      const maxXLabels = Math.max(3, Math.floor(plotW / 54));
      const step = Math.max(1, Math.ceil(count / maxXLabels));
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      let lastX = -Infinity;
      for (let i = 0; i < count; i += step) {
        const x = getX(i);
        const dStr = points[i].date || '';
        const shortD = dStr.length >= 5 ? dStr.slice(0, 5) : dStr;
        ctx.fillText(shortD, x, padTop + plotH + 6);
        lastX = x;
      }
      if (count > 1 && (count - 1) % step !== 0) {
        const endX = getX(count - 1);
        if (endX - lastX >= 36) {
          const dStr = points[count - 1].date || '';
          const shortD = dStr.length >= 5 ? dStr.slice(0, 5) : dStr;
          ctx.fillText(shortD, endX, padTop + plotH + 6);
        }
      }

      function drawSeries(getter, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        let started = false;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const val = getter(points[i]);
          if (val === null || !Number.isFinite(val)) {
            started = false;
            continue;
          }
          const x = getX(i);
          const y = getY(val);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        for (let i = 0; i < count; i++) {
          const val = getter(points[i]);
          if (val === null || !Number.isFinite(val)) continue;
          const x = getX(i);
          const y = getY(val);
          ctx.fillStyle = i === inst.activeIndex ? '#ffffff' : color;
          ctx.beginPath();
          ctx.arc(x, y, i === inst.activeIndex ? 4 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawSeries(p => p.planWeight, '#38bdf8');
      drawSeries(p => p.corrEqWeight, '#f59e0b');
      drawSeries(p => p.factEqWeight, '#22c55e');

      if (inst.activeIndex >= 0 && inst.activeIndex < count) {
        const ax = getX(inst.activeIndex);
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, padTop);
        ctx.lineTo(ax, padTop + plotH);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    function renderAnalyticsExerciseCharts(data) {
      const area = document.getElementById('analyticsChartsArea');
      const selectEl = document.getElementById('analyticsSplitSelect');
      if (!area || !selectEl) return;

      const exercisesList = Array.isArray(data && data.exercises) ? data.exercises : [];
      const availableSplits = [];
      exercisesList.forEach(ex => {
        const sp = String(ex.split || '').trim();
        if (sp && availableSplits.indexOf(sp) === -1) {
          availableSplits.push(sp);
        }
      });

      const fallbackSplits = ['Тренировка А', 'Тренировка Б', 'Тренировка В'];
      const splitOptions = availableSplits.length ? availableSplits : fallbackSplits;
      const prevSelected = selectEl.value;
      selectEl.innerHTML = splitOptions.map(sp => `<option value="${escapeHtml(sp)}">${escapeHtml(sp)}</option>`).join('');
      if (prevSelected && splitOptions.indexOf(prevSelected) !== -1) {
        selectEl.value = prevSelected;
      } else {
        selectEl.value = splitOptions[0];
      }

      const selectedSplit = selectEl.value;
      const filtered = exercisesList.filter(ex => String(ex.split || '').trim() === selectedSplit);
      const itemsToRender = filtered.length ? filtered : exercisesList;

      if (!itemsToRender.length) {
        area.innerHTML = '<div class="meta-line">Нет данных плана и выполненных тренировок для построения графиков.</div>';
        analyticsChartInstances = [];
        return;
      }

      area.innerHTML = itemsToRender.map((ex, idx) => `
        <div class="ex-chart-card">
          <div class="ex-chart-head">
            <div class="ex-chart-title-wrap">
              <h3 class="ex-chart-title">${idx + 1}. ${escapeHtml(ex.exercise)}</h3>
              <span id="exChartDate_${idx}" class="ex-chart-date-pill">—</span>
            </div>
          </div>
          <div class="ex-chart-canvas-wrap">
            <canvas id="exChartCanvas_${idx}" class="ex-chart-canvas"></canvas>
          </div>
          <div class="ex-stats-grid">
            <div class="ex-stat-box">
              <div class="ex-stat-lbl"><span class="legend-dot legend-dot-plan" style="margin-right: 6px; vertical-align: middle;"></span>Жёсткий план (до даты завершения)</div>
              <div id="exStatHard_${idx}" class="ex-stat-val">—</div>
            </div>
            <div class="ex-stat-box">
              <div class="ex-stat-lbl"><span class="legend-dot legend-dot-corr" style="margin-right: 6px; vertical-align: middle;"></span>Корр. план и планируемый уровень</div>
              <div id="exStatCorr_${idx}" class="ex-stat-val">—</div>
            </div>
            <div class="ex-stat-box fact-box">
              <div class="ex-stat-lbl"><span class="legend-dot legend-dot-fact" style="margin-right: 6px; vertical-align: middle;"></span>Фактически выполненная нагрузка</div>
              <div id="exStatFact_${idx}" class="ex-stat-val">—</div>
            </div>
          </div>
        </div>
      `).join('');

      analyticsChartInstances = itemsToRender.map((ex, idx) => {
        const pts = buildTrajectoryPoints(ex.points);
        const inst = {
          idx,
          exercise: ex.exercise,
          points: pts,
          activeIndex: findDefaultActivePoint(pts)
        };
        const canvas = document.getElementById(`exChartCanvas_${idx}`);
        if (canvas) {
          const pickPoint = (clientX) => {
            if (!inst.points.length) return;
            const rect = canvas.getBoundingClientRect();
            const padLeft = 40;
            const padRight = 12;
            const plotW = Math.max(40, rect.width - padLeft - padRight);
            const relX = Math.max(0, Math.min(plotW, clientX - rect.left - padLeft));
            const cnt = inst.points.length;
            const picked = cnt === 1 ? 0 : Math.round((relX / plotW) * (cnt - 1));
            if (picked !== inst.activeIndex) {
              inst.activeIndex = picked;
              updateChartPointInfo(inst);
              drawExerciseTrajectoryCanvas(inst);
            }
          };
          canvas.addEventListener('pointerdown', (e) => pickPoint(e.clientX));
          canvas.addEventListener('pointermove', (e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') {
              pickPoint(e.clientX);
            }
          });
        }
        updateChartPointInfo(inst);
        drawExerciseTrajectoryCanvas(inst);
        return inst;
      });
    }

    function redrawAnalyticsCharts() {
      analyticsChartInstances.forEach(inst => {
        updateChartPointInfo(inst);
        drawExerciseTrajectoryCanvas(inst);
      });
    }

    window.addEventListener('resize', () => {
      redrawAnalyticsCharts();
    });

    function computeSplitProgressMetrics(data) {
      const payload = data || {};
      const summary = payload.summary || {};
      const exercisesList = Array.isArray(payload.exercises) ? payload.exercises : [];

      const completedSessionsRaw = toFiniteNumOrNull(summary.totalSessions);
      const completedSessions = completedSessionsRaw !== null
        ? Math.max(0, Math.round(completedSessionsRaw))
        : 0;

      // Определяем плановое количество тренировок в стратегии/сплите
      let plannedSessions = 0;
      const directPlannedKeys = [
        summary.plannedSessions,
        summary.totalPlannedSessions,
        summary.targetSessions,
        summary.sessionsCount,
        summary.plannedCount,
        payload.plannedSessions,
        payload.totalPlannedSessions
      ];
      for (const cand of directPlannedKeys) {
        const n = toFiniteNumOrNull(cand);
        if (n !== null && n > 0) {
          plannedSessions = Math.round(n);
          break;
        }
      }

      // Оценка числа запланированных тренировок по точкам плана (points) упражнений сплита
      if (!plannedSessions && exercisesList.length > 0) {
        const splitPointsCounts = new Map();
        exercisesList.forEach(ex => {
          const sp = String(ex.split || '').trim() || '__default__';
          const pts = Array.isArray(ex.points) ? ex.points : [];
          let planPtsCount = pts.filter(p => {
            const hasPlanDate = p && String(p.planDate || p.date || '').trim() !== '';
            const hasPlanW = p && toFiniteNumOrNull(p.planWeight) !== null;
            return hasPlanDate || hasPlanW;
          }).length;
          if (!planPtsCount) planPtsCount = pts.length;
          if (!splitPointsCounts.has(sp) || planPtsCount > splitPointsCounts.get(sp)) {
            splitPointsCounts.set(sp, planPtsCount);
          }
        });
        let sumBySplits = 0;
        splitPointsCounts.forEach(cnt => { sumBySplits += cnt; });
        if (sumBySplits > 0) {
          plannedSessions = sumBySplits;
        }
      }

      // Если плановое число тренировок меньше выполненных, ориентируемся на выполненные
      if (!plannedSessions && completedSessions > 0) {
        plannedSessions = completedSessions;
      }

      const remainingSessions = Math.max(0, plannedSessions - completedSessions);

      // Расчёт процента выполнения плана:
      // 100% = суммарная целевая нагрузка по всем упражнениям в сплите
      // Факт = суммарная эквивалентная нагрузка в последних выполненных тренировках сплита
      let targetTotalLoad = 0;
      let currentEquivalentLoad = 0;

      exercisesList.forEach(ex => {
        const pts = Array.isArray(ex.points) ? ex.points : [];
        const builtPts = buildTrajectoryPoints(pts);

        // Целевая нагрузка упражнения по окончательной цели стратегии
        let targetW = toFiniteNumOrNull(ex.targetWeight);
        let targetSets = toFiniteNumOrNull(ex.targetSets);
        let targetReps = toFiniteNumOrNull(ex.targetReps);
        let targetRir = toFiniteNumOrNull(ex.targetRir) ?? 2;

        // Если цель упражнения не задана верхнеуровневыми полями, берём последнюю плановую точку
        if (targetW === null && builtPts.length > 0) {
          for (let i = builtPts.length - 1; i >= 0; i--) {
            if (builtPts[i].planWeight !== null && builtPts[i].planWeight > 0) {
              targetW = builtPts[i].planWeight;
              if (targetSets === null) targetSets = builtPts[i].planSets;
              if (targetReps === null) targetReps = builtPts[i].planReps;
              if (builtPts[i].targetRir !== null) targetRir = builtPts[i].targetRir;
              break;
            }
          }
        }

        if (targetW !== null && targetW > 0) {
          const effSets = (targetSets !== null && targetSets > 0) ? targetSets : 3;
          const effReps = (targetReps !== null && targetReps > 0) ? targetReps : 1;
          // Приводим цель к целевым повторениям и RIR 2 для единой шкалы с эквивалентным фактом
          const eqTargetW = calcEqWeightEpley(targetW, effReps, effReps, targetRir, 2);
          const baseTargetW = (eqTargetW !== null && Number.isFinite(eqTargetW) && eqTargetW > 0) ? eqTargetW : targetW;
          targetTotalLoad += baseTargetW * effSets * effReps;
        }

        // Последняя выполненная тренировка по упражнению в сплите
        let lastFactPt = null;
        for (let i = builtPts.length - 1; i >= 0; i--) {
          if (builtPts[i].hasFact && builtPts[i].factEqWeight !== null && Number.isFinite(builtPts[i].factEqWeight)) {
            lastFactPt = builtPts[i];
            break;
          }
        }

        if (lastFactPt) {
          const factSetsCount = (Array.isArray(lastFactPt.factSets) && lastFactPt.factSets.length > 0)
            ? lastFactPt.factSets.length
            : ((lastFactPt.planSets && lastFactPt.planSets > 0) ? lastFactPt.planSets : 3);
          const goalRepsForLoad = (targetReps !== null && targetReps > 0)
            ? targetReps
            : ((lastFactPt.planReps !== null && lastFactPt.planReps > 0)
                ? lastFactPt.planReps
                : ((Array.isArray(lastFactPt.factSets) && lastFactPt.factSets.length > 0)
                    ? (lastFactPt.factSets.reduce((a, b) => a + b, 0) / lastFactPt.factSets.length)
                    : 1));
          currentEquivalentLoad += lastFactPt.factEqWeight * factSetsCount * goalRepsForLoad;
        }
      });

      let completionPercent = 0;
      if (targetTotalLoad > 0) {
        completionPercent = Math.round((currentEquivalentLoad / targetTotalLoad) * 1000) / 10;
      }

      const formattedPercent = Number.isInteger(completionPercent)
        ? `${completionPercent}%`
        : `${String(completionPercent).replace('.', ',')}%`;

      return {
        sessionsLabel: `${completedSessions} из ${plannedSessions}`,
        remainingLabel: `${remainingSessions}`,
        completionLabel: formattedPercent,
        targetTotalLoad: Number(targetTotalLoad.toFixed(1)),
        currentEquivalentLoad: Number(currentEquivalentLoad.toFixed(1)),
        completionPercent
      };
    }

    function parseRuDateTimestamp(dateStr) {
      const clean = String(dateStr || '').trim();
      if (!clean) return Number.MAX_SAFE_INTEGER;
      const ru = parseDdMmYyyyToDate(clean);
      if (ru) return ru.getTime();
      const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (iso) {
        return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime();
      }
      return Number.MAX_SAFE_INTEGER;
    }

    function formatThreeLineMetric(weightStr, setsRepsStr, rirStr) {
      const lines = [];
      if (weightStr) lines.push(weightStr);
      if (setsRepsStr) lines.push(setsRepsStr);
      if (rirStr) lines.push(rirStr);
      return lines.length > 0 ? lines.join('\n') : '—';
    }

    function fmtJournalPlanCell(pt) {
      const w = fmtWeightVal(pt.planWeight);
      const s = pt.planSets ? Math.round(pt.planSets) : 3;
      const r = pt.planReps !== null ? Math.round(pt.planReps) : '—';
      const rir = fmtRirVal(pt.targetRir);
      if (w === '—' && r === '—') return '—';
      return formatThreeLineMetric(`${w} кг`, `${s}×${r}`, `RIR${rir}`);
    }

    function fmtJournalCorrCell(pt) {
      const wVal = pt.corrWeight !== null ? pt.corrWeight : pt.planWeight;
      const w = fmtWeightVal(wVal);
      const s = pt.corrSets ? Math.round(pt.corrSets) : (pt.planSets ? Math.round(pt.planSets) : 3);
      const r = pt.corrReps !== null ? Math.round(pt.corrReps) : (pt.planReps !== null ? Math.round(pt.planReps) : '—');
      const rir = fmtRirVal(pt.corrRir !== null ? pt.corrRir : pt.targetRir);
      if (w === '—' && r === '—') return '—';
      return formatThreeLineMetric(`${w} кг`, `${s}×${r}`, `RIR${rir}`);
    }

    function fmtJournalFactCell(pt) {
      const workW = pt.factWeight !== null && pt.factWeight !== undefined
        ? pt.factWeight
        : (pt.corrWeight !== null ? pt.corrWeight : pt.planWeight);
      const wStr = fmtWeightVal(workW);
      const sets = pt.factSets || [];
      const setCount = sets.length > 0 ? sets.length : 3;
      let repsDisp = '—';
      if (sets.length > 0) {
        const allSame = sets.every(v => v === sets[0]);
        repsDisp = allSame ? String(Math.round(sets[0])) : sets.map(v => String(Math.round(v))).join('/');
      }
      const rirStr = pt.factRir !== null ? `RIR${fmtRirVal(pt.factRir)}` : 'RIR2';
      return formatThreeLineMetric(`${wStr} кг`, `${setCount}×${repsDisp}`, rirStr);
    }

    const expandedJournalSessionKeys = new Set();

    function getRuWeekdayLabel(dateStr) {
      const clean = String(dateStr || '').trim();
      const dt = parseDdMmYyyyToDate(clean);
      if (!dt) return '';
      const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
      return days[dt.getDay()] || '';
    }

    function renderWorkoutJournal(data) {
      const container = document.getElementById('journalContainer');
      const countBadge = document.getElementById('journalCountBadge');
      const workoutFilterEl = document.getElementById('journalWorkoutFilter') || document.getElementById('workoutHistWorkoutFilter');
      const sortEl = document.getElementById('journalSortSelect');
      if (!container) return;

      const exercisesList = Array.isArray(data && data.exercises) ? data.exercises : [];
      const completedEntries = [];
      const workoutNames = [];

      exercisesList.forEach((ex, exIdx) => {
        const splitName = String(ex.split || '').trim() || 'Тренировка';
        if (workoutNames.indexOf(splitName) === -1) {
          workoutNames.push(splitName);
        }
        const exName = String(ex.exercise || '').trim() || `Упражнение ${exIdx + 1}`;
        const builtPts = buildTrajectoryPoints(ex.points);

        builtPts.forEach((pt, ptIdx) => {
          if (!pt.hasFact) return;
          const factDateStr = pt.factDate || pt.date || pt.planDate || '—';
          const planDateStr = pt.planDate || pt.date || '—';
          completedEntries.push({
            factDate: factDateStr,
            planDate: planDateStr,
            sortTs: parseRuDateTimestamp(factDateStr),
            ptIdx,
            exIdx,
            workout: splitName,
            exercise: exName,
            planText: fmtJournalPlanCell(pt),
            corrText: fmtJournalCorrCell(pt),
            factText: fmtJournalFactCell(pt)
          });
        });
      });

      window.__lastWorkoutJournalNames = workoutNames.slice();
      window.__lastWorkoutJournalPayload = data;
      let savedWorkoutFilter = '__all__';
      try {
        const rawHist = JSON.parse(localStorage.getItem('wm_workout_history_settings_v2') || '{}');
        if (rawHist && rawHist.workoutFilter) savedWorkoutFilter = String(rawHist.workoutFilter);
      } catch (_) {}
      if (workoutFilterEl) {
        const prevFilter = (workoutFilterEl.value && workoutFilterEl.value !== '__all__')
          ? workoutFilterEl.value
          : savedWorkoutFilter;
        const optionsHtml = ['<option value="__all__">Все тренировки</option>']
          .concat(workoutNames.map(w => `<option value="${escapeHtml(w)}">${escapeHtml(w)}</option>`))
          .join('');
        workoutFilterEl.innerHTML = optionsHtml;
        if (prevFilter === '__all__' || workoutNames.indexOf(prevFilter) !== -1) {
          workoutFilterEl.value = prevFilter;
        } else {
          workoutFilterEl.value = '__all__';
        }
      }

      const selectedWorkout = (workoutFilterEl && workoutFilterEl.id === 'journalWorkoutFilter') ? workoutFilterEl.value : '__all__';
      const sortOrder = sortEl ? sortEl.value : 'asc';

      const filtered = selectedWorkout === '__all__'
        ? completedEntries.slice()
        : completedEntries.filter(item => item.workout === selectedWorkout);

      const sessionsMap = new Map();
      filtered.forEach(item => {
        const sessionKey = `${item.factDate}__${item.workout}`;
        if (!sessionsMap.has(sessionKey)) {
          sessionsMap.set(sessionKey, {
            sessionKey,
            factDate: item.factDate,
            planDate: item.planDate,
            weekday: getRuWeekdayLabel(item.factDate),
            sortTs: item.sortTs,
            ptIdx: item.ptIdx,
            workout: item.workout,
            items: []
          });
        }
        sessionsMap.get(sessionKey).items.push(item);
      });

      const sessionsList = Array.from(sessionsMap.values());
      sessionsList.sort((a, b) => {
        if (a.sortTs !== b.sortTs) {
          return sortOrder === 'desc' ? (b.sortTs - a.sortTs) : (a.sortTs - b.sortTs);
        }
        if (a.ptIdx !== b.ptIdx) {
          return sortOrder === 'desc' ? (b.ptIdx - a.ptIdx) : (a.ptIdx - b.ptIdx);
        }
        return String(a.workout).localeCompare(String(b.workout), 'ru');
      });

      sessionsList.forEach(sess => {
        sess.items.sort((a, b) => a.exIdx - b.exIdx);
      });

      if (countBadge) {
        countBadge.textContent = `Тренировок: ${sessionsList.length}`;
      }

      if (!sessionsList.length) {
        container.innerHTML = '<div class="meta-line">Выполненных тренировок пока нет. После сохранения тренировки записи появятся здесь в хронологическом порядке.</div>';
        return;
      }

      container.innerHTML = '';
      const listEl = document.createElement('div');
      listEl.className = 'journal-sessions-list';

      sessionsList.forEach(sess => {
        const isExpanded = expandedJournalSessionKeys.has(sess.sessionKey);

        const boxEl = document.createElement('div');
        boxEl.className = 'journal-session-box' + (isExpanded ? ' expanded' : '');

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'journal-session-toggle';
        toggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

        const weekdayPart = sess.weekday ? ` <span style="color: var(--muted);">(${escapeHtml(sess.weekday)})</span>` : '';
        const planDatePart = (sess.planDate && sess.planDate !== '—')
          ? `<span class="journal-session-meta">План дата: <strong>${escapeHtml(sess.planDate)}</strong></span>`
          : '';

        toggleBtn.innerHTML = `
          <div class="journal-session-main">
            <div class="journal-session-date-group">
              <span class="journal-date-cell">${escapeHtml(sess.factDate)}</span>${weekdayPart}
            </div>
            <span class="journal-workout-pill">${escapeHtml(sess.workout)}</span>
          </div>
          <div class="journal-session-bottom">
            ${planDatePart || '<span></span>'}
            <div class="journal-session-right">
              <span>Упражнений: ${sess.items.length} • ${isExpanded ? 'Скрыть' : 'Открыть'}</span>
              <span class="journal-session-chevron">${isExpanded ? '▲' : '▼'}</span>
            </div>
          </div>
        `;

        const bodyEl = document.createElement('div');
        bodyEl.className = 'journal-session-body' + (isExpanded ? '' : ' hidden');

        const rowsHtml = sess.items.map((row, idx) => `
          <tr>
            <td style="color: var(--muted); white-space: nowrap;">${idx + 1}</td>
            <td style="font-weight: 600;">${escapeHtml(row.exercise)}</td>
            <td class="journal-metric-col">${escapeHtml(row.planText)}</td>
            <td class="journal-metric-col">${escapeHtml(row.corrText)}</td>
            <td class="journal-fact-cell journal-metric-col">${escapeHtml(row.factText)}</td>
          </tr>
        `).join('');

        bodyEl.innerHTML = `
          <div class="journal-table-wrap">
            <table class="journal-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Упражнение</th>
                  <th>План</th>
                  <th>Задача</th>
                  <th>Факт</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <div class="row" style="justify-content: flex-end; margin-top: 10px;">
            <button type="button" class="small" data-journal-edit-session="${escapeHtml(sess.sessionKey)}">Изменить</button>
          </div>
        `;

        const editBtn = bodyEl.querySelector('[data-journal-edit-session]');
        if (editBtn) {
          bindPressFeedback(editBtn);
          editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof window.openWorkoutSessionForEdit_ === 'function') {
              window.openWorkoutSessionForEdit_(sess);
            }
          });
        }

        bindPressFeedback(toggleBtn);
        toggleBtn.addEventListener('click', () => {
          const nextExpanded = !expandedJournalSessionKeys.has(sess.sessionKey);
          if (nextExpanded) {
            expandedJournalSessionKeys.add(sess.sessionKey);
          } else {
            expandedJournalSessionKeys.delete(sess.sessionKey);
          }
          boxEl.classList.toggle('expanded', nextExpanded);
          bodyEl.classList.toggle('hidden', !nextExpanded);
          toggleBtn.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
          const rightEl = toggleBtn.querySelector('.journal-session-right');
          if (rightEl) {
            rightEl.innerHTML = `
              <span>Упражнений: ${sess.items.length} • ${nextExpanded ? 'Скрыть' : 'Открыть'}</span>
              <span class="journal-session-chevron">${nextExpanded ? '▲' : '▼'}</span>
            `;
          }
        });

        boxEl.appendChild(toggleBtn);
        boxEl.appendChild(bodyEl);
        listEl.appendChild(boxEl);
      });


      container.appendChild(listEl);
    }

    window.openWorkoutSessionForEdit_ = function openWorkoutSessionForEdit_(sess) {
      if (!sess) return;
      const factDate = String(sess.factDate || '').trim();
      const isoDate = (typeof normalizeDateKey === 'function') ? normalizeDateKey(factDate) : '';
      if (isoDate && typeof window.__unlockWorkoutEditForDate_ === 'function') {
        window.__unlockWorkoutEditForDate_(isoDate);
      }
      if (isoDate && typeof setFactDateInputFromIso === 'function') {
        setFactDateInputFromIso(isoDate);
      } else if (factDate) {
        const inp = document.getElementById('factDateInput');
        if (inp) inp.value = factDate;
      }

      // Populate draft entries from session items so user can edit immediately
      try {
        const exercisesList = (currentAnalyticsPayload && Array.isArray(currentAnalyticsPayload.exercises))
          ? currentAnalyticsPayload.exercises
          : [];
        const draftKeyDate = isoDate || factDate;
        const draftsMap = (typeof loadWorkoutDraftsMap === 'function') ? loadWorkoutDraftsMap() : {};
        const dayDraft = (draftsMap && draftsMap[draftKeyDate]) ? Object.assign({}, draftsMap[draftKeyDate]) : {};

        sess.items.forEach((item) => {
          const exObj = exercisesList[item.exIdx] || exercisesList.find(e => String(e.exercise || '').trim() === String(item.exercise || '').trim());
          const rowKey = exObj && exObj.rowIndex !== undefined ? String(exObj.rowIndex) : String(item.exIdx);
          const sets = {};
          let factWeight = '';
          let factRir = '';
          if (exObj && Array.isArray(exObj.points)) {
            const pt = exObj.points.find(p => (p.factDate || p.date || p.planDate) === sess.factDate && p.hasFact);
            if (pt) {
              if (pt.factWeight !== undefined && pt.factWeight !== null) factWeight = String(pt.factWeight);
              if (pt.factRir !== undefined && pt.factRir !== null) factRir = String(pt.factRir);
              if (Array.isArray(pt.factSets)) {
                pt.factSets.forEach((v, i) => { sets[i + 1] = String(v ?? ''); });
              }
            }
          }
          if (!factWeight && item.factText) {
            const wm = String(item.factText).match(/([\d.,]+)\s*кг/i);
            if (wm) factWeight = wm[1];
          }
          if (!factRir && item.factText) {
            const rm = String(item.factText).match(/RIR\s*([\d.,]+)/i);
            if (rm) factRir = rm[1];
          }
          dayDraft[rowKey] = {
            factWeight,
            factRir,
            sets
          };
        });

        if (typeof saveWorkoutDraftsMap === 'function' && draftKeyDate) {
          draftsMap[draftKeyDate] = dayDraft;
          saveWorkoutDraftsMap(draftsMap);
        }
      } catch (_) {}

      if (typeof setWorkoutSubtab === 'function') {
        setWorkoutSubtab('today');
      }
      if (typeof loadWorkout === 'function') {
        try {
          const res = loadWorkout();
          if (res && typeof res.then === 'function') {
            res.then(() => {
              if (isoDate && typeof window.__unlockWorkoutEditForDate_ === 'function') {
                window.__unlockWorkoutEditForDate_(isoDate);
              }
              const container = document.getElementById('workoutSubtabToday');
              if (container) {
                container.querySelectorAll('.exercise-item input, .exercise-item select, .exercise-item button').forEach(el => {
                  el.disabled = false;
                });
              }
              const banner = document.getElementById('workoutFactLockBanner');
              const bannerText = document.getElementById('workoutFactLockBannerText');
              const btnEdit = document.getElementById('btnEditWorkoutFact');
              const btnCancel = document.getElementById('btnCancelEditWorkoutFact');
              if (banner) {
                banner.classList.remove('hidden');
                banner.classList.add('editing-mode');
              }
              if (bannerText) {
                bannerText.textContent = `Редактирование сохранённого факта за ${factDate}.`;
              }
              if (btnEdit) btnEdit.classList.add('hidden');
              if (btnCancel) btnCancel.classList.remove('hidden');
            });
          }
        } catch (_) {}
      }
      const container = document.getElementById('workoutSubtabToday');
      if (container) {
        container.querySelectorAll('.exercise-item input, .exercise-item select, .exercise-item button').forEach(el => {
          el.disabled = false;
        });
      }
      const banner = document.getElementById('workoutFactLockBanner');
      const bannerText = document.getElementById('workoutFactLockBannerText');
      const btnEdit = document.getElementById('btnEditWorkoutFact');
      const btnCancel = document.getElementById('btnCancelEditWorkoutFact');
      if (banner) {
        banner.classList.remove('hidden');
        banner.classList.add('editing-mode');
      }
      if (bannerText) {
        bannerText.textContent = `Редактирование сохранённого факта за ${factDate}.`;
      }
      if (btnEdit) btnEdit.classList.add('hidden');
      if (btnCancel) btnCancel.classList.remove('hidden');
      const topEl = document.getElementById('workoutSubtabToday') || document.getElementById('tab-workout');
      if (topEl && typeof topEl.scrollIntoView === 'function') {
        topEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (typeof logMsg === 'function') {
        logMsg(`Открыта тренировка «${sess.workout}» за ${factDate} для редактирования.`);
      }
    };

    let activeAnalyticsSubtab = 'trainings';
    let measurementChartInstances = [];

    function setAnalyticsSubtab(subtabName) {
      activeAnalyticsSubtab = subtabName === 'measurements' ? 'measurements' : 'trainings';
      const btnTrain = document.getElementById('btnAnalyticsSubtabTrainings');
      const btnMeas = document.getElementById('btnAnalyticsSubtabMeasurements');
      const paneTrain = document.getElementById('analyticsSubtabTrainings');
      const paneMeas = document.getElementById('analyticsSubtabMeasurements');

      const isMeas = activeAnalyticsSubtab === 'measurements';
      if (btnTrain) {
        btnTrain.classList.toggle('active', !isMeas);
        btnTrain.setAttribute('aria-selected', String(!isMeas));
      }
      if (btnMeas) {
        btnMeas.classList.toggle('active', isMeas);
        btnMeas.setAttribute('aria-selected', String(isMeas));
      }
      if (paneTrain) paneTrain.classList.toggle('hidden', isMeas);
      if (paneMeas) paneMeas.classList.toggle('hidden', !isMeas);

      if (!isMeas) {
        if (currentAnalyticsPayload) {
          renderAnalyticsExerciseCharts(currentAnalyticsPayload);
        }
      } else {
        renderMeasurementDynamicsCharts((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []));
        if ((!Array.isArray((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : [])) || (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []).length === 0) && isLoggedIn()) {
          loadMeasurements();
        }
      }
    }

    let activeWorkoutSubtab = 'today';

    function setWorkoutSubtab(subtabName) {
      if (subtabName === 'journal') activeWorkoutSubtab = 'journal';
      else if (subtabName === 'dynamics') activeWorkoutSubtab = 'dynamics';
      else activeWorkoutSubtab = 'today';

      const bToday = document.getElementById('btnWorkoutSubtabToday');
      const bJournal = document.getElementById('btnWorkoutSubtabJournal');
      const bDynamics = document.getElementById('btnWorkoutSubtabDynamics');

      const pToday = document.getElementById('workoutSubtabToday');
      const pJournal = document.getElementById('workoutSubtabJournal');
      const pDynamics = document.getElementById('workoutSubtabDynamics');

      if (bToday) {
        bToday.classList.toggle('active', activeWorkoutSubtab === 'today');
        bToday.setAttribute('aria-selected', String(activeWorkoutSubtab === 'today'));
      }
      if (bJournal) {
        bJournal.classList.toggle('active', activeWorkoutSubtab === 'journal');
        bJournal.setAttribute('aria-selected', String(activeWorkoutSubtab === 'journal'));
      }
      if (bDynamics) {
        bDynamics.classList.toggle('active', activeWorkoutSubtab === 'dynamics');
        bDynamics.setAttribute('aria-selected', String(activeWorkoutSubtab === 'dynamics'));
      }

      if (pToday) pToday.classList.toggle('hidden', activeWorkoutSubtab !== 'today');
      if (pJournal) pJournal.classList.toggle('hidden', activeWorkoutSubtab !== 'journal');
      if (pDynamics) pDynamics.classList.toggle('hidden', activeWorkoutSubtab !== 'dynamics');

      if (activeWorkoutSubtab === 'journal') {
        if (currentAnalyticsPayload) renderWorkoutJournal(currentAnalyticsPayload);
        if (isLoggedIn()) loadAnalytics({ source: 'workout_subtab_journal' });
      } else if (activeWorkoutSubtab === 'dynamics') {
        if (currentAnalyticsPayload) renderAnalyticsExerciseCharts(currentAnalyticsPayload);
        if (isLoggedIn()) loadAnalytics({ source: 'workout_subtab_dynamics' });
        requestAnimationFrame(() => redrawAnalyticsCharts());
      }
    }

    let activeMeasSubtab = 'new';

    function setMeasSubtab(subtabName) {
      if (subtabName === 'history') activeMeasSubtab = 'history';
      else if (subtabName === 'charts') activeMeasSubtab = 'charts';
      else activeMeasSubtab = 'new';

      const bNew = document.getElementById('btnMeasSubtabNew');
      const bHist = document.getElementById('btnMeasSubtabHistory');
      const bCharts = document.getElementById('btnMeasSubtabCharts');

      const pNew = document.getElementById('measSubtabNew');
      const pHist = document.getElementById('measSubtabHistory');
      const pCharts = document.getElementById('measSubtabCharts');

      if (bNew) {
        bNew.classList.toggle('active', activeMeasSubtab === 'new');
        bNew.setAttribute('aria-selected', String(activeMeasSubtab === 'new'));
      }
      if (bHist) {
        bHist.classList.toggle('active', activeMeasSubtab === 'history');
        bHist.setAttribute('aria-selected', String(activeMeasSubtab === 'history'));
      }
      if (bCharts) {
        bCharts.classList.toggle('active', activeMeasSubtab === 'charts');
        bCharts.setAttribute('aria-selected', String(activeMeasSubtab === 'charts'));
      }

      if (pNew) pNew.classList.toggle('hidden', activeMeasSubtab !== 'new');
      if (pHist) pHist.classList.toggle('hidden', activeMeasSubtab !== 'history');
      if (pCharts) pCharts.classList.toggle('hidden', activeMeasSubtab !== 'charts');

      if (activeMeasSubtab === 'charts') {
        renderMeasurementDynamicsCharts((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []));
        if ((!Array.isArray((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : [])) || (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []).length === 0) && isLoggedIn()) {
          loadMeasurements();
        }
      }
    }

    function parseMeasurementDateObj(dateStr) {
      const s = String(dateStr || '').trim();
      if (!s) return null;
      const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
      if (mRu) {
        const d = Number(mRu[1]);
        const m = Number(mRu[2]);
        const y = Number(mRu[3]);
        const dt = new Date(y, m - 1, d);
        if (dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d) return dt;
        return null;
      }
      const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        const y = Number(isoMatch[1]);
        const m = Number(isoMatch[2]);
        const d = Number(isoMatch[3]);
        const dt = new Date(y, m - 1, d);
        if (dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d) return dt;
        return null;
      }
      return null;
    }

    function computeRowBodyFatFallback(row) {
      const sheetPct = getSheetBodyFatFromRow(row);
      if (sheetPct !== null && Number.isFinite(sheetPct)) return sheetPct;

      const gender = getUserGenderKey();
      const age = getUserAgeYears();
      const fChest = toFiniteNumOrNull(row['складка на груди']);
      const fAbd = toFiniteNumOrNull(row['складка на животе']);
      const fThigh = toFiniteNumOrNull(row['складка на бедре']);
      const fTri = toFiniteNumOrNull(row['складка на трицепсе']);
      const fSup = toFiniteNumOrNull(row['складка на подвздошной']);

      if (gender === 'male' && fChest !== null && fAbd !== null && fThigh !== null && (fChest + fAbd + fThigh) > 0) {
        const s = fChest + fAbd + fThigh;
        const bodyDensity = 1.10938 - (0.0008267 * s) + (0.0000016 * s * s) - (0.0002574 * age);
        if (bodyDensity > 0.5) {
          return Math.max(2, Math.min(60, Number(((495 / bodyDensity) - 450).toFixed(1))));
        }
      }
      if (gender === 'female' && fTri !== null && fSup !== null && fThigh !== null && (fTri + fSup + fThigh) > 0) {
        const s = fTri + fSup + fThigh;
        const bodyDensity = 1.0994921 - (0.0009929 * s) + (0.0000023 * s * s) - (0.0001392 * age);
        if (bodyDensity > 0.5) {
          return Math.max(5, Math.min(65, Number(((495 / bodyDensity) - 450).toFixed(1))));
        }
      }
      const folds = [fChest, fAbd, fThigh, fTri, fSup].filter(v => v !== null && v > 0);
      if (folds.length >= 2) {
        const sumF = folds.reduce((a, b) => a + b, 0);
        const avgF = sumF / folds.length;
        return Math.max(3, Math.min(55, Number((avgF * 0.92 + (gender === 'female' ? 4.2 : 1.5)).toFixed(1))));
      }
      return null;
    }

    
    const ALL_MEASUREMENT_PARAM_CATALOG = [
      { key: 'weight', label: 'Вес', unit: 'кг', color: '#38bdf8', extractor: r => toFiniteNumOrNull(r['вес']) },
      { key: 'bodyfat', label: '% жира', unit: '%', color: '#f59e0b', extractor: r => computeRowBodyFatFallback(r) },
      { key: 'height', label: 'Рост', unit: 'см', color: '#60a5fa', extractor: r => toFiniteNumOrNull(r['Рост'] ?? r['рост']) },
      { key: 'waist', label: 'Талия', unit: 'см', color: '#38bdf8', extractor: r => toFiniteNumOrNull(r['обхват талии по пупку']) },
      { key: 'chest', label: 'Грудь', unit: 'см', color: '#22c55e', extractor: r => toFiniteNumOrNull(r['обхват груди']) },
      { key: 'hips', label: 'Таз', unit: 'см', color: '#f59e0b', extractor: r => toFiniteNumOrNull(r['обхват таза']) },
      { key: 'thigh', label: 'Бедро', unit: 'см', color: '#a855f7', extractor: r => toFiniteNumOrNull(r['обхват бедра']) },
      { key: 'bicep', label: 'Плечо (бицепс)', unit: 'см', color: '#f43f5e', extractor: r => toFiniteNumOrNull(r['обхват плеча (бицепс)']) },
      { key: 'neck', label: 'Шея', unit: 'см', color: '#14b8a6', extractor: r => toFiniteNumOrNull(r['обхват шеи']) },
      { key: 'foldAbdomen', label: 'Складка живот', unit: 'мм', color: '#38bdf8', extractor: r => toFiniteNumOrNull(r['складка на животе']) },
      { key: 'foldSuprailiac', label: 'Складка подвздошная', unit: 'мм', color: '#f59e0b', extractor: r => toFiniteNumOrNull(r['складка на подвздошной']) },
      { key: 'foldChest', label: 'Складка грудь', unit: 'мм', color: '#22c55e', extractor: r => toFiniteNumOrNull(r['складка на груди']) },
      { key: 'foldThigh', label: 'Складка бедро', unit: 'мм', color: '#a855f7', extractor: r => toFiniteNumOrNull(r['складка на бедре']) },
      { key: 'foldTricep', label: 'Складка трицепс', unit: 'мм', color: '#f43f5e', extractor: r => toFiniteNumOrNull(r['складка на трицепсе']) }
    ];

    function getMeasurementChartExtraSeriesState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementChartSeries);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        const extra = parsed && parsed.__extra;
        return (extra && typeof extra === 'object') ? extra : {};
      } catch (_) {
        return {};
      }
    }

    function setMeasurementChartExtraSeries(chartId, keysList) {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementChartSeries);
        const parsed = raw ? JSON.parse(raw) : {};
        const st = (parsed && typeof parsed === 'object') ? parsed : {};
        if (!st.__extra || typeof st.__extra !== 'object') st.__extra = {};
        st.__extra[chartId] = Array.from(new Set(keysList || []));
        localStorage.setItem(STORAGE_KEYS.measurementChartSeries, JSON.stringify(st));
      } catch (_) {}
    }

    function buildSeriesFromCatalogItem(rows, item) {
      const values = rows.map(r => item.extractor(r));
      if (!values.some(v => v !== null && Number.isFinite(v))) return null;
      return {
        key: item.key,
        label: item.label,
        color: item.color,
        unit: item.unit,
        values
      };
    }

    function buildMeasurementChartDefinitions(sortedRows) {
      const labels = sortedRows.map((r, i) => String(r['дата'] || `#${i + 1}`).trim());

      const extractSeries = (getter, label, color, unit) => {
        const values = sortedRows.map(r => {
          const v = getter(r);
          return (v !== null && Number.isFinite(v)) ? v : null;
        });
        const hasAny = values.some(v => v !== null);
        return hasAny ? { label, color, unit, values } : null;
      };

      const defs = [];

      const weightS = extractSeries(r => toFiniteNumOrNull(r['вес']), 'Вес', '#38bdf8', 'кг');
      if (weightS) {
        defs.push({
          id: 'weight',
          title: 'Динамика веса тела',
          unit: 'кг',
          labels,
          series: [weightS]
        });
      }

      const fatS = extractSeries(r => computeRowBodyFatFallback(r), '% жира', '#f59e0b', '%');
      if (fatS) {
        defs.push({
          id: 'bodyfat',
          title: 'Динамика процента жира',
          unit: '%',
          labels,
          series: [fatS]
        });
      }

      const foldSeries = [
        extractSeries(r => toFiniteNumOrNull(r['складка на животе']), 'Складка живот', '#38bdf8', 'мм'),
        extractSeries(r => toFiniteNumOrNull(r['складка на подвздошной']), 'Складка подвздошная', '#f59e0b', 'мм'),
        extractSeries(r => toFiniteNumOrNull(r['складка на груди']), 'Грудь', '#22c55e', 'мм'),
        extractSeries(r => toFiniteNumOrNull(r['складка на бедре']), 'Бедро', '#a855f7', 'мм'),
        extractSeries(r => toFiniteNumOrNull(r['складка на трицепсе']), 'Трицепс', '#f43f5e', 'мм')
      ].filter(Boolean);
      if (foldSeries.length > 0) {
        defs.push({
          id: 'folds',
          title: 'Динамика кожных складок',
          unit: 'мм',
          labels,
          series: foldSeries
        });
      }

      const girthSeries = [
        extractSeries(r => toFiniteNumOrNull(r['обхват талии по пупку']), 'Талия', '#38bdf8', 'см'),
        extractSeries(r => toFiniteNumOrNull(r['обхват груди']), 'Грудь', '#22c55e', 'см'),
        extractSeries(r => toFiniteNumOrNull(r['обхват таза']), 'Таз', '#f59e0b', 'см'),
        extractSeries(r => toFiniteNumOrNull(r['обхват бедра']), 'Бедро', '#a855f7', 'см'),
        extractSeries(r => toFiniteNumOrNull(r['обхват плеча (бицепс)']), 'Плечо (бицепс)', '#f43f5e', 'см'),
        extractSeries(r => toFiniteNumOrNull(r['обхват шеи']), 'Шея', '#14b8a6', 'см')
      ].filter(Boolean);
      if (girthSeries.length > 0) {
        defs.push({
          id: 'girths',
          title: 'Динамика обхватов',
          unit: 'см',
          labels,
          series: girthSeries
        });
      }

      return defs;
    }

    function drawMeasurementSeriesCanvas(inst) {
      const canvas = document.getElementById(`measChartCanvas_${inst.idx}`);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width || (canvas.parentElement ? canvas.parentElement.clientWidth - 12 : 320)));
      const height = 205;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const labels = inst.labels || [];
      const seriesList = inst.series || [];
      const allVals = [];
      seriesList.forEach(s => {
        (s.values || []).forEach(v => {
          if (v !== null && Number.isFinite(v)) allVals.push(v);
        });
      });

      if (!labels.length || !allVals.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Недостаточно данных для построения графика', width / 2, height / 2);
        ctx.restore();
        return;
      }

      const padLeft = 42;
      const padRight = 12;
      const padTop = 14;
      const padBottom = 26;
      const plotW = Math.max(40, width - padLeft - padRight);
      const plotH = Math.max(40, height - padTop - padBottom);

      let minV = Math.min(...allVals);
      let maxV = Math.max(...allVals);
      if (minV === maxV) {
        const delta = Math.max(1, Math.abs(minV) * 0.1);
        minV = Math.max(0, minV - delta);
        maxV = maxV + delta;
      } else {
        const span = maxV - minV;
        minV = Math.max(0, minV - span * 0.1);
        maxV = maxV + span * 0.1;
      }

      const yTicks = 4;
      ctx.font = '10px sans-serif';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= yTicks; t++) {
        const ratio = t / yTicks;
        const yVal = maxV - ratio * (maxV - minV);
        const y = padTop + ratio * plotH;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        const formattedTick = Number.isInteger(yVal) ? String(yVal) : yVal.toFixed(1).replace('.', ',');
        ctx.fillText(formattedTick, padLeft - 6, y);
      }

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(inst.unit || '', 4, padTop - 4);

      const n = labels.length;
      const xAt = (i) => (n <= 1) ? (padLeft + plotW * 0.5) : (padLeft + (i / (n - 1)) * plotW);
      const yAt = (v) => padTop + ((maxV - v) / (maxV - minV)) * plotH;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.textBaseline = 'top';
      const labelStep = Math.max(1, Math.ceil(n / 5));
      for (let i = 0; i < n; i += labelStep) {
        const x = xAt(i);
        ctx.textAlign = i === 0 ? 'left' : (i >= n - 1 ? 'right' : 'center');
        const shortLbl = String(labels[i] || '').replace(/\.20\d\d$/, '');
        ctx.fillText(shortLbl, x, padTop + plotH + 6);
      }
      if (n > 1 && ((n - 1) % labelStep !== 0)) {
        const xLast = xAt(n - 1);
        ctx.textAlign = 'right';
        ctx.fillText(String(labels[n - 1] || '').replace(/\.20\d\d$/, ''), xLast, padTop + plotH + 6);
      }

      seriesList.forEach(s => {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        s.values.forEach((v, i) => {
          if (v === null || !Number.isFinite(v)) {
            started = false;
            return;
          }
          const x = xAt(i);
          const y = yAt(v);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.stroke();

        s.values.forEach((v, i) => {
          if (v === null || !Number.isFinite(v)) return;
          const x = xAt(i);
          const y = yAt(v);
          ctx.fillStyle = (i === inst.activeIndex) ? '#ffffff' : s.color;
          ctx.beginPath();
          ctx.arc(x, y, (i === inst.activeIndex) ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          if (i === inst.activeIndex) {
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });
      });

      const actIdx = Math.max(0, Math.min(n - 1, inst.activeIndex ?? (n - 1)));
      const actX = xAt(actIdx);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(actX, padTop);
      ctx.lineTo(actX, padTop + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    function updateMeasurementChartSelection(inst, index) {
      const n = (inst.labels || []).length;
      if (!n) return;
      inst.activeIndex = Math.max(0, Math.min(n - 1, index));
      drawMeasurementSeriesCanvas(inst);

      const pill = document.getElementById(`measChartPill_${inst.idx}`);
      const summaryEl = document.getElementById(`measChartSummary_${inst.idx}`);
      if (pill) {
        pill.textContent = inst.labels[inst.activeIndex] || '—';
      }
      if (summaryEl) {
        const parts = (inst.series || []).map(s => {
          const val = s.values[inst.activeIndex];
          const valTxt = (val !== null && Number.isFinite(val))
            ? `${Number.isInteger(val) ? val : val.toFixed(1).replace('.', ',')} ${s.unit || ''}`.trim()
            : '—';
          return `<span class="meas-chart-series-item"><span class="meas-series-dot" style="background:${s.color}"></span><span>${escapeHtml(s.label)}: <strong style="color:var(--text)">${escapeHtml(valTxt)}</strong></span></span>`;
        });
        summaryEl.innerHTML = parts.join('');
      }
    }

    
    function getMeasurementChartSeriesState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementChartSeries);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object') ? parsed : {};
      } catch (_) {
        return {};
      }
    }

    function saveMeasurementChartSeriesState(mapObj) {
      try {
        localStorage.setItem(STORAGE_KEYS.measurementChartSeries, JSON.stringify(mapObj));
      } catch (_) {}
    }

    function isMeasurementSeriesVisible(chartId, seriesLabel) {
      const st = getMeasurementChartSeriesState();
      const chartMap = st[chartId];
      if (!chartMap || typeof chartMap !== 'object') return true;
      return chartMap[seriesLabel] !== false;
    }

    function setMeasurementSeriesVisible(chartId, seriesLabel, visible) {
      const st = getMeasurementChartSeriesState();
      if (!st[chartId] || typeof st[chartId] !== 'object') st[chartId] = {};
      st[chartId][seriesLabel] = Boolean(visible);
      saveMeasurementChartSeriesState(st);
    }

    
    let activeMeasChartCfgInst = null;

    function openMeasurementChartCfgModal(inst) {
      if (!inst) return;
      activeMeasChartCfgInst = inst;
      const titleEl = document.getElementById('measChartCfgModalTitle');
      if (titleEl) titleEl.textContent = `Настройка: ${inst.title || 'График'}`;

      const listEl = document.getElementById('measChartCfgList');
      if (!listEl) return;
      listEl.innerHTML = '';

      const existingKeys = new Set((inst.allSeries || []).map(s => s.key || s.label));
      const existingLabels = new Set((inst.allSeries || []).map(s => s.label));
      const combinedItems = (inst.allSeries || []).slice();

      ALL_MEASUREMENT_PARAM_CATALOG.forEach(cat => {
        if (existingKeys.has(cat.key) || existingLabels.has(cat.label)) return;
        const hasData = (inst.catalogRows || []).some(r => {
          const v = cat.extractor(r);
          return v !== null && Number.isFinite(v);
        });
        if (!hasData) return;
        const built = buildSeriesFromCatalogItem(inst.catalogRows || [], cat);
        if (built) {
          existingKeys.add(built.key);
          combinedItems.push(Object.assign({}, built, { isExtra: true }));
        }
      });

      combinedItems.forEach(item => {
        const row = document.createElement('div');
        row.className = 'user-data-row';

        const box = document.createElement('div');
        box.className = 'profile-age-value';
        box.style.height = '42px';
        box.style.minHeight = '42px';
        box.style.maxHeight = '42px';
        box.style.justifyContent = 'flex-start';
        box.style.gap = '10px';

        const dot = document.createElement('span');
        dot.className = 'meas-series-dot';
        dot.style.background = item.color;
        dot.style.flex = '0 0 auto';

        const lbl = document.createElement('span');
        lbl.textContent = `${item.label} (${item.unit || inst.unit || ''})`;

        box.appendChild(dot);
        box.appendChild(lbl);

        const toggleLbl = document.createElement('label');
        toggleLbl.className = 'user-data-toggle';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.dataset.seriesKey = item.key || item.label;
        cb.dataset.seriesLabel = item.label;
        cb.dataset.isExtra = item.isExtra ? '1' : '0';
        const isCurrentlyOnChart = (inst.allSeries || []).some(s => (s.key || s.label) === (item.key || item.label));
        cb.checked = isCurrentlyOnChart && isMeasurementSeriesVisible(inst.id, item.label);

        toggleLbl.appendChild(cb);
        row.appendChild(box);
        row.appendChild(toggleLbl);
        listEl.appendChild(row);
      });

      const btnDel = document.getElementById('btnMeasChartCfgDelete');
      if (btnDel) {
        btnDel.textContent = 'Удалить график';
        btnDel.style.display = '';
      }

      if (typeof openModal === 'function') openModal('measChartCfgModal');
    }

    (function initMeasChartCfgModalHandlers() {
      const btnAll = document.getElementById('btnMeasChartCfgAll');
      if (btnAll) {
        btnAll.addEventListener('click', () => {
          document.querySelectorAll('#measChartCfgList input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
          });
        });
      }
      const btnClear = document.getElementById('btnMeasChartCfgClear');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          document.querySelectorAll('#measChartCfgList input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
          });
        });
      }
      const btnDelete = document.getElementById('btnMeasChartCfgDelete');
      if (btnDelete) {
        btnDelete.addEventListener('click', () => {
          const inst = activeMeasChartCfgInst;
          if (!inst) return;
          if (inst.isCustom) {
            const current = getCustomMeasurementChartsState();
            const next = current.filter(c => c.id !== inst.id);
            saveCustomMeasurementChartsState(next);
            if (typeof logMsg === 'function') logMsg(`График «${inst.title || inst.id}» удалён.`);
          } else {
            try {
              const raw = localStorage.getItem(STORAGE_KEYS.measurementChartSeries);
              const parsed = raw ? JSON.parse(raw) : {};
              const st = (parsed && typeof parsed === 'object') ? parsed : {};
              if (!st.__hiddenCharts || typeof st.__hiddenCharts !== 'object') st.__hiddenCharts = {};
              st.__hiddenCharts[inst.id] = true;
              localStorage.setItem(STORAGE_KEYS.measurementChartSeries, JSON.stringify(st));
              if (typeof logMsg === 'function') logMsg(`График «${inst.title || inst.id}» скрыт.`);
            } catch (_) {}
          }
          activeMeasChartCfgInst = null;
          if (typeof closeModal === 'function') closeModal('measChartCfgModal');
          if (typeof renderMeasurementDynamicsCharts === 'function') {
            renderMeasurementDynamicsCharts(window.__LAST_MEASUREMENT_ROWS__ || []);
          }
        });
      }
      const btnSave = document.getElementById('btnMeasChartCfgSave');
      if (btnSave) {
        btnSave.addEventListener('click', () => {
          const inst = activeMeasChartCfgInst;
          if (!inst) return;
          const checkboxes = Array.from(document.querySelectorAll('#measChartCfgList input[type="checkbox"]'));
          const checked = checkboxes.filter(cb => cb.checked);
          if (checked.length === 0) {
            if (typeof logMsg === 'function') logMsg('Выберите хотя бы один параметр для графика.');
            return;
          }

          const extraMap = getMeasurementChartExtraSeriesState();
          const nextExtraKeys = [];
          const nextAllSeries = [];
          const existingMap = new Map((inst.allSeries || []).map(s => [s.key || s.label, s]));

          checkboxes.forEach(cb => {
            const key = cb.dataset.seriesKey;
            const label = cb.dataset.seriesLabel;
            const isExtra = cb.dataset.isExtra === '1';
            if (cb.checked) {
              let sObj = existingMap.get(key);
              if (!sObj) {
                const cat = ALL_MEASUREMENT_PARAM_CATALOG.find(c => c.key === key);
                if (cat) sObj = buildSeriesFromCatalogItem(inst.catalogRows || [], cat);
              }
              if (sObj) {
                nextAllSeries.push(sObj);
                const wasDefault = (inst.allSeries || []).some(orig => (orig.key || orig.label) === key && !orig.isExtra);
                if (isExtra || (!wasDefault && key !== inst.id)) {
                  const defaultKeysForChart = {
                    weight: ['weight'],
                    bodyfat: ['bodyfat'],
                    folds: ['foldAbdomen', 'foldSuprailiac', 'foldChest', 'foldThigh', 'foldTricep'],
                    girths: ['waist', 'chest', 'hips', 'thigh', 'bicep', 'neck']
                  }[inst.id] || [];
                  if (!defaultKeysForChart.includes(key)) nextExtraKeys.push(key);
                }
              }
              setMeasurementSeriesVisible(inst.id, label, true);
            } else {
              setMeasurementSeriesVisible(inst.id, label, false);
            }
          });

          extraMap[inst.id] = nextExtraKeys;
          setMeasurementChartExtraSeries(inst.id, nextExtraKeys);
          inst.allSeries = nextAllSeries;
          inst.series = nextAllSeries.filter(s => isMeasurementSeriesVisible(inst.id, s.label));
          if (!inst.series.length && nextAllSeries.length) {
            inst.series = [nextAllSeries[0]];
            setMeasurementSeriesVisible(inst.id, nextAllSeries[0].label, true);
          }

          updateMeasurementChartSelection(inst, inst.activeIndex);
          if (typeof closeModal === 'function') closeModal('measChartCfgModal');
        });
      }
    })();

    
    function getCustomMeasurementChartsState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementCustomCharts);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(c => c && typeof c === 'object' && Array.isArray(c.keys) && c.keys.length > 0);
      } catch (_) {
        return [];
      }
    }

    function saveCustomMeasurementChartsState(list) {
      try {
        localStorage.setItem(STORAGE_KEYS.measurementCustomCharts, JSON.stringify(Array.isArray(list) ? list : []));
      } catch (_) {}
    }

    function openAddMeasurementChartModal() {
      const titleInp = document.getElementById('newMeasChartTitleInput');
      if (titleInp) titleInp.value = '';
      const listEl = document.getElementById('addMeasChartParamsList');
      if (!listEl) return;
      listEl.innerHTML = '';

      const rows = (window.__LAST_MEASUREMENT_ROWS__ || []);
      ALL_MEASUREMENT_PARAM_CATALOG.forEach((cat, idx) => {
        const row = document.createElement('div');
        row.className = 'user-data-row';

        const box = document.createElement('div');
        box.className = 'profile-age-value';
        box.style.height = '42px';
        box.style.minHeight = '42px';
        box.style.maxHeight = '42px';
        box.style.justifyContent = 'flex-start';
        box.style.gap = '10px';

        const dot = document.createElement('span');
        dot.className = 'meas-series-dot';
        dot.style.background = cat.color;
        dot.style.flex = '0 0 auto';

        const hasData = rows.some(r => {
          const v = cat.extractor(r);
          return v !== null && Number.isFinite(v);
        });

        const lbl = document.createElement('span');
        lbl.textContent = hasData ? `${cat.label} (${cat.unit})` : `${cat.label} (${cat.unit}) — нет данных`;
        if (!hasData) lbl.style.opacity = '0.6';

        box.appendChild(dot);
        box.appendChild(lbl);

        const toggleLbl = document.createElement('label');
        toggleLbl.className = 'user-data-toggle';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.dataset.paramKey = cat.key;
        cb.checked = idx === 0 && hasData;

        toggleLbl.appendChild(cb);
        row.appendChild(box);
        row.appendChild(toggleLbl);
        listEl.appendChild(row);
      });

      if (typeof openModal === 'function') openModal('addMeasChartModal');
    }

    (function initAddMeasChartModalHandlers() {
      const btnCreate = document.getElementById('btnCreateMeasChart');
      if (!btnCreate) return;
      btnCreate.addEventListener('click', () => {
        const titleInp = document.getElementById('newMeasChartTitleInput');
        const checkedKeys = Array.from(document.querySelectorAll('#addMeasChartParamsList input[type="checkbox"]'))
          .filter(cb => cb.checked)
          .map(cb => cb.dataset.paramKey)
          .filter(Boolean);

        if (!checkedKeys.length) {
          if (typeof logMsg === 'function') logMsg('Выберите хотя бы один параметр для нового графика.');
          return;
        }

        const customTitle = (titleInp && titleInp.value ? titleInp.value.trim() : '')
          || checkedKeys.map(k => {
              const item = ALL_MEASUREMENT_PARAM_CATALOG.find(c => c.key === k);
              return item ? item.label : k;
            }).slice(0, 3).join(', ');

        const current = getCustomMeasurementChartsState();
        const nextId = `custom_${Date.now()}`;
        current.push({
          id: nextId,
          title: customTitle,
          keys: checkedKeys
        });
        saveCustomMeasurementChartsState(current);

        if (typeof closeModal === 'function') closeModal('addMeasChartModal');
        if (typeof renderMeasurementDynamicsCharts === 'function') {
          renderMeasurementDynamicsCharts(window.__LAST_MEASUREMENT_ROWS__ || []);
        }
        if (typeof logMsg === 'function') logMsg(`Добавлен график: ${customTitle}`);
      });
    })();

    function renderMeasurementDynamicsCharts(rows) {
      const area = document.getElementById('measurementsChartsArea');
      const badge = document.getElementById('measChartsCountBadge');
      const list = Array.isArray(rows) ? rows.slice() : [];
      window.__LAST_MEASUREMENT_ROWS__ = list;

      list.sort((a, b) => {
        const da = parseMeasurementDateObj(a['дата']);
        const db = parseMeasurementDateObj(b['дата']);
        if (da && db) return da.getTime() - db.getTime();
        if (da) return -1;
        if (db) return 1;
        return 0;
      });

      if (badge) badge.textContent = `Замеров: ${list.length}`;
      if (!area) return;

      const bindAddChartBtn = () => {
        const btnAddChart = document.getElementById('btnOpenAddMeasChartModal');
        if (btnAddChart) {
          btnAddChart.addEventListener('click', () => openAddMeasurementChartModal());
        }
      };
      if (!list.length) {
        area.innerHTML = '<div class="meta-line">Нет записей замеров для построения графиков.</div>' + '<div style="margin-top: 12px;"><button id="btnOpenAddMeasChartModal" type="button" class="secondary" style="width: 100%; padding: 12px 14px; border-style: dashed;">добавить новый график</button></div>';
        measurementChartInstances = [];
        return;
      }

      let hiddenChartsMap = {};
      try {
        const rawH = localStorage.getItem(STORAGE_KEYS.measurementChartSeries);
        const parsedH = rawH ? JSON.parse(rawH) : {};
        if (parsedH && parsedH.__hiddenCharts && typeof parsedH.__hiddenCharts === 'object') {
          hiddenChartsMap = parsedH.__hiddenCharts;
        }
      } catch (_) {}

      const defs = buildMeasurementChartDefinitions(list).filter(def => !hiddenChartsMap[def.id]).map(def => {
        const extraMap = getMeasurementChartExtraSeriesState();
        const extraKeys = Array.isArray(extraMap[def.id]) ? extraMap[def.id] : [];
        const existingKeys = new Set((def.series || []).map(s => s.key || s.label));
        const extraSeries = [];
        extraKeys.forEach(k => {
          if (existingKeys.has(k)) return;
          const catItem = ALL_MEASUREMENT_PARAM_CATALOG.find(c => c.key === k);
          if (!catItem) return;
          const s = buildSeriesFromCatalogItem(list, catItem);
          if (s) {
            existingKeys.add(s.key);
            extraSeries.push(s);
          }
        });
        return Object.assign({}, def, {
          series: (def.series || []).concat(extraSeries),
          catalogRows: list
        });
      });

      const chartLabels = (defs[0] && Array.isArray(defs[0].labels))
        ? defs[0].labels.slice()
        : list.map((r, i) => formatMeasurementDateLabel(r['дата']) || `#${i + 1}`);

      const customDefs = getCustomMeasurementChartsState();
      customDefs.forEach(cfg => {
        const seriesList = [];
        const existingKeys = new Set();
        (cfg.keys || []).forEach(k => {
          if (existingKeys.has(k)) return;
          const cat = ALL_MEASUREMENT_PARAM_CATALOG.find(c => c.key === k);
          if (!cat) return;
          const s = buildSeriesFromCatalogItem(list, cat);
          if (s) {
            existingKeys.add(k);
            seriesList.push(s);
          }
        });
        if (!seriesList.length) return;
        const unit = seriesList[0].unit || '';
        const extraMap = getMeasurementChartExtraSeriesState();
        const extraKeys = Array.isArray(extraMap[cfg.id]) ? extraMap[cfg.id] : [];
        const extraSeries = [];
        extraKeys.forEach(k => {
          if (existingKeys.has(k)) return;
          const cat = ALL_MEASUREMENT_PARAM_CATALOG.find(c => c.key === k);
          if (!cat) return;
          const s = buildSeriesFromCatalogItem(list, cat);
          if (s) {
            existingKeys.add(k);
            extraSeries.push(s);
          }
        });
        defs.push({
          id: cfg.id,
          title: cfg.title || 'Пользовательский график',
          unit,
          labels: chartLabels,
          series: seriesList.concat(extraSeries),
          catalogRows: list,
          isCustom: true
        });
      });
      if (!defs.length) {
        area.innerHTML = '<div class="meta-line">В записях замеров пока нет числовых значений для графиков.</div>' + '<div style="margin-top: 12px;"><button id="btnOpenAddMeasChartModal" type="button" class="secondary" style="width: 100%; padding: 12px 14px; border-style: dashed;">добавить новый график</button></div>';
        measurementChartInstances = [];
        bindAddChartBtn();
        return;
      }

      area.innerHTML = defs.map((def, idx) => `
        <div class="ex-chart-card" style="position: relative;">
          <div class="ex-chart-head" style="justify-content: space-between; align-items: center;">
            <div class="ex-chart-title-wrap">
              <h3 class="ex-chart-title">${escapeHtml(def.title)}</h3>
              <span id="measChartPill_${idx}" class="ex-chart-date-pill">—</span>
            </div>
            <button
              type="button"
              class="meas-chart-cfg-btn"
              data-chart-idx="${idx}"
              title="Настроить параметры графика"
              aria-label="Настроить параметры графика"
            ><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg></button>
          </div>
          <div class="ex-chart-canvas-wrap">
            <canvas id="measChartCanvas_${idx}" class="ex-chart-canvas"></canvas>
          </div>
          <div id="measChartSummary_${idx}" class="meas-chart-series-list"></div>
        </div>
      `).join('') + `
        <div style="margin-top: 12px;">
          <button id="btnOpenAddMeasChartModal" type="button" class="secondary" style="width: 100%; padding: 12px 14px; border-style: dashed;">добавить новый график</button>
        </div>
      `;

      bindAddChartBtn();

      measurementChartInstances = defs.map((def, idx) => {
        const inst = {
          idx,
          id: def.id,
          title: def.title,
          unit: def.unit,
          isCustom: Boolean(def.isCustom),
          labels: def.labels,
          allSeries: def.series,
          catalogRows: def.catalogRows || [],
          series: def.series.filter(s => isMeasurementSeriesVisible(def.id, s.label)),
          activeIndex: def.labels.length - 1
        };

        const cfgBtn = area.querySelector(`.meas-chart-cfg-btn[data-chart-idx="${idx}"]`);
        if (cfgBtn) {
          cfgBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openMeasurementChartCfgModal(inst);
          });
        }

        const canvas = document.getElementById(`measChartCanvas_${idx}`);
        if (canvas) {
          const pickPoint = (clientX) => {
            const n = inst.labels.length;
            if (!n) return;
            const rect = canvas.getBoundingClientRect();
            const padLeft = 42;
            const padRight = 12;
            const plotW = Math.max(40, rect.width - padLeft - padRight);
            const relX = clientX - rect.left - padLeft;
            const ratio = Math.max(0, Math.min(1, relX / plotW));
            const picked = Math.round(ratio * (n - 1));
            updateMeasurementChartSelection(inst, picked);
          };

          canvas.addEventListener('pointerdown', (e) => pickPoint(e.clientX));
          canvas.addEventListener('pointermove', (e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') {
              pickPoint(e.clientX);
            }
          });
        }

        updateMeasurementChartSelection(inst, inst.activeIndex);
        return inst;
      });
    }

    function renderAnalytics(data) {
      currentAnalyticsPayload = data || {};
      const metrics = computeSplitProgressMetrics(currentAnalyticsPayload);
      document.getElementById('kpiSessions').textContent = metrics.sessionsLabel;
      document.getElementById('kpiEntries').textContent = metrics.remainingLabel;
      document.getElementById('kpiVolume').textContent = metrics.completionLabel;

      renderAnalyticsExerciseCharts(currentAnalyticsPayload);
      renderWorkoutJournal(currentAnalyticsPayload);
      if (activeAnalyticsSubtab === 'measurements') {
        renderMeasurementDynamicsCharts((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []));
      }
    }

    async function loadProfile() {
      if (!isLoggedIn()) {
        logMsg('Вход не выполнен — загрузка профиля пропущена.');
        return;
      }
      const reqGen = state.authGeneration;
      setRefreshButtonBusy('btnLoadProfile', true);
      try {
        const res = await callApi('getProfile');
        try { localStorage.setItem(STORAGE_KEYS.profileCache, JSON.stringify(res)); } catch (_) {}
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        const p = res.profile || {};
        if (p['Имя пользователя']) {
          state.username = String(p['Имя пользователя']).trim();
          syncProfileUsernameField();
        }
        setProfileLockedMetricDisplay('profHeight', p['Рост'] || p['рост'] || '', 'см');
        setProfileLockedMetricDisplay('profWeight', p['Вес'] || p['вес'] || '', 'кг');
        setProfileGenderValue(p['пол'] || p['Пол'] || '');
        setProfileBirthDateValue(formatBirthDateFromSheet(p['дата рождения'] || p['Дата рождения'] || ''));
        document.getElementById('profNotes').value = p['notes'] || '';
        if (typeof applyMeasurementsHeightWeightToProfile === 'function') {
          applyMeasurementsHeightWeightToProfile(true);
        }
        if (typeof syncProfileSummaryDisplay === 'function') {
          syncProfileSummaryDisplay();
        }
        if (Object.prototype.hasOwnProperty.call(res, 'strategy')) {
          applyServerStrategyState(res.strategy);
        }
        logMsg('Профиль загружен из таблицы.');
      } catch (err) {
        if (reqGen !== state.authGeneration || !isLoggedIn()) return;
        logMsg('Ошибка загрузки профиля: ' + err.message);
      } finally {
        setRefreshButtonBusy('btnLoadProfile', false);
      }
    }

    async function saveProfile() {
      if (!isLoggedIn()) {
        logMsg('Сначала выполните вход в профиль.');
        return;
      }
      try {
        const profileObj = {
          'Рост': document.getElementById('profHeight').value,
          'Вес': document.getElementById('profWeight').value,
          'пол': document.getElementById('profGender').value,
          'дата рождения': document.getElementById('profBirthDate').value,
          'notes': document.getElementById('profNotes').value
        };
        await callApi('updateProfile', { profile: profileObj });
        logMsg('Профиль сохранён в лист «Пользователь».');
      } catch (err) {
        logMsg('Ошибка сохранения профиля: ' + err.message);
      }
    }

    async function saveStrategy() {
      if (!isLoggedIn()) {
        logMsg('Сначала выполните вход в профиль.');
        return;
      }
      try {
        saveStrategyBuilderState();
        setSyncStatus('Сохранение стратегии...', 'warn');
        logMsg('Отправка стратегии и сплита в таблицу...');
        const rows = buildStrategyRowsForSheet();
        const res = await callApi('saveStrategy', { rows });
        setSyncStatus('Стратегия сохранена', 'ok');
        logMsg(`Стратегия сохранена (${res.savedRows} строк, столбцов факта: ${res.factSetColumns}).`);
      } catch (err) {
        setSyncStatus('Ошибка сохранения стратегии', 'warn');
        logMsg('Ошибка сохранения стратегии: ' + err.message);
      }
    }

    // Удержание 4 секунды для кнопки «Сохранить»
    const saveStrategyBtn = document.getElementById('btnSaveStrategy');
    const saveStrategyProgress = document.getElementById('saveStrategyProgress');
    const saveStrategyLabel = document.getElementById('saveStrategyLabel');

    let holdRafId = null;
    let holdStartTime = 0;
    let holdCompleted = false;

    function resetSaveHold(cancelledByUser = false) {
      if (holdRafId !== null) {
        cancelAnimationFrame(holdRafId);
        holdRafId = null;
      }
      const wasHolding = saveStrategyBtn.classList.contains('holding');
      saveStrategyBtn.classList.remove('holding');
      saveStrategyProgress.style.width = '0%';
      saveStrategyLabel.textContent = 'Сохранить';
      if (wasHolding && !holdCompleted && cancelledByUser) {
        logMsg('Удержание прервано до 4 сек. — сохранение отменено.');
      }
      holdStartTime = 0;
    }

    function stepSaveHold(timestamp) {
      if (!holdStartTime) holdStartTime = timestamp;
      const elapsed = timestamp - holdStartTime;
      const ratio = Math.min(1, elapsed / HOLD_SAVE_DURATION_MS);
      saveStrategyProgress.style.width = `${(ratio * 100).toFixed(1)}%`;
      const remSec = Math.max(0.1, ((HOLD_SAVE_DURATION_MS - elapsed) / 1000)).toFixed(1);
      saveStrategyLabel.textContent = `Удерживайте ${remSec}с`;

      if (ratio >= 1) {
        holdCompleted = true;
        resetSaveHold(false);
        saveStrategy();
        return;
      }
      holdRafId = requestAnimationFrame(stepSaveHold);
    }

    saveStrategyBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      holdCompleted = false;
      holdStartTime = performance.now();
      saveStrategyBtn.classList.add('holding');
      saveStrategyLabel.textContent = 'Удерживайте 4.0с';
      saveStrategyProgress.style.width = '0%';
      logMsg('Начато удержание кнопки «Сохранить» (нужно 4 сек.)...');
      if (holdRafId !== null) cancelAnimationFrame(holdRafId);
      holdRafId = requestAnimationFrame(stepSaveHold);
    });

    ['pointerup', 'pointerleave', 'pointercancel'].forEach(evtName => {
      saveStrategyBtn.addEventListener(evtName, () => {
        if (saveStrategyBtn.classList.contains('holding') && !holdCompleted) {
          resetSaveHold(true);
        }
      });
    });

    saveStrategyBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!holdCompleted) {
        logMsg('Кнопка «Сохранить» срабатывает только при удержании 4 секунды.');
      }
      holdCompleted = false;
    });

    saveStrategyBtn.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !saveStrategyBtn.classList.contains('holding')) {
        e.preventDefault();
        holdCompleted = false;
        holdStartTime = performance.now();
        saveStrategyBtn.classList.add('holding');
        logMsg('Начато удержание кнопки «Сохранить» (нужно 4 сек.)...');
        holdRafId = requestAnimationFrame(stepSaveHold);
      }
    });

    saveStrategyBtn.addEventListener('keyup', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && saveStrategyBtn.classList.contains('holding') && !holdCompleted) {
        resetSaveHold(true);
      }
    });

    document.querySelectorAll('button').forEach(btn => {
      if (btn.id !== 'btnSaveStrategy') {
        bindPressFeedback(btn);
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (backdrop.getAttribute('data-no-backdrop-close') === 'true') return;
        if (e.target === backdrop) {
          backdrop.classList.add('hidden');
        }
      });
    });

    document.getElementById('btnHeaderAuth').addEventListener('click', () => {
      if (isLoggedIn()) {
        saveStrategyBuilderState();
        state.authGeneration += 1;
        state.username = '';
        state.password = '';
        state.token = '';
        state.spreadsheetId = '';
        state.spreadsheetUrl = '';
        saveSession();
        clearProfileFields();
        clearWorkoutAndAnalyticsUi();
        resetStrategyStateToEmpty(false);
        setSyncStatus('Вышли из профиля', '');
        logMsg('Сессия очищена.');
      } else {
        openAuthModal();
      }
    });

    document.getElementById('modalUsernameInput').addEventListener('input', () => setAuthModalError(''));
    document.getElementById('modalPasswordInput').addEventListener('input', () => setAuthModalError(''));

    document.getElementById('btnModalLogin').addEventListener('click', async () => {
      setAuthModalError('');
      const u = document.getElementById('modalUsernameInput').value.trim();
      const p = document.getElementById('modalPasswordInput').value.trim();
      if (!u) {
        const msg = 'Введите имя пользователя (логин).';
        setAuthModalError(msg);
        logMsg(msg);
        document.getElementById('modalUsernameInput').focus();
        return;
      }
      setAuthButtonsLoading(true);
      const reqGen = ++state.authGeneration;
      try {
        const res = await callApi('login', {}, { username: u, password: p, token: '' });
        if (reqGen !== state.authGeneration) return;
        state.apiUrl = WEB_APP_URL;
        state.username = res.user.username;
        state.password = p;
        state.token = res.user.token;
        state.spreadsheetId = res.user.spreadsheetId;
        state.spreadsheetUrl = res.user.spreadsheetUrl;
        saveSession();
        clearProfileFields();
        clearWorkoutAndAnalyticsUi();
        loadStrategyBuilderState();
        if (Object.prototype.hasOwnProperty.call(res, 'strategy')) {
          applyServerStrategyState(res.strategy);
        }
        setAuthModalError('');
        closeModal('authModal');
        setSyncStatus('Авторизован', 'ok');
        logMsg(`Вход выполнен: ${state.username}`);
        await loadNextWorkout();
        await loadProfile();
        await loadAnalytics({ source: 'login' });
      } catch (err) {
        const msg = err && err.message ? err.message : 'Ошибка входа';
        setAuthModalError(msg);
        logMsg('Ошибка входа: ' + msg);
      } finally {
        setAuthButtonsLoading(false);
      }
    });

    document.getElementById('btnModalRegister').addEventListener('click', async () => {
      setAuthModalError('');
      const u = document.getElementById('modalUsernameInput').value.trim();
      const p = document.getElementById('modalPasswordInput').value.trim();
      if (!u) {
        const msg = 'Введите имя пользователя (логин) для регистрации.';
        setAuthModalError(msg);
        logMsg(msg);
        document.getElementById('modalUsernameInput').focus();
        return;
      }
      setAuthButtonsLoading(true);
      const reqGen = ++state.authGeneration;
      try {
        const res = await callApi('createUser', {}, { username: u, password: p, token: '' });
        if (reqGen !== state.authGeneration) return;
        state.apiUrl = WEB_APP_URL;
        state.username = res.user.username;
        state.password = p;
        state.token = res.user.token;
        state.spreadsheetId = res.user.spreadsheetId;
        state.spreadsheetUrl = res.user.spreadsheetUrl;
        saveSession();
        clearProfileFields();
        clearWorkoutAndAnalyticsUi();
        resetStrategyStateToEmpty(true);
        setAuthModalError('');
        closeModal('authModal');
        setSyncStatus('Профиль создан', 'ok');
        logMsg(`Создан профиль ${state.username} и скопирована таблица. Блок «Стратегия и цели» пуст.`);
        await loadNextWorkout();
        await loadProfile();
      } catch (err) {
        const msg = err && err.message ? err.message : 'Ошибка регистрации';
        setAuthModalError(msg);
        logMsg('Ошибка регистрации: ' + msg);
      } finally {
        setAuthButtonsLoading(false);
      }
    });

    function fmtNumRu(val, dec = 1) {
      if (val === null || val === undefined || !Number.isFinite(val)) return '0';
      const factor = Math.pow(10, dec);
      const rounded = Math.round(val * factor) / factor;
      return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
    }

    function buildCompletionCalculationBreakdown(data) {
      const payload = data || {};
      const exercisesList = Array.isArray(payload.exercises) ? payload.exercises : [];
      if (!exercisesList.length) {
        return '<div class="meta-line" style="margin-bottom: 0;">Нет данных упражнений для расчёта. Нажмите «Обновить аналитику».</div>';
      }

      let targetTotalLoad = 0;
      let currentEquivalentLoad = 0;
      const rows = [];

      exercisesList.forEach(ex => {
        const pts = Array.isArray(ex.points) ? ex.points : [];
        const builtPts = buildTrajectoryPoints(pts);

        let targetW = toFiniteNumOrNull(ex.targetWeight);
        let targetSets = toFiniteNumOrNull(ex.targetSets);
        let targetReps = toFiniteNumOrNull(ex.targetReps);
        let targetRir = toFiniteNumOrNull(ex.targetRir) ?? 2;

        if (targetW === null && builtPts.length > 0) {
          for (let i = builtPts.length - 1; i >= 0; i--) {
            if (builtPts[i].planWeight !== null && builtPts[i].planWeight > 0) {
              targetW = builtPts[i].planWeight;
              if (targetSets === null) targetSets = builtPts[i].planSets;
              if (targetReps === null) targetReps = builtPts[i].planReps;
              if (builtPts[i].targetRir !== null) targetRir = builtPts[i].targetRir;
              break;
            }
          }
        }

        let exTargetLoad = 0;
        let baseTargetW = 0;
        const effSets = (targetSets !== null && targetSets > 0) ? targetSets : 3;
        const effReps = (targetReps !== null && targetReps > 0) ? targetReps : 1;

        if (targetW !== null && targetW > 0) {
          const eqTargetW = calcEqWeightEpley(targetW, effReps, effReps, targetRir, 2);
          baseTargetW = (eqTargetW !== null && Number.isFinite(eqTargetW) && eqTargetW > 0) ? eqTargetW : targetW;
          exTargetLoad = baseTargetW * effSets * effReps;
          targetTotalLoad += exTargetLoad;
        }

        let lastFactPt = null;
        for (let i = builtPts.length - 1; i >= 0; i--) {
          if (builtPts[i].hasFact && builtPts[i].factEqWeight !== null && Number.isFinite(builtPts[i].factEqWeight)) {
            lastFactPt = builtPts[i];
            break;
          }
        }

        let exFactLoad = 0;
        let factSummaryText = 'факт: 0 кг';
        if (lastFactPt) {
          const factSetsCount = (Array.isArray(lastFactPt.factSets) && lastFactPt.factSets.length > 0)
            ? lastFactPt.factSets.length
            : ((lastFactPt.planSets && lastFactPt.planSets > 0) ? lastFactPt.planSets : 3);
          const goalRepsForLoad = (targetReps !== null && targetReps > 0)
            ? targetReps
            : ((lastFactPt.planReps !== null && lastFactPt.planReps > 0)
                ? lastFactPt.planReps
                : ((Array.isArray(lastFactPt.factSets) && lastFactPt.factSets.length > 0)
                    ? (lastFactPt.factSets.reduce((a, b) => a + b, 0) / lastFactPt.factSets.length)
                    : 1));
          exFactLoad = lastFactPt.factEqWeight * factSetsCount * goalRepsForLoad;
          currentEquivalentLoad += exFactLoad;
          factSummaryText = `факт экв.: ${fmtNumRu(lastFactPt.factEqWeight)} кг × ${fmtNumRu(factSetsCount, 0)} × ${fmtNumRu(goalRepsForLoad, 0)} = <strong>${fmtNumRu(exFactLoad)} кг</strong>`;
        } else {
          factSummaryText = 'факт: <strong>0 кг</strong> (нет выполненных тренировок)';
        }

        const splitLabel = String(ex.split || '').trim();
        const exTitle = splitLabel ? `${escapeHtml(ex.exercise)} <span style="color: var(--muted);">(${escapeHtml(splitLabel)})</span>` : escapeHtml(ex.exercise);
        rows.push(`
          <div style="padding: 8px 10px; border-radius: 9px; background: var(--surface); border: 1px solid var(--border); margin-bottom: 6px;">
            <div style="font-weight: 700; color: var(--text); margin-bottom: 3px;">${exTitle}</div>
            <div>Цель: ${fmtNumRu(baseTargetW)} кг × ${fmtNumRu(effSets, 0)} × ${fmtNumRu(effReps, 0)} = <strong>${fmtNumRu(exTargetLoad)} кг</strong></div>
            <div>${factSummaryText}</div>
          </div>
        `);
      });

      const pct = targetTotalLoad > 0 ? Math.round((currentEquivalentLoad / targetTotalLoad) * 1000) / 10 : 0;

      return `
        <div style="padding: 9px 11px; border-radius: 9px; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); margin-bottom: 10px; color: var(--text);">
          <div><strong>Суммарная цель сплита (100%):</strong> ${fmtNumRu(targetTotalLoad)} кг</div>
          <div><strong>Суммарный эквивалентный факт:</strong> ${fmtNumRu(currentEquivalentLoad)} кг</div>
          <div style="margin-top: 4px;"><strong>Итог:</strong> ${fmtNumRu(currentEquivalentLoad)} / ${fmtNumRu(targetTotalLoad)} × 100% = <strong style="color: var(--accent);">${fmtNumRu(pct)}%</strong></div>
        </div>
        <div style="max-height: 220px; overflow-y: auto; padding-right: 2px;">
          ${rows.join('')}
        </div>
      `;
    }

    function openCompletionPercentHelpModal() {
      let sourceData = currentAnalyticsPayload;
      if (!sourceData || !Array.isArray(sourceData.exercises) || !sourceData.exercises.length) {
        try {
          const cached = localStorage.getItem(STORAGE_KEYS.analytics);
          if (cached) sourceData = JSON.parse(cached);
        } catch (_) {}
      }
      const detailsBody = document.getElementById('completionCalcDetailsBody');
      if (detailsBody) {
        detailsBody.innerHTML = buildCompletionCalculationBreakdown(sourceData);
      }
      openModal('completionPercentHelpModal');
    }

    document.getElementById('btnCompletionHelp').addEventListener('click', openCompletionPercentHelpModal);
    document.getElementById('btnStrategyHelp').addEventListener('click', () => openModal('strategyHelpModal'));
    document.getElementById('btnConfigureSplitHeaderHelp').addEventListener('click', () => openModal('configureSplitInfoModal'));
    document.getElementById('btnSplitHelp').addEventListener('click', () => openModal('splitHelpModal'));
    document.getElementById('btnDeloadHelp')?.addEventListener('click', () => openModal('deloadHelpModal'));
    document.getElementById('btnSaveStrategyHelp').addEventListener('click', () => openModal('saveStrategyHelpModal'));
    document.getElementById('btnConfigureSplitBottom').addEventListener('click', openConfigureSplitModal);

    const startDateTextEl = document.getElementById('strategyStartDateText');
    const startDatePickerEl = document.getElementById('strategyStartDatePicker');
    const durationMonthsEl = document.getElementById('splitDurationMonthsInput');
    const endDateTextEl = document.getElementById('splitEndDateText');
    const endDatePickerEl = document.getElementById('splitEndDatePicker');

    function recalculateEndDateWhenMonthsChanged() {
      const rawM = durationMonthsEl.value.replace(',', '.').trim();
      if (!rawM) {
        endDateTextEl.value = '';
        return;
      }
      const mNum = Number(rawM);
      if (!isNaN(mNum) && mNum > 0) {
        const endRu = calculateEndDateFromMonths(mNum, startDateTextEl.value.trim());
        endDateTextEl.value = endRu;
        const parsedEnd = parseDdMmYyyyToDate(endRu);
        if (parsedEnd) {
          endDatePickerEl.value = formatDateIsoLocal(parsedEnd);
        }
      }
    }

    function recalculateMonthsWhenEndDateChanged(endRuStr) {
      const cleanEnd = String(endRuStr || '').trim();
      if (!cleanEnd) {
        durationMonthsEl.value = '';
        return;
      }
      const parsedEnd = parseDdMmYyyyToDate(cleanEnd);
      if (!parsedEnd) return;
      endDatePickerEl.value = formatDateIsoLocal(parsedEnd);
      const calcMonths = calculateMonthsFromEndDate(cleanEnd, startDateTextEl.value.trim());
      if (calcMonths) {
        durationMonthsEl.value = calcMonths;
      }
    }

    startDateTextEl.addEventListener('input', () => {
      const val = startDateTextEl.value.trim();
      const parsed = parseDdMmYyyyToDate(val);
      if (parsed) {
        startDatePickerEl.value = formatDateIsoLocal(parsed);
      }
      if (durationMonthsEl.value.trim()) {
        recalculateEndDateWhenMonthsChanged();
      } else if (parseDdMmYyyyToDate(endDateTextEl.value.trim())) {
        recalculateMonthsWhenEndDateChanged(endDateTextEl.value.trim());
      }
    });

    startDateTextEl.addEventListener('blur', () => {
      const val = startDateTextEl.value.trim();
      if (!val || val.toLowerCase().includes('следующий понедельник')) {
        startDateTextEl.value = '';
        startDatePickerEl.value = formatDateIsoLocal(getNextMondayDate());
        return;
      }
      const parsed = parseDdMmYyyyToDate(val);
      if (parsed) {
        startDateTextEl.value = formatDateRuLocal(parsed);
        startDatePickerEl.value = formatDateIsoLocal(parsed);
      }
    });

    document.getElementById('btnOpenStartDatePicker').addEventListener('click', () => {
      const currentParsed = parseDdMmYyyyToDate(startDateTextEl.value.trim());
      startDatePickerEl.value = formatDateIsoLocal(currentParsed || getNextMondayDate());
      if (typeof startDatePickerEl.showPicker === 'function') {
        startDatePickerEl.showPicker();
      } else {
        startDatePickerEl.click();
      }
    });

    startDatePickerEl.addEventListener('change', () => {
      if (!startDatePickerEl.value) return;
      const formattedRu = isoToDdMmYyyy(startDatePickerEl.value);
      startDateTextEl.value = formattedRu;
      if (durationMonthsEl.value.trim()) {
        recalculateEndDateWhenMonthsChanged();
      } else if (parseDdMmYyyyToDate(endDateTextEl.value.trim())) {
        recalculateMonthsWhenEndDateChanged(endDateTextEl.value.trim());
      }
    });

    document.getElementById('btnSetNextMonday').addEventListener('click', () => {
      const nextMon = getNextMondayDate();
      startDateTextEl.value = '';
      startDateTextEl.placeholder = 'Следующий понедельник!';
      startDatePickerEl.value = formatDateIsoLocal(nextMon);
      if (durationMonthsEl.value.trim()) {
        recalculateEndDateWhenMonthsChanged();
      } else if (parseDdMmYyyyToDate(endDateTextEl.value.trim())) {
        recalculateMonthsWhenEndDateChanged(endDateTextEl.value.trim());
      }
      logMsg('Выбрана дата старта: Следующий понедельник! (' + formatDateRuLocal(nextMon) + ').');
    });

    durationMonthsEl.addEventListener('input', recalculateEndDateWhenMonthsChanged);

    endDateTextEl.addEventListener('input', () => {
      const val = endDateTextEl.value.trim();
      if (!val) {
        durationMonthsEl.value = '';
        return;
      }
      recalculateMonthsWhenEndDateChanged(val);
    });

    endDateTextEl.addEventListener('blur', () => {
      const val = endDateTextEl.value.trim();
      if (!val) {
        durationMonthsEl.value = '';
        return;
      }
      const parsed = parseDdMmYyyyToDate(val);
      if (parsed) {
        const formattedRu = formatDateRuLocal(parsed);
        endDateTextEl.value = formattedRu;
        endDatePickerEl.value = formatDateIsoLocal(parsed);
        recalculateMonthsWhenEndDateChanged(formattedRu);
      }
    });

    document.getElementById('btnOpenEndDatePicker').addEventListener('click', () => {
      const currentEnd = parseDdMmYyyyToDate(endDateTextEl.value.trim());
      if (currentEnd) {
        endDatePickerEl.value = formatDateIsoLocal(currentEnd);
      } else {
        const startObj = resolveStartDateObject(startDateTextEl.value.trim());
        const mNum = Number(durationMonthsEl.value.replace(',', '.').trim());
        const fallbackEnd = (!isNaN(mNum) && mNum > 0)
          ? parseDdMmYyyyToDate(calculateEndDateFromMonths(mNum, startDateTextEl.value.trim()))
          : new Date(startObj.getFullYear(), startObj.getMonth() + 2, startObj.getDate());
        endDatePickerEl.value = formatDateIsoLocal(fallbackEnd);
      }
      if (typeof endDatePickerEl.showPicker === 'function') {
        endDatePickerEl.showPicker();
      } else {
        endDatePickerEl.click();
      }
    });

    endDatePickerEl.addEventListener('change', () => {
      if (!endDatePickerEl.value) return;
      const formattedRu = isoToDdMmYyyy(endDatePickerEl.value);
      endDateTextEl.value = formattedRu;
      recalculateMonthsWhenEndDateChanged(formattedRu);
    });

    document.getElementById('splitSessionsCountInput').addEventListener('input', (e) => {
      const currentDraft = collectDraftSessionsFromDom();
      const count = Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 1));
      renderSplitDraftSessions(count, currentDraft.length ? currentDraft : state.splitSessions);
    });
    document.getElementById('btnSaveSplitModal').addEventListener('click', saveStrategyFromModal);

    document.getElementById('btnWizardFinish').addEventListener('click', finishExerciseWizard);

    
    (function initDayReportDatePicker() {
      const dateInput = document.getElementById('dayReportDate');
      const btnPicker = document.getElementById('btnOpenDayReportDatePicker');
      const nativePicker = document.getElementById('dayReportDatePicker');
      if (!dateInput) return;

      const formatRuDate = (d) => {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = String(d.getFullYear());
        return `${dd}.${mm}.${yyyy}`;
      };

      const toIsoDate = (ruStr) => {
        const m = String(ruStr || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (!m) return '';
        return `${m[3]}-${m[2]}-${m[1]}`;
      };

      const fromIsoDate = (isoStr) => {
        const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return '';
        return `${m[3]}.${m[2]}.${m[1]}`;
      };

      if (!dateInput.value.trim()) {
        dateInput.value = formatRuDate(new Date());
      }
      if (nativePicker) {
        const iso = toIsoDate(dateInput.value);
        if (iso) nativePicker.value = iso;
      }

      if (btnPicker && nativePicker) {
        btnPicker.addEventListener('click', () => {
          const iso = toIsoDate(dateInput.value);
          if (iso) nativePicker.value = iso;
          if (typeof nativePicker.showPicker === 'function') {
            try { nativePicker.showPicker(); return; } catch (_) {}
          }
          nativePicker.focus();
          nativePicker.click();
        });
        nativePicker.addEventListener('change', () => {
          const ru = fromIsoDate(nativePicker.value);
          if (ru) {
            dateInput.value = ru;
            if (typeof renderDayReportForSelectedDate === 'function') renderDayReportForSelectedDate();
          }
        });
      }
      dateInput.addEventListener('input', () => {
        if (typeof renderDayReportForSelectedDate === 'function') renderDayReportForSelectedDate();
      });
      dateInput.addEventListener('change', () => {
        if (typeof renderDayReportForSelectedDate === 'function') renderDayReportForSelectedDate();
      });
    })();

    function normalizeDayReportDateKey(raw) {
      const s = String(raw || '').trim();
      if (!s) return '';
      if (typeof normalizeMeasurementDateKey === 'function') {
        const k = normalizeMeasurementDateKey(s);
        if (k) return k;
      }
      let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
      if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      m = s.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
      if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      return s.toLowerCase();
    }

    function getDayReportAnalyticsPayload() {
      if (currentAnalyticsPayload && Array.isArray(currentAnalyticsPayload.exercises)) {
        return currentAnalyticsPayload;
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.analytics);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return (parsed && Array.isArray(parsed.exercises)) ? parsed : null;
      } catch (_) {
        return null;
      }
    }

    function getDayReportMeasurementsRows() {
      if (Array.isArray((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : [])) && (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []).length > 0) {
        return (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []);
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementsCache);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    function renderDayReportForSelectedDate() {
      const box = document.getElementById('dayReportSummaryBox');
      const dateInput = document.getElementById('dayReportDate');
      if (!box) return;

      const targetKey = normalizeDayReportDateKey(dateInput ? dateInput.value : '');
      const payload = getDayReportAnalyticsPayload();
      const workoutItems = [];

      if (payload && Array.isArray(payload.exercises) && targetKey) {
        payload.exercises.forEach((ex, exIdx) => {
          const splitName = String((ex && ex.split) || '').trim();
          const exName = String((ex && ex.exercise) || '').trim() || `Упражнение ${exIdx + 1}`;
          const pts = (typeof buildTrajectoryPoints === 'function') ? buildTrajectoryPoints(ex.points) : [];
          pts.forEach(pt => {
            if (!pt || !pt.hasFact) return;
            const factKey = normalizeDayReportDateKey(pt.factDate || pt.date || '');
            if (factKey !== targetKey) return;
            const factText = formatDayReportFactText(pt);
            workoutItems.push({
              split: splitName,
              exercise: exName,
              factText: factText || 'выполнено'
            });
          });
        });
      }

      const measRows = getDayReportMeasurementsRows();
      let measRow = null;
      if (targetKey && Array.isArray(measRows)) {
        if (typeof findMeasurementRowByDateKey === 'function') {
          measRow = findMeasurementRowByDateKey(targetKey);
        }
        if (!measRow) {
          measRow = measRows.find(r => normalizeDayReportDateKey(r && r['дата']) === targetKey) || null;
        }
      }

      const measFields = [
        { key: 'вес', label: 'Вес', unit: 'кг' },
        { key: 'примерный процент жира', label: '% жира', unit: '%' },
        { key: 'Рост', label: 'Рост', unit: 'см' },
        { key: 'обхват талии по пупку', label: 'Талия', unit: 'см' },
        { key: 'обхват груди', label: 'Грудь', unit: 'см' },
        { key: 'обхват таза', label: 'Таз', unit: 'см' },
        { key: 'обхват бедра', label: 'Бедро', unit: 'см' },
        { key: 'обхват плеча (бицепс)', label: 'Плечо (бицепс)', unit: 'см' },
        { key: 'обхват шеи', label: 'Шея', unit: 'см' },
        { key: 'складка на животе', label: 'Складка живот', unit: 'мм' },
        { key: 'складка на подвздошной', label: 'Складка подвздошная', unit: 'мм' },
        { key: 'складка на груди', label: 'Складка грудь', unit: 'мм' },
        { key: 'складка на бедре', label: 'Складка бедро', unit: 'мм' },
        { key: 'складка на трицепсе', label: 'Складка трицепс', unit: 'мм' }
      ];

      const drCfg = typeof loadDayReportConfig === 'function' ? loadDayReportConfig() : { showWorkout: true, showMeasurements: true, meas: {} };
      const measEntries = [];
      if (drCfg.showMeasurements !== false && measRow && typeof measRow === 'object') {
        const lowerMap = {};
        Object.keys(measRow).forEach(k => {
          lowerMap[String(k || '').trim().toLowerCase()] = measRow[k];
        });
        measFields.forEach(f => {
          if (drCfg.meas && drCfg.meas[f.key] === false) return;
          const rawVal = measRow[f.key] !== undefined ? measRow[f.key] : lowerMap[f.key.toLowerCase()];
          const txt = String(rawVal === undefined || rawVal === null ? '' : rawVal).trim();
          if (txt !== '' && txt !== '—') {
            measEntries.push({ label: f.label, val: `${txt} ${f.unit}`.trim() });
          }
        });
      }

      const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s)) : String(s));

      let htmlOut = '';

      const splitNames = Array.from(new Set(
        workoutItems.map(w => String(w.split || '').trim()).filter(Boolean)
      ));
      const splitShortLabel = splitNames
        .map(s => s.replace(/^тренировка\s*[«"']?\s*/i, '').replace(/[»"']$/g, '').trim() || s)
        .join(', ');
      const workoutTitleSuffix = splitShortLabel ? ` ${esc(splitShortLabel)}` : '';

      if (drCfg.showWorkout !== false) {
      htmlOut += '<div>';
      htmlOut += `<div class="day-report-group-title">Тренировка${workoutTitleSuffix}</div>`;
      if (workoutItems.length) {
        htmlOut += '<div class="day-report-list">';
        workoutItems.forEach(w => {
          htmlOut += `<div class="day-report-item"><span class="day-report-item-main">${esc(w.exercise)}</span><span class="day-report-item-val">${esc(w.factText)}</span></div>`;
        });
        htmlOut += '</div>';
      } else {
        htmlOut += '<div class="meta-line">Нет выполненных тренировок за выбранную дату.</div>';
      }
      htmlOut += '</div>';

      }
      if (drCfg.showMeasurements !== false) {
      htmlOut += '<div>';
      htmlOut += '<div class="day-report-group-title">Замеры</div>';
      if (measEntries.length) {
        htmlOut += '<div class="day-report-list">';
        measEntries.forEach(m => {
          htmlOut += `<div class="day-report-item"><span class="day-report-item-main">${esc(m.label)}</span><span class="day-report-item-val">${esc(m.val)}</span></div>`;
        });
        htmlOut += '</div>';
      } else {
        htmlOut += '<div class="meta-line">Нет замеров за выбранную дату.</div>';
      }
      htmlOut += '</div>';

      }
      if (drCfg.showDiet !== false) {
        const dietEntry = (typeof collectDayReportDiet === 'function') ? collectDayReportDiet(targetKey) : null;
        htmlOut += '<div>';
        htmlOut += '<div class="day-report-group-title">Рацион</div>';
        if (dietEntry) {
          const kbjuParts = [];
          if (dietEntry.kcal) kbjuParts.push(`кКал: ${dietEntry.kcal}`);
          if (dietEntry.protein) kbjuParts.push(`Б: ${dietEntry.protein}`);
          if (dietEntry.fat) kbjuParts.push(`Ж: ${dietEntry.fat}`);
          if (dietEntry.carbs) kbjuParts.push(`У: ${dietEntry.carbs}`);
          if (dietEntry.text) {
            const formattedDietText = String(dietEntry.text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
            htmlOut += `<div class="day-report-item" style="flex-direction: column; align-items: stretch; gap: 6px;"><span class="day-report-item-label">Состав</span><div class="day-report-item-val" style="white-space: pre-wrap; text-align: left; line-height: 1.45; font-weight: 500;">${escapeHtml(formattedDietText)}</div></div>`;
          }
          if (kbjuParts.length) {
            htmlOut += `<div class="day-report-item" style="border-top: 1px solid rgba(148,163,184,0.28); padding-top: 8px; margin-top: 4px;"><span class="day-report-item-label" style="font-weight: 600;">Итого КБЖУ</span><span class="day-report-item-val" style="font-weight: 700;">${escapeHtml(kbjuParts.join(' • '))}</span></div>`;
          }
        } else {
          htmlOut += '<div class="meta-line">— нет данных по рациону</div>';
        }
        htmlOut += '</div>';
      }
      if (drCfg.showHealth !== false) {
        const healthEntries = collectDayReportHealthEntries(targetKey, drCfg);
        htmlOut += '<div>';
        htmlOut += '<div class="day-report-group-title">Здоровье</div>';
        if (healthEntries.length) {
          htmlOut += '<div class="day-report-list">';
          healthEntries.forEach(h => {
            htmlOut += `<div class="day-report-item"><span class="day-report-item-main">${esc(h.label)}</span><span class="day-report-item-val">${esc(h.val)}</span></div>`;
          });
          htmlOut += '</div>';
        } else {
          htmlOut += '<div class="meta-line">Нет данных по здоровью за выбранную дату.</div>';
        }
        htmlOut += '</div>';
      }
      if (!htmlOut) htmlOut = '<div class="meta-line">Все разделы скрыты. Нажмите «настроить отчет», чтобы выбрать данные.</div>';
      box.innerHTML = htmlOut;
    }

    
    
    
    const DAY_REPORT_HEALTH_FIELDS = [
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

    function collectDayReportHealthEntries(targetKey, drCfg) {
      if (!targetKey) return [];
      const rows = (typeof window.getHealthRowsForReport === 'function') ? window.getHealthRowsForReport() : [];
      if (!Array.isArray(rows) || !rows.length) return [];

      const row = rows.find((r) => {
        if (!r || typeof r !== 'object') return false;
        const rawDate = r['дата'] !== undefined ? r['дата'] : (r['Дата'] !== undefined ? r['Дата'] : r['date']);
        return normalizeDayReportDateKey(rawDate) === targetKey;
      });
      if (!row) return [];

      const lowerMap = {};
      Object.keys(row).forEach((k) => {
        lowerMap[String(k || '').trim().toLowerCase()] = row[k];
      });

      const defs = Array.isArray(window.HEALTH_REPORT_DEFS) && window.HEALTH_REPORT_DEFS.length
        ? window.HEALTH_REPORT_DEFS
        : DAY_REPORT_HEALTH_FIELDS;

      const entries = [];
      defs.forEach((d) => {
        if (drCfg && drCfg.health && drCfg.health[d.key] === false) return;
        const keysToTry = [d.key].concat(Array.isArray(d.aliases) ? d.aliases : []);
        let rawVal = '';
        for (let i = 0; i < keysToTry.length; i++) {
          const k = String(keysToTry[i] || '').trim().toLowerCase();
          if (k && Object.prototype.hasOwnProperty.call(lowerMap, k)) {
            rawVal = lowerMap[k];
            break;
          }
        }
        const txt = String(rawVal === undefined || rawVal === null ? '' : rawVal).trim();
        if (txt !== '' && txt !== '—') {
          const formatted = (typeof window.formatHealthMetricForReport === 'function')
            ? window.formatHealthMetricForReport(d.key, txt)
            : txt;
          entries.push({ key: d.key, label: d.label, val: formatted });
        }
      });
      return entries;
    }

    const DAY_REPORT_MEAS_FIELDS = [
      { key: 'вес', label: 'Вес', unit: 'кг' },
      { key: 'примерный процент жира', label: '% жира', unit: '%' },
      { key: 'Рост', label: 'Рост', unit: 'см' },
      { key: 'обхват талии по пупку', label: 'Талия', unit: 'см' },
      { key: 'обхват груди', label: 'Грудь', unit: 'см' },
      { key: 'обхват таза', label: 'Таз', unit: 'см' },
      { key: 'обхват бедра', label: 'Бедро', unit: 'см' },
      { key: 'обхват плеча (бицепс)', label: 'Плечо (бицепс)', unit: 'см' },
      { key: 'обхват шеи', label: 'Шея', unit: 'см' },
      { key: 'складка на животе', label: 'Складка живот', unit: 'мм' },
      { key: 'складка на подвздошной', label: 'Складка подвздошная', unit: 'мм' },
      { key: 'складка на груди', label: 'Складка грудь', unit: 'мм' },
      { key: 'складка на бедре', label: 'Складка бедро', unit: 'мм' },
      { key: 'складка на трицепсе', label: 'Складка трицепс', unit: 'мм' }
    ];

    function getDefaultDayReportConfig() {
      const meas = {};
      DAY_REPORT_MEAS_FIELDS.forEach(f => { meas[f.key] = true; });
      const health = {};
      DAY_REPORT_HEALTH_FIELDS.forEach(f => { health[f.key] = true; });
      return { showWorkout: true, showMeasurements: true, showDiet: true, showHealth: true, meas, health };
    }

    function loadDayReportConfig() {
      const def = getDefaultDayReportConfig();
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.dayReportConfig);
        if (!raw) return def;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return def;
        const meas = Object.assign({}, def.meas, (parsed.meas && typeof parsed.meas === 'object') ? parsed.meas : {});
        const health = Object.assign({}, def.health, (parsed.health && typeof parsed.health === 'object') ? parsed.health : {});
        return {
          showWorkout: parsed.showWorkout !== false,
          showMeasurements: parsed.showMeasurements !== false,
          showDiet: parsed.showDiet !== false,
          showHealth: parsed.showHealth !== false,
          meas,
          health
        };
      } catch (_) {
        return def;
      }
    }

    function saveDayReportConfig(cfg) {
      try {
        localStorage.setItem(STORAGE_KEYS.dayReportConfig, JSON.stringify(cfg));
      } catch (_) {}
    }

    function openDayReportConfigModal() {
      const modal = document.getElementById('dayReportConfigModal');
      const listEl = document.getElementById('dayReportConfigList');
      if (!modal || !listEl) return;
      const cfg = loadDayReportConfig();
      const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s)) : String(s));

      let rowsHtml = '';
      rowsHtml += `<div class="dr-cfg-row">
        <label class="dr-cfg-label" for="drCfgSecWorkout" style="font-weight:600;">Раздел: Тренировка</label>
        <label class="dr-cfg-box" for="drCfgSecWorkout">
          <input id="drCfgSecWorkout" type="checkbox" data-dr-section="showWorkout" ${cfg.showWorkout ? 'checked' : ''} />
        </label>
      </div>`;
      rowsHtml += `<div class="dr-cfg-row">
        <label class="dr-cfg-label" for="drCfgSecMeas" style="font-weight:600;">Раздел: Замеры</label>
        <label class="dr-cfg-box" for="drCfgSecMeas">
          <input id="drCfgSecMeas" type="checkbox" data-dr-section="showMeasurements" ${cfg.showMeasurements ? 'checked' : ''} />
        </label>
      </div>`;
      rowsHtml += `<div class="dr-cfg-row">
        <label class="dr-cfg-label" for="drCfgSecDiet" style="font-weight:600;">Раздел: Рацион</label>
        <label class="dr-cfg-box" for="drCfgSecDiet">
          <input id="drCfgSecDiet" type="checkbox" data-dr-section="showDiet" ${cfg.showDiet !== false ? 'checked' : ''} />
        </label>
      </div>`;
      rowsHtml += `<div class="dr-cfg-row">
        <label class="dr-cfg-label" for="drCfgSecHealth" style="font-weight:600;">Раздел: Здоровье</label>
        <label class="dr-cfg-box" for="drCfgSecHealth">
          <input id="drCfgSecHealth" type="checkbox" data-dr-section="showHealth" ${cfg.showHealth !== false ? 'checked' : ''} />
        </label>
      </div>`;
      rowsHtml += `<div class="meta-line" style="margin:6px 0 2px;font-size:0.78rem;text-transform:uppercase;letter-spacing:0.04em;">Параметры замеров</div>`;

      DAY_REPORT_MEAS_FIELDS.forEach((f, idx) => {
        const checked = cfg.meas[f.key] !== false;
        const inpId = `drCfgMeas_${idx}`;
        rowsHtml += `<div class="dr-cfg-row">
          <label class="dr-cfg-label" for="${inpId}">
            <span>${esc(f.label)} <span class="meta-line">(${esc(f.unit)})</span></span>
          </label>
          <label class="dr-cfg-box" for="${inpId}">
            <input id="${inpId}" type="checkbox" data-dr-meas="${esc(f.key)}" ${checked ? 'checked' : ''} />
          </label>
        </div>`;
      });

      listEl.innerHTML = rowsHtml;
      modal.classList.remove('hidden');
    }

    function initDayReportConfigModal() {
      const btnOpen = document.getElementById('btnConfigureDayReport');
      const btnClose = document.getElementById('btnCloseDayReportConfigModal');
      const btnAll = document.getElementById('btnDayReportSelectAll');
      const btnClear = document.getElementById('btnDayReportClearAll');
      const btnSave = document.getElementById('btnSaveDayReportConfig');
      const modal = document.getElementById('dayReportConfigModal');
      const listEl = document.getElementById('dayReportConfigList');

      if (btnOpen) btnOpen.addEventListener('click', openDayReportConfigModal);
      if (btnClose && modal) btnClose.addEventListener('click', () => modal.classList.add('hidden'));
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) modal.classList.add('hidden');
        });
      }
      if (btnAll && listEl) {
        btnAll.addEventListener('click', () => {
          listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = true; });
        });
      }
      if (btnClear && listEl) {
        btnClear.addEventListener('click', () => {
          listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
        });
      }
      if (btnSave && listEl && modal) {
        btnSave.addEventListener('click', () => {
          const cfg = getDefaultDayReportConfig();
          const secW = listEl.querySelector('input[data-dr-section="showWorkout"]');
          const secM = listEl.querySelector('input[data-dr-section="showMeasurements"]');
          const secD = listEl.querySelector('input[data-dr-section="showDiet"]');
          const secH = listEl.querySelector('input[data-dr-section="showHealth"]');
          cfg.showWorkout = Boolean(secW && secW.checked);
          cfg.showMeasurements = Boolean(secM && secM.checked);
          cfg.showDiet = Boolean(secD && secD.checked);
          cfg.showHealth = Boolean(secH && secH.checked);
          listEl.querySelectorAll('input[data-dr-meas]').forEach(cb => {
            const k = cb.getAttribute('data-dr-meas');
            if (k) cfg.meas[k] = Boolean(cb.checked);
          });
          saveDayReportConfig(cfg);
          modal.classList.add('hidden');
          if (typeof renderDayReportForSelectedDate === 'function') renderDayReportForSelectedDate();
          if (typeof logMsg === 'function') logMsg('Настройки отчета дня сохранены.');
        });
      }
    }
    initDayReportConfigModal();

    function formatDayReportFactText(pt) {
      if (!pt) return 'выполнено';
      const sets = Array.isArray(pt.factSets) ? pt.factSets : [];
      const hasPerSetReps = sets.length > 0 && !sets.every(v => v === sets[0]);
      let factText = '';
      if (hasPerSetReps) {
        const workW = pt.factWeight !== null && pt.factWeight !== undefined
          ? pt.factWeight
          : (pt.corrWeight !== null ? pt.corrWeight : pt.planWeight);
        const wStr = (typeof fmtWeightVal === 'function') ? fmtWeightVal(workW) : String(workW ?? '');
        const repsDisp = sets.map(v => String(Math.round(Number(v)))).join('/');
        const rirStr = pt.factRir !== null && pt.factRir !== undefined
          ? `RIR${typeof fmtRirVal === 'function' ? fmtRirVal(pt.factRir) : pt.factRir}`
          : 'RIR2';
        factText = `${wStr}\u00a0кг ${repsDisp} ${rirStr}`.trim();
      } else {
        factText = (typeof fmtJournalFactCell === 'function')
          ? fmtJournalFactCell(pt)
          : [pt.factWeight, pt.factReps].filter(Boolean).join(' × ');
      }
      return String(factText || 'выполнено')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/\r?\n+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function collectDayReportData() {
      const dateInput = document.getElementById('dayReportDate');
      const rawDate = dateInput ? String(dateInput.value || '').trim() : '';
      const targetKey = normalizeDayReportDateKey(rawDate);
      const payload = getDayReportAnalyticsPayload();
      const workoutItems = [];

      if (payload && Array.isArray(payload.exercises) && targetKey) {
        payload.exercises.forEach((ex, exIdx) => {
          const splitName = String((ex && ex.split) || '').trim();
          const exName = String((ex && ex.exercise) || '').trim() || `Упражнение ${exIdx + 1}`;
          const pts = (typeof buildTrajectoryPoints === 'function') ? buildTrajectoryPoints(ex.points) : [];
          pts.forEach(pt => {
            if (!pt || !pt.hasFact) return;
            const factKey = normalizeDayReportDateKey(pt.factDate || pt.date || '');
            if (factKey !== targetKey) return;
            const factText = formatDayReportFactText(pt);
            workoutItems.push({
              split: splitName,
              exercise: exName,
              factText: factText || 'выполнено'
            });
          });
        });
      }

      const measRows = getDayReportMeasurementsRows();
      let measRow = null;
      if (targetKey && Array.isArray(measRows)) {
        if (typeof findMeasurementRowByDateKey === 'function') {
          measRow = findMeasurementRowByDateKey(targetKey);
        }
        if (!measRow) {
          measRow = measRows.find(r => normalizeDayReportDateKey(r && r['дата']) === targetKey) || null;
        }
      }

      const measFields = [
        { key: 'вес', label: 'Вес', unit: 'кг' },
        { key: 'примерный процент жира', label: '% жира', unit: '%' },
        { key: 'Рост', label: 'Рост', unit: 'см' },
        { key: 'обхват талии по пупку', label: 'Талия', unit: 'см' },
        { key: 'обхват груди', label: 'Грудь', unit: 'см' },
        { key: 'обхват таза', label: 'Таз', unit: 'см' },
        { key: 'обхват бедра', label: 'Бедро', unit: 'см' },
        { key: 'обхват плеча (бицепс)', label: 'Плечо (бицепс)', unit: 'см' },
        { key: 'обхват шеи', label: 'Шея', unit: 'см' },
        { key: 'складка на животе', label: 'Складка живот', unit: 'мм' },
        { key: 'складка на подвздошной', label: 'Складка подвздошная', unit: 'мм' },
        { key: 'складка на груди', label: 'Складка грудь', unit: 'мм' },
        { key: 'складка на бедре', label: 'Складка бедро', unit: 'мм' },
        { key: 'складка на трицепсе', label: 'Складка трицепс', unit: 'мм' }
      ];

      const drCfg = typeof loadDayReportConfig === 'function' ? loadDayReportConfig() : { showWorkout: true, showMeasurements: true, meas: {} };
      const measEntries = [];
      if (drCfg.showMeasurements !== false && measRow && typeof measRow === 'object') {
        const lowerMap = {};
        Object.keys(measRow).forEach(k => {
          lowerMap[String(k || '').trim().toLowerCase()] = measRow[k];
        });
        measFields.forEach(f => {
          if (drCfg.meas && drCfg.meas[f.key] === false) return;
          const rawVal = measRow[f.key] !== undefined ? measRow[f.key] : lowerMap[f.key.toLowerCase()];
          const txt = String(rawVal === undefined || rawVal === null ? '' : rawVal).trim();
          if (txt !== '' && txt !== '—') {
            measEntries.push({ label: f.label, val: `${txt} ${f.unit}`.trim() });
          }
        });
      }

      const splitNames = Array.from(new Set(
        workoutItems.map(w => String(w.split || '').trim()).filter(Boolean)
      ));
      const splitShortLabel = splitNames
        .map(s => s.replace(/^тренировка\s*[«"']?\s*/i, '').replace(/[»"']$/g, '').trim() || s)
        .join(', ');

      const dietEntry = (typeof collectDayReportDiet === 'function') ? collectDayReportDiet(targetKey) : null;
      const healthEntries = collectDayReportHealthEntries(targetKey, drCfg);
      return {
        rawDate,
        splitShortLabel,
        workoutItems,
        measEntries,
        dietEntry,
        healthEntries
      };
    }

    
    function collectDayReportDiet(targetKey) {
      if (!targetKey) return null;
      const normKey = (raw) => {
        const s = String(raw || '').trim();
        if (!s) return '';
        if (typeof normalizeMeasurementDateKey === 'function') {
          const k = normalizeMeasurementDateKey(s);
          if (k) return k;
        }
        let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
        if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        return s.toLowerCase();
      };
      const pickCI = (obj, names) => {
        if (!obj || typeof obj !== 'object') return '';
        for (const n of names) {
          if (obj[n] !== undefined && obj[n] !== null && String(obj[n]).trim() !== '') return String(obj[n]).trim();
        }
        const lower = {};
        Object.keys(obj).forEach(k => { lower[String(k || '').trim().toLowerCase()] = obj[k]; });
        for (const n of names) {
          const v = lower[String(n || '').trim().toLowerCase()];
          if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
        }
        return '';
      };

      let entry = null;
      try {
        const cacheRaw = localStorage.getItem(STORAGE_KEYS.dietCache);
        const cacheArr = cacheRaw ? JSON.parse(cacheRaw) : [];
        if (Array.isArray(cacheArr)) {
          const found = cacheArr.find(r => normKey(pickCI(r, ['дата', 'date'])) === targetKey);
          if (found) {
            entry = {
              kcal: pickCI(found, ['кКал', 'ккал', 'kcal']),
              protein: pickCI(found, ['Белки', 'белки', 'protein']),
              fat: pickCI(found, ['Жиры', 'жиры', 'fat']),
              carbs: pickCI(found, ['Углеводы', 'углеводы', 'carbs']),
              text: pickCI(found, ['Рацион', 'рацион', 'text'])
            };
          }
        }
      } catch (_) {}

      if (!entry) {
        try {
          const notesRaw = localStorage.getItem(STORAGE_KEYS.dietNotes);
          const notesMap = notesRaw ? JSON.parse(notesRaw) : {};
          if (notesMap && typeof notesMap === 'object' && notesMap[targetKey]) {
            const raw = notesMap[targetKey];
            if (typeof raw === 'string') {
              entry = { kcal: '', protein: '', fat: '', carbs: '', text: raw.trim() };
            } else if (raw && typeof raw === 'object') {
              entry = {
                kcal: String(raw.kcal ?? '').trim(),
                protein: String(raw.protein ?? '').trim(),
                fat: String(raw.fat ?? '').trim(),
                carbs: String(raw.carbs ?? '').trim(),
                text: String(raw.text ?? '').trim()
              };
            }
          }
        } catch (_) {}
      }

      if (!entry) return null;
      const hasAny = Boolean(entry.kcal || entry.protein || entry.fat || entry.carbs || entry.text);
      return hasAny ? entry : null;
    }

    function buildDayReportText() {
      const data = collectDayReportData();
      const lines = [];
      lines.push(`Отчет дня${data.rawDate ? ` — ${data.rawDate}` : ''}`);

      const drCfg = typeof loadDayReportConfig === 'function' ? loadDayReportConfig() : { showWorkout: true, showMeasurements: true };
      if (drCfg.showWorkout !== false) {
        const workoutHeader = data.splitShortLabel ? `Тренировка ${data.splitShortLabel}` : 'Тренировка';
        lines.push('');
        lines.push(workoutHeader);
        if (data.workoutItems.length) {
          data.workoutItems.forEach(w => {
            const singleLineFact = String(w.factText || 'выполнено')
              .replace(/<br\s*\/?>/gi, ' ')
              .replace(/\r?\n+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            lines.push(`• ${w.exercise}: ${singleLineFact}`);
          });
        } else {
          lines.push('— нет выполненных тренировок');
        }
      }

      if (drCfg.showMeasurements !== false) {
        lines.push('');
        lines.push('Замеры');
        if (data.measEntries.length) {
          data.measEntries.forEach(m => {
            lines.push(`• ${m.label}: ${m.val}`);
          });
        } else {
          lines.push('— нет замеров');
        }
      }

      if (drCfg.showDiet !== false) {
        lines.push('');
        lines.push('Рацион');
        const d = data.dietEntry;
        if (d) {
          const kbjuParts = [];
          if (d.kcal) kbjuParts.push(`кКал: ${d.kcal}`);
          if (d.protein) kbjuParts.push(`Б: ${d.protein}`);
          if (d.fat) kbjuParts.push(`Ж: ${d.fat}`);
          if (d.carbs) kbjuParts.push(`У: ${d.carbs}`);
          if (d.text) {
            const cleanDiet = String(d.text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
            lines.push(cleanDiet);
          }
          if (kbjuParts.length) {
            lines.push(`• Итого КБЖУ: ${kbjuParts.join(' / ')}`);
          }
        } else {
          lines.push('— нет данных по рациону');
        }
      }

      if (drCfg.showHealth !== false) {
        lines.push('');
        lines.push('Здоровье');
        if (Array.isArray(data.healthEntries) && data.healthEntries.length) {
          data.healthEntries.forEach(h => {
            lines.push(`• ${h.label}: ${h.val}`);
          });
        } else {
          lines.push('— нет данных по здоровью');
        }
      }
      return lines.join('\n');
    }

    async function copyTextWithFallback(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (_) {}
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch (_) {
        return false;
      }
    }

    (function initDayReportShareActions() {
      const btnCopy = document.getElementById('btnCopyDayReport');
      const btnShare = document.getElementById('btnShareDayReport');

      if (btnCopy) {
        btnCopy.addEventListener('click', async () => {
          const text = buildDayReportText();
          const ok = await copyTextWithFallback(text);
          if (ok) {
            if (typeof logMsg === 'function') logMsg('Отчет дня скопирован в буфер обмена.');
          } else {
            if (typeof logMsg === 'function') logMsg('Не удалось скопировать отчет дня.');
          }
        });
      }

      if (btnShare) {
        btnShare.addEventListener('click', async () => {
          const data = collectDayReportData();
          const text = buildDayReportText();
          const title = `Отчет дня${data.rawDate ? ` — ${data.rawDate}` : ''}`;

          if (navigator.share && typeof navigator.share === 'function') {
            try {
              await navigator.share({ title, text });
              if (typeof logMsg === 'function') logMsg('Отчет дня отправлен.');
              return;
            } catch (err) {
              if (err && err.name === 'AbortError') return;
            }
          }

          const copied = await copyTextWithFallback(text);
          if (copied) {
            if (typeof logMsg === 'function') logMsg('Системное меню отправки недоступно — отчет скопирован в буфер обмена.');
          } else {
            if (typeof logMsg === 'function') logMsg('Не удалось поделиться отчетом дня.');
          }
        });
      }
    })();

    
    (function initDietDatePicker() {
      const dateInput = document.getElementById('dietDate');
      const btnPicker = document.getElementById('btnOpenDietDatePicker');
      const nativePicker = document.getElementById('dietDatePicker');
      if (!dateInput) return;

      const formatRuDate = (d) => {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = String(d.getFullYear());
        return `${dd}.${mm}.${yyyy}`;
      };

      const toIsoDate = (ruStr) => {
        const m = String(ruStr || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (!m) return '';
        return `${m[3]}-${m[2]}-${m[1]}`;
      };

      const fromIsoDate = (isoStr) => {
        const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return '';
        return `${m[3]}.${m[2]}.${m[1]}`;
      };

      if (!dateInput.value.trim()) {
        dateInput.value = formatRuDate(new Date());
      }
      if (nativePicker) {
        const iso = toIsoDate(dateInput.value);
        if (iso) nativePicker.value = iso;
      }

      if (btnPicker && nativePicker) {
        btnPicker.addEventListener('click', () => {
          const iso = toIsoDate(dateInput.value);
          if (iso) nativePicker.value = iso;
          if (typeof nativePicker.showPicker === 'function') {
            try { nativePicker.showPicker(); return; } catch (_) {}
          }
          nativePicker.focus();
          nativePicker.click();
        });
        nativePicker.addEventListener('change', () => {
          const ru = fromIsoDate(nativePicker.value);
          if (ru) {
            dateInput.value = ru;
            loadDietTextForDate();
          }
        });
      }

      const dietText = document.getElementById('dietText');
      const dietKcal = document.getElementById('dietKcal');
      const dietProtein = document.getElementById('dietProtein');
      const dietFat = document.getElementById('dietFat');
      const dietCarbs = document.getElementById('dietCarbs');
      const bannerEl = document.getElementById('dietDateStatusBanner');
      const bannerTextEl = document.getElementById('dietDateStatusText');
      const btnEditDiet = document.getElementById('btnEditCompletedDiet');
      const btnCancelEditDiet = document.getElementById('btnCancelEditCompletedDiet');
      const btnCalculateDietKbju = document.getElementById('btnCalculateDietKbju');
        const btnSaveDiet = document.getElementById('btnSaveDiet');

      const DIET_TARGETS_KEY = 'workout_pwa_diet_targets_v1';
      const btnOpenDietSettings = document.getElementById('btnOpenDietSettingsModal');
      const btnSaveDietTargets = document.getElementById('btnSaveDietTargets');
      const btnResetDietTargets = document.getElementById('btnResetDietTargets');

      const dietTargetInputs = {
        kcal: document.getElementById('targetDietKcal'),
        protein: document.getElementById('targetDietProtein'),
        fat: document.getElementById('targetDietFat'),
        carbs: document.getElementById('targetDietCarbs')
      };
      const dietTargetHints = {
        kcal: document.getElementById('dietTargetKcalHint'),
        protein: document.getElementById('dietTargetProteinHint'),
        fat: document.getElementById('dietTargetFatHint'),
        carbs: document.getElementById('dietTargetCarbsHint')
      };
      const dietMainTargetInputs = {
        kcal: document.getElementById('dietKcal'),
        protein: document.getElementById('dietProtein'),
        fat: document.getElementById('dietFat'),
        carbs: document.getElementById('dietCarbs')
      };

      function loadDietTargets() {
        try {
          const raw = localStorage.getItem(DIET_TARGETS_KEY);
          return raw ? JSON.parse(raw) : {};
        } catch (e) {
          return {};
        }
      }

      function lerpChannel_(a, b, t) {
        return Math.round(a + (b - a) * t);
      }

      function getKbjuActualColor_(actual, target) {
        const a = Number(actual);
        const tgt = Number(target);
        if (!isFinite(a) || !isFinite(tgt) || tgt <= 0 || String(actual).trim() === '') {
          return '';
        }
        const diffRatio = (a - tgt) / tgt;
        if (Math.abs(diffRatio) <= 0.02) {
          return '#22c55e';
        }
        if (diffRatio > 0) {
          // Above target: transition from green (#22c55e) to red (#ef4444) over +3% .. +30%
          const span = 0.27;
          const t = Math.max(0, Math.min(1, (diffRatio - 0.03) / span));
          const r = lerpChannel_(34, 239, t);
          const g = lerpChannel_(197, 68, t);
          const b = lerpChannel_(94, 68, t);
          return 'rgb(' + r + ', ' + g + ', ' + b + ')';
        }
        // Below target: transition from green (#22c55e) to purple (#a855f7) over -3% .. -30%
        const span = 0.27;
        const t = Math.max(0, Math.min(1, (Math.abs(diffRatio) - 0.03) / span));
        const r = lerpChannel_(34, 168, t);
        const g = lerpChannel_(197, 85, t);
        const b = lerpChannel_(94, 247, t);
        return 'rgb(' + r + ', ' + g + ', ' + b + ')';
      }

      function updateDietActualColors_(targetsCache) {
        const t = targetsCache || loadDietTargets();
        ['kcal', 'protein', 'fat', 'carbs'].forEach((k) => {
          const inputEl = dietMainTargetInputs[k];
          if (!inputEl) return;
          const rawTarget = t[k] !== undefined && t[k] !== null ? String(t[k]).trim() : '';
          const color = getKbjuActualColor_(inputEl.value, rawTarget);
          inputEl.style.color = color || '';
        });
      }

      function applyDietTargetsUI() {
        const t = loadDietTargets();
        ['kcal', 'protein', 'fat', 'carbs'].forEach((k) => {
          const val = t[k] !== undefined && t[k] !== null && String(t[k]).trim() !== '' ? String(t[k]).trim() : '';
          const hintEl = dietTargetHints[k];
          const inputEl = dietMainTargetInputs[k];
          const boxEl = inputEl ? inputEl.closest('.diet-kbju-input-box') : null;
          if (hintEl) {
            hintEl.textContent = val ? '/ ' + val : '';
            hintEl.classList.toggle('hidden', !val);
          }
          if (boxEl) {
            boxEl.classList.toggle('diet-kbju-input-box--solo', !val);
          }
          if (inputEl) {
            inputEl.readOnly = false;
            inputEl.disabled = false;
            inputEl.placeholder = '0';
          }
          if (dietTargetInputs[k]) dietTargetInputs[k].value = val;
        });
        updateDietActualColors_(t);
      }

      ['kcal', 'protein', 'fat', 'carbs'].forEach((k) => {
        const inputEl = dietMainTargetInputs[k];
        if (inputEl) {
          inputEl.addEventListener('input', () => updateDietActualColors_());
          inputEl.addEventListener('change', () => updateDietActualColors_());
        }
      });

      let dietMeasureCanvas_ = null;
      function measureDietTextWidth_(text, fontSpec) {
        try {
          if (!dietMeasureCanvas_) dietMeasureCanvas_ = document.createElement('canvas').getContext('2d');
          if (dietMeasureCanvas_) {
            dietMeasureCanvas_.font = fontSpec || '600 13.76px system-ui, -apple-system, sans-serif';
            return dietMeasureCanvas_.measureText(String(text || '')).width;
          }
        } catch (e) {}
        return String(text || '').length * 8.5;
      }

      function fitDietInputWidth_(inputEl) {
        if (!inputEl) return;
        const boxEl = inputEl.closest('.diet-kbju-input-box');
        if (boxEl && boxEl.classList.contains('diet-kbju-input-box--wrap-3')) {
          inputEl.style.width = '100%';
          inputEl.style.maxWidth = 'none';
          return;
        }
        const txt = String(inputEl.value || inputEl.placeholder || '0').trim() || '0';
        const cs = typeof getComputedStyle === 'function' ? getComputedStyle(inputEl) : null;
        const fontSpec = cs ? (cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily) : '600 13.76px sans-serif';
        const px = Math.ceil(measureDietTextWidth_(txt, fontSpec)) + 12;
        inputEl.style.maxWidth = 'none';
        inputEl.style.width = Math.max(30, px) + 'px';
      }

      function layoutDietKbjuBoxes_() {
        const keys = ['kcal', 'protein', 'fat', 'carbs'];
        const boxes = keys
          .map((k) => ({ k, inputEl: dietMainTargetInputs[k], boxEl: dietMainTargetInputs[k] ? dietMainTargetInputs[k].closest('.diet-kbju-input-box') : null }))
          .filter((item) => item.inputEl && item.boxEl);
        if (!boxes.length) return;

        // Reset to 1-line mode and measure real text widths
        boxes.forEach(({ inputEl, boxEl }) => {
          boxEl.classList.remove('diet-kbju-input-box--wrap-2', 'diet-kbju-input-box--wrap-3');
          fitDietInputWidth_(inputEl);
        });

        let needsTwoLines = false;
        boxes.forEach(({ inputEl, boxEl }) => {
          const labelEl = boxEl.querySelector('.diet-kbju-inline-label');
          const hintEl = boxEl.querySelector('.diet-kbju-target');
          const csBox = typeof getComputedStyle === 'function' ? getComputedStyle(boxEl) : null;
          const padL = csBox ? parseFloat(csBox.paddingLeft) || 10 : 10;
          const padR = csBox ? parseFloat(csBox.paddingRight) || 10 : 10;
          const gap = csBox ? parseFloat(csBox.columnGap || csBox.gap) || 6 : 6;
          const labelW = labelEl ? labelEl.getBoundingClientRect().width : 0;
          const hintVisible = hintEl && !hintEl.classList.contains('hidden') && String(hintEl.textContent || '').trim() !== '';
          const hintW = hintVisible ? hintEl.getBoundingClientRect().width : 0;
          const valW = parseFloat(inputEl.style.width) || 34;
          const parts = (labelW > 0 ? 1 : 0) + 1 + (hintVisible ? 1 : 0);
          const needed = padL + padR + labelW + valW + hintW + Math.max(0, parts - 1) * gap;
          const avail = boxEl.getBoundingClientRect().width;
          if (avail > 0 && needed > avail + 1) {
            needsTwoLines = true;
          }
        });

        if (!needsTwoLines) return;

        // Try 2-line mode (label on row 1, value + / target on row 2)
        boxes.forEach(({ inputEl, boxEl }) => {
          boxEl.classList.add('diet-kbju-input-box--wrap-2');
          boxEl.classList.remove('diet-kbju-input-box--wrap-3');
          fitDietInputWidth_(inputEl);
        });

        let needsThreeLines = false;
        boxes.forEach(({ inputEl, boxEl }) => {
          const hintEl = boxEl.querySelector('.diet-kbju-target');
          const hintVisible = hintEl && !hintEl.classList.contains('hidden') && String(hintEl.textContent || '').trim() !== '';
          if (!hintVisible) return;
          const csBox = typeof getComputedStyle === 'function' ? getComputedStyle(boxEl) : null;
          const padL = csBox ? parseFloat(csBox.paddingLeft) || 10 : 10;
          const padR = csBox ? parseFloat(csBox.paddingRight) || 10 : 10;
          const gap = 8;
          const hintW = hintEl.getBoundingClientRect().width;
          const valW = parseFloat(inputEl.style.width) || 34;
          const avail = boxEl.getBoundingClientRect().width - padL - padR;
          if (avail > 0 && valW + hintW + gap > avail) {
            needsThreeLines = true;
          }
        });

        if (!needsThreeLines) return;

        // Fallback to 3-line mode (label, value, / target on separate lines)
        boxes.forEach(({ inputEl, boxEl }) => {
          boxEl.classList.remove('diet-kbju-input-box--wrap-2');
          boxEl.classList.add('diet-kbju-input-box--wrap-3');
          fitDietInputWidth_(inputEl);
        });
      }

      function parseDietNum_(raw) {
        const s = String(raw === undefined || raw === null ? '' : raw).trim().replace(/\s+/g, '').replace(',', '.');
        if (!s) return 0;
        const n = Number(s);
        return isFinite(n) ? Math.max(0, n) : 0;
      }

      function renderDietKbjuChartToSvg_(svg, targetsCache, overrideValues, multiplier = 1) {
        if (!svg) return;
        const t = targetsCache || loadDietTargets();
        const mult = (typeof multiplier === 'number' && isFinite(multiplier) && multiplier > 0) ? multiplier : 1;
        const domMap = {
          kcal: document.getElementById('dietKcal'),
          protein: document.getElementById('dietProtein'),
          fat: document.getElementById('dietFat'),
          carbs: document.getElementById('dietCarbs')
        };
        const items = [
          { key: 'kcal', label: 'кКал', axis: 'left', barColor: '#ef4444', lineColor: '#f87171', unit: '' },
          { key: 'protein', label: 'Белки', axis: 'right', barColor: '#cbd5e1', lineColor: '#f8fafc', unit: 'г' },
          { key: 'fat', label: 'Жиры', axis: 'right', barColor: '#eab308', lineColor: '#fde047', unit: 'г' },
          { key: 'carbs', label: 'Углев.', axis: 'right', barColor: '#14b8a6', lineColor: '#2dd4bf', unit: 'г' }
        ].map((item) => {
          const hasOverride = overrideValues && Object.prototype.hasOwnProperty.call(overrideValues, item.key);
          const inp = domMap[item.key] || dietMainTargetInputs[item.key];
          const actualRaw = hasOverride ? String(overrideValues[item.key]) : (inp ? String(inp.value || '').trim() : '');
          const targetRaw = t[item.key] !== undefined && t[item.key] !== null ? String(t[item.key]).trim() : '';
          const actual = parseDietNum_(actualRaw);
          const target = parseDietNum_(targetRaw) * mult;
          return { ...item, actual, target, hasTarget: target > 0 };
        });

        const W = 420;
        const H = 236;
        const padL = 62;
        const padR = 56;
        const padT = 40;
        const padB = 46;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const baseY = padT + plotH;

        const leftMaxRaw = Math.max(items[0].actual, items[0].target, 100);
        const leftMax = Math.ceil((leftMaxRaw * 1.32) / 100) * 100;

        const rightMaxRaw = Math.max(
          items[1].actual, items[1].target,
          items[2].actual, items[2].target,
          items[3].actual, items[3].target,
          50
        );
        const rightMax = Math.ceil((rightMaxRaw * 1.32) / 20) * 20;

        const yForLeft = (v) => baseY - Math.max(0, Math.min(1, v / leftMax)) * plotH;
        const yForRight = (v) => baseY - Math.max(0, Math.min(1, v / rightMax)) * plotH;

        const slotW = plotW / items.length;
        const barW = Math.min(54, slotW * 0.62);

        const parts = [];
        // Subtle zone fills separating кКал (column 0) and БЖУ (columns 1..3)
        parts.push('<rect x="' + padL + '" y="' + padT + '" width="' + slotW.toFixed(1) + '" height="' + plotH.toFixed(1) + '" rx="4" fill="rgba(239,68,68,0.06)" />');
        parts.push('<rect x="' + (padL + slotW).toFixed(1) + '" y="' + padT + '" width="' + (slotW * 3).toFixed(1) + '" height="' + plotH.toFixed(1) + '" rx="4" fill="rgba(148,163,184,0.035)" />');

        // Axis titles directly above left and right axes
        parts.push('<text x="' + (padL - 4) + '" y="' + (padT - 18) + '" text-anchor="end" fill="rgba(248,113,113,0.95)" font-size="13.5" font-weight="700" font-family="inherit">кКал</text>');
        parts.push('<text x="' + (W - padR + 4) + '" y="' + (padT - 18) + '" text-anchor="start" fill="rgba(203,213,225,0.95)" font-size="13.5" font-weight="700" font-family="inherit">БЖУ (г)</text>');

        // Subtle baseline only (no extra tick numbers on axes)
        parts.push('<line x1="' + padL + '" y1="' + baseY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + baseY.toFixed(1) + '" stroke="rgba(148,163,184,0.22)" stroke-width="1" />');

        // Collect target labels and overlay lines/caps so dashed lines are drawn ABOVE all bars
        const rightLabels = [];
        const overlayLines = [];
        const overlayTexts = [];

        items.forEach((it, idx) => {
          const cx = padL + slotW * (idx + 0.5);
          const yFn = it.axis === 'left' ? yForLeft : yForRight;
          const barY = yFn(it.actual);
          const barH = Math.max(2, baseY - barY);

          parts.push('<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + barY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" rx="5" fill="' + it.barColor + '" fill-opacity="0.88" />');

          const valLabel = it.key === 'kcal' ? String(Math.round(it.actual)) : String(Math.round(it.actual * 10) / 10);
          const targetY = it.hasTarget ? yFn(it.target) : barY;
          const topEdgeY = it.hasTarget ? Math.min(barY, targetY) : barY;
          const labelY = Math.max(padT + 13, topEdgeY - 11);

          if (it.hasTarget) {
            const barLeft = cx - barW / 2 - 4;
            const barRight = cx + barW / 2 + 4;
            if (it.axis === 'left') {
              // Dashed line from left axis to bar (above bars)
              overlayLines.push('<line x1="' + padL + '" y1="' + targetY.toFixed(1) + '" x2="' + barLeft.toFixed(1) + '" y2="' + targetY.toFixed(1) + '" stroke="' + it.lineColor + '" stroke-width="1.8" stroke-dasharray="4 3" stroke-opacity="0.95" />');
              // Solid cap over bar
              overlayLines.push('<line x1="' + barLeft.toFixed(1) + '" y1="' + targetY.toFixed(1) + '" x2="' + barRight.toFixed(1) + '" y2="' + targetY.toFixed(1) + '" stroke="' + it.lineColor + '" stroke-width="2.4" stroke-linecap="round" />');
              // Target label on left axis
              const tText = String(Math.round(it.target));
              overlayTexts.push('<text x="' + (padL - 6) + '" y="' + (targetY + 4).toFixed(1) + '" text-anchor="end" fill="' + it.lineColor + '" font-size="13" font-weight="700" font-family="inherit">' + tText + '</text>');
            } else {
              // Dashed line from bar to right axis (drawn above subsequent bars with crisp contrast)
              overlayLines.push('<line x1="' + barRight.toFixed(1) + '" y1="' + targetY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + targetY.toFixed(1) + '" stroke="rgba(15,23,42,0.72)" stroke-width="3.2" stroke-dasharray="4 3" />');
              overlayLines.push('<line x1="' + barRight.toFixed(1) + '" y1="' + targetY.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + targetY.toFixed(1) + '" stroke="' + it.lineColor + '" stroke-width="1.8" stroke-dasharray="4 3" stroke-opacity="0.95" />');
              // Solid cap over bar
              overlayLines.push('<line x1="' + barLeft.toFixed(1) + '" y1="' + targetY.toFixed(1) + '" x2="' + barRight.toFixed(1) + '" y2="' + targetY.toFixed(1) + '" stroke="' + it.lineColor + '" stroke-width="2.4" stroke-linecap="round" />');
              rightLabels.push({ y: targetY, color: it.lineColor, text: String(Math.round(it.target)) });
            }
          }

          overlayTexts.push('<text x="' + cx.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" fill="#f8fafc" stroke="rgba(15,23,42,0.95)" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-size="13.5" font-weight="700" font-family="inherit">' + valLabel + '</text>');

          overlayTexts.push('<text x="' + cx.toFixed(1) + '" y="' + (baseY + 19).toFixed(1) + '" text-anchor="middle" fill="#e2e8f0" font-size="13.5" font-weight="600" font-family="inherit">' + it.label + '</text>');

          if (it.hasTarget) {
            const pct = Math.round(((it.actual - it.target) / it.target) * 100);
            const pctStr = (pct >= 0 ? '+' : '') + pct + '%';
            const pctColor = Math.abs(pct) <= 10 ? '#34d399' : (pct > 0 ? '#fbbf24' : '#93c5fd');
            overlayTexts.push('<text x="' + cx.toFixed(1) + '" y="' + (baseY + 36).toFixed(1) + '" text-anchor="middle" fill="' + pctColor + '" font-size="12" font-weight="600" font-family="inherit">' + pctStr + '</text>');
          }
        });

        // Draw overlay lines and labels on top of all bars
        overlayLines.forEach((l) => parts.push(l));
        overlayTexts.forEach((tx) => parts.push(tx));

        // De-overlap right-axis target labels
        rightLabels.sort((a, b) => a.y - b.y);
        const minGap = 16;
        for (let i = 1; i < rightLabels.length; i++) {
          if (rightLabels[i].y - rightLabels[i - 1].y < minGap) {
            rightLabels[i].y = rightLabels[i - 1].y + minGap;
          }
        }
        rightLabels.forEach((lbl) => {
          parts.push('<text x="' + (W - padR + 6) + '" y="' + (lbl.y + 4).toFixed(1) + '" text-anchor="start" fill="' + lbl.color + '" font-size="13" font-weight="700" font-family="inherit">' + lbl.text + '</text>');
        });

        svg.innerHTML = parts.join('');
      }

      function parseDietDateToUtcDay_(raw) {
        const s = String(raw || '').trim();
        let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (m) return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
        m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return NaN;
      }

      function renderDietKbjuChart_(targetsCache) {
        const svg = document.getElementById('dietKbjuChartSvg');
        if (!svg) return;
        renderDietKbjuChartToSvg_(svg, targetsCache, null, 1);
      }

      function renderDietKbju7dChart_(targetsCache) {
        const svg = document.getElementById('dietKbju7dChartSvg');
        if (!svg) return;
        const captionEl = document.getElementById('dietKbju7dRangeCaption');
        const modeSelect = document.getElementById('dietKbju7dModeSelect');
        const rawMode = modeSelect ? String(modeSelect.value || 'avg_incl') : 'avg_incl';
        const mode = ['avg_incl', 'avg_excl', 'total_incl', 'total_excl'].includes(rawMode) ? rawMode : 'avg_incl';
        const includeToday = mode.endsWith('_incl');
        const isTotal = mode.startsWith('total_');

        const rows = (() => {
          try {
            if (typeof dietSheetRows !== 'undefined' && Array.isArray(dietSheetRows) && dietSheetRows.length) return dietSheetRows.slice();
          } catch (_) {}
          if (Array.isArray(window.dietSheetRows) && window.dietSheetRows.length) return window.dietSheetRows.slice();
          try {
            if (typeof collectDietHistoryRows_ === 'function') return collectDietHistoryRows_();
          } catch (_) {}
          return [];
        })();

        const dateInp = document.getElementById('dietDate');
        const selectedDay = dateInp ? parseDietDateToUtcDay_(dateInp.value) : NaN;

        const entriesMap = new Map();
        rows.forEach((r) => {
          const dRaw = (typeof getRowFieldCI === 'function')
            ? getRowFieldCI(r, ['дата', 'date'])
            : (r && (r['дата'] || r.date));
          const dayMs = parseDietDateToUtcDay_(dRaw);
          if (!Number.isFinite(dayMs)) return;
          if (entriesMap.has(dayMs)) return;
          const kcal = parseDietNum_((typeof getRowFieldCI === 'function') ? getRowFieldCI(r, ['ккал', 'kcal']) : r.kcal);
          const protein = parseDietNum_((typeof getRowFieldCI === 'function') ? getRowFieldCI(r, ['белки', 'protein']) : r.protein);
          const fat = parseDietNum_((typeof getRowFieldCI === 'function') ? getRowFieldCI(r, ['жиры', 'fat']) : r.fat);
          const carbs = parseDietNum_((typeof getRowFieldCI === 'function') ? getRowFieldCI(r, ['углеводы', 'carbs']) : r.carbs);
          entriesMap.set(dayMs, { dayMs, kcal, protein, fat, carbs });
        });

        // Merge live inputs for selectedDay (used when includeToday is true)
        if (Number.isFinite(selectedDay) && includeToday) {
          const liveKcalEl = document.getElementById('dietKcal') || document.getElementById('dietKcalInput');
          const liveProtEl = document.getElementById('dietProtein') || document.getElementById('dietProteinInput');
          const liveFatEl = document.getElementById('dietFat') || document.getElementById('dietFatInput');
          const liveCarbEl = document.getElementById('dietCarbs') || document.getElementById('dietCarbsInput');
          if (liveKcalEl || liveProtEl || liveFatEl || liveCarbEl) {
            const lk = liveKcalEl ? parseDietNum_(liveKcalEl.value) : 0;
            const lp = liveProtEl ? parseDietNum_(liveProtEl.value) : 0;
            const lf = liveFatEl ? parseDietNum_(liveFatEl.value) : 0;
            const lc = liveCarbEl ? parseDietNum_(liveCarbEl.value) : 0;
            entriesMap.set(selectedDay, {
              dayMs: selectedDay,
              kcal: Number.isFinite(lk) ? lk : 0,
              protein: Number.isFinite(lp) ? lp : 0,
              fat: Number.isFinite(lf) ? lf : 0,
              carbs: Number.isFinite(lc) ? lc : 0
            });
          }
        }

        const fmtDayRu_ = (ms) => {
          const dt = new Date(ms);
          const dd = String(dt.getUTCDate()).padStart(2, '0');
          const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
          const yyyy = String(dt.getUTCFullYear());
          return `${dd}.${mm}.${yyyy}`;
        };

        const dayMsLen = 86400000;
        const allEntries = Array.from(entriesMap.values()).sort((a, b) => b.dayMs - a.dayMs);
        const anchorDay = Number.isFinite(selectedDay) ? selectedDay : (allEntries.length ? allEntries[0].dayMs : NaN);

        let windowEntries = [];
        let startDayMs = NaN;
        let endDayMs = NaN;

        if (Number.isFinite(anchorDay)) {
          if (includeToday) {
            endDayMs = anchorDay;
            startDayMs = anchorDay - 6 * dayMsLen;
          } else {
            endDayMs = anchorDay - dayMsLen;
            startDayMs = anchorDay - 7 * dayMsLen;
          }
          windowEntries = allEntries.filter((e) => e.dayMs >= startDayMs && e.dayMs <= endDayMs);
        }

        const sums = windowEntries.reduce((acc, e) => {
          acc.kcal += e.kcal;
          acc.protein += e.protein;
          acc.fat += e.fat;
          acc.carbs += e.carbs;
          return acc;
        }, { kcal: 0, protein: 0, fat: 0, carbs: 0 });

        if (captionEl) {
          if (Number.isFinite(startDayMs) && Number.isFinite(endDayMs)) {
            const suffix = includeToday ? ' (вкл. текущий день)' : ' (без текущего дня)';
            captionEl.textContent = `с ${fmtDayRu_(startDayMs)} по ${fmtDayRu_(endDayMs)}${suffix} · дней: ${windowEntries.length} из 7`;
          } else {
            captionEl.textContent = '';
          }
        }

        if (isTotal) {
          renderDietKbjuChartToSvg_(svg, targetsCache, sums, 7);
        } else {
          const count = Math.max(1, windowEntries.length);
          const avgVals = {
            kcal: sums.kcal / count,
            protein: sums.protein / count,
            fat: sums.fat / count,
            carbs: sums.carbs / count
          };
          renderDietKbjuChartToSvg_(svg, targetsCache, avgVals, 1);
        }
      }
      const origUpdateDietActualColors_ = updateDietActualColors_;
      updateDietActualColors_ = function(targetsCache) {
        origUpdateDietActualColors_(targetsCache);
        layoutDietKbjuBoxes_();
      renderDietKbjuChart_();
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_();
        renderDietKbjuChart_(targetsCache);
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_(targetsCache);
      };

      ['kcal', 'protein', 'fat', 'carbs'].forEach((k) => {
        const inputEl = dietMainTargetInputs[k];
        if (inputEl) {
          inputEl.addEventListener('input', () => { layoutDietKbjuBoxes_(); renderDietKbjuChart_();
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_(); });
        }
      });

      window.addEventListener('resize', () => layoutDietKbjuBoxes_());
      layoutDietKbjuBoxes_();

      const dietTabSection = document.getElementById('tab-analytics');
      if (dietTabSection && typeof MutationObserver !== 'undefined') {
        let dietObsRaf = null;
        const dietObserver = new MutationObserver(() => {
          if (dietObsRaf) return;
          dietObsRaf = requestAnimationFrame(() => {
            dietObsRaf = null;
            updateDietActualColors_();
          });
        });
        dietObserver.observe(dietTabSection, { attributes: true, subtree: true, attributeFilter: ['value'] });
      }

      const modeSelect7d = document.getElementById('dietKbju7dModeSelect');
      if (modeSelect7d) {
        modeSelect7d.addEventListener('change', () => {
          if (typeof refreshDietChartNow_ === 'function') {
            refreshDietChartNow_();
          } else if (typeof renderDietKbju7dChart_ === 'function') {
            renderDietKbju7dChart_();
          }
        });
      }

      const refreshDietChartNow_ = () => {
        if (typeof updateDietActualColors_ === 'function') updateDietActualColors_();
        if (typeof renderDietKbjuChart_ === 'function') renderDietKbjuChart_();
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_();
        if (typeof renderDietChartsView_ === 'function') {
          try { renderDietChartsView_(); } catch (_) {}
        }
      };
      ['dietKcal', 'dietProtein', 'dietFat', 'dietCarbs', 'dietKcalInput', 'dietProteinInput', 'dietFatInput', 'dietCarbsInput'].forEach((id) => {
        const inp = document.getElementById(id);
        if (inp) {
          inp.addEventListener('input', () => {
            refreshDietChartNow_();
            setTimeout(refreshDietChartNow_, 80);
          });
          inp.addEventListener('change', () => {
            refreshDietChartNow_();
            setTimeout(refreshDietChartNow_, 80);
          });
        }
      });
      document.addEventListener('click', (ev) => {
        const el = ev && ev.target ? ev.target.closest('[data-tab="diet"], #btnCalculateDietKbju, #btnSaveDiet, #btnEditCompletedDiet') : null;
        if (el) {
          refreshDietChartNow_();
          setTimeout(refreshDietChartNow_, 150);
          setTimeout(refreshDietChartNow_, 600);
        }
      });
      window.addEventListener('load', () => {
        refreshDietChartNow_();
        setTimeout(refreshDietChartNow_, 250);
      });
      /* v2.389: removed 1000ms setInterval chart polling; charts refresh on events only */

      if (btnOpenDietSettings) {
        btnOpenDietSettings.addEventListener('click', () => {
          applyDietTargetsUI();
          if (typeof openModal === 'function') {
            openModal('dietSettingsModal');
          } else {
            const modalEl = document.getElementById('dietSettingsModal');
            if (modalEl) modalEl.classList.remove('hidden');
          }
        });
      }

      const dietSubtabBtns = Array.from(document.querySelectorAll('[data-diet-subtab]'));
      const btnDietSubtabToday = document.getElementById('btnDietSubtabToday');
      const dietViewToday = document.getElementById('dietViewToday');
      const dietViewHistory = document.getElementById('dietViewHistory');
      const dietViewCharts = document.getElementById('dietViewCharts');
      const dietViewRecipes = document.getElementById('dietViewRecipes');
      const btnReloadDiet = document.getElementById('btnReloadDiet');
      const dietHistoryListEl = document.getElementById('dietHistoryList');
      const dietHistoryChartSvg = document.getElementById('dietHistoryChartSvg');
      const dietHistoryChartSummary = document.getElementById('dietHistoryChartSummary');
      let activeDietSubtab = 'today';
      let activeDietChartMetric = 'kcal';

      const formatTodayRu_ = () => {
        const now = new Date();
        const dd = String(now.getDate()).padStart(2, '0');
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const yyyy = now.getFullYear();
        return `${dd}.${mm}.${yyyy}`;
      };

      const parseDietDateSortKey_ = (raw) => {
        const s = String(raw || '').trim();
        const m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (m) return Number(m[3] + m[2] + m[1]);
        const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (iso) return Number(iso[1] + iso[2] + iso[3]);
        return 0;
      };

      const collectDietHistoryRows_ = () => {
        const rows = (typeof dietSheetRows !== 'undefined' && Array.isArray(dietSheetRows)) ? dietSheetRows.slice() : [];
        const map = (typeof readDietMap === 'function') ? readDietMap() : {};
        const seen = new Set(rows.map(r => normalizeDietKey(getRowFieldCI(r, ['дата', 'date']))).filter(Boolean));
        Object.keys(map || {}).forEach((k) => {
          const entry = map[k];
          if (!entry) return;
          const dk = normalizeDietKey(entry.date || k);
          if (dk && !seen.has(dk)) {
            seen.add(dk);
            rows.push({
              'дата': entry.date || k,
              'кКал': entry.kcal || '',
              'Белки': entry.protein || '',
              'Жиры': entry.fat || '',
              'Углеводы': entry.carbs || '',
              'Рацион': entry.text || ''
            });
          }
        });
        return rows.sort((a, b) => {
          const ka = parseDietDateSortKey_(getRowFieldCI(a, ['дата', 'date']));
          const kb = parseDietDateSortKey_(getRowFieldCI(b, ['дата', 'date']));
          return kb - ka;
        });
      };

      let expandedDietHistoryKeys = new Set();

      var escapeHtmlDiet_ = window.escapeHtmlDiet_ || ((s) => String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;'));
      window.escapeHtmlDiet_ = escapeHtmlDiet_;

      const DIET_HISTORY_SETTINGS_KEY = 'workout_pwa_diet_history_settings_v1';
      let dietHistorySettings_ = (() => {
        try {
          const raw = localStorage.getItem(DIET_HISTORY_SETTINGS_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            return {
              sort: p && p.sort === 'asc' ? 'asc' : 'desc',
              dateFrom: p && typeof p.dateFrom === 'string' ? p.dateFrom : '',
              dateTo: p && typeof p.dateTo === 'string' ? p.dateTo : ''
            };
          }
        } catch (_) {}
        return { sort: 'desc', dateFrom: '', dateTo: '' };
      })();

      const saveDietHistorySettings_ = (cfg) => {
        dietHistorySettings_ = {
          sort: cfg && cfg.sort === 'asc' ? 'asc' : 'desc',
          dateFrom: cfg && typeof cfg.dateFrom === 'string' ? cfg.dateFrom : '',
          dateTo: cfg && typeof cfg.dateTo === 'string' ? cfg.dateTo : ''
        };
        try {
          localStorage.setItem(DIET_HISTORY_SETTINGS_KEY, JSON.stringify(dietHistorySettings_));
        } catch (_) {}
      };

      const parseDietRowIsoDate_ = (r) => {
        const raw = String(getRowFieldCI(r, ['дата', 'date']) || '').trim();
        const mRu = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (mRu) {
          return `${mRu[3]}-${mRu[2].padStart(2, '0')}-${mRu[1].padStart(2, '0')}`;
        }
        const mIso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (mIso) {
          return `${mIso[1]}-${mIso[2].padStart(2, '0')}-${mIso[3].padStart(2, '0')}`;
        }
        return '';
      };

      const renderDietHistoryView_ = () => {
        try {
          const rawCfg = localStorage.getItem(DIET_HISTORY_SETTINGS_KEY);
          if (rawCfg) {
            const p = JSON.parse(rawCfg);
            dietHistorySettings_ = {
              sort: p && p.sort === 'asc' ? 'asc' : 'desc',
              dateFrom: p && typeof p.dateFrom === 'string' ? p.dateFrom : '',
              dateTo: p && typeof p.dateTo === 'string' ? p.dateTo : ''
            };
          }
        } catch (_) {}
        if (!dietHistoryListEl) return;
        const allRows = collectDietHistoryRows_();
        const fromIso = dietHistorySettings_.dateFrom || '';
        const toIso = dietHistorySettings_.dateTo || '';
        const filtered = allRows.filter((r) => {
          if (!fromIso && !toIso) return true;
          const iso = parseDietRowIsoDate_(r);
          if (!iso) return false;
          if (fromIso && iso < fromIso) return false;
          if (toIso && iso > toIso) return false;
          return true;
        });
        const rows = dietHistorySettings_.sort === 'asc' ? filtered.slice().reverse() : filtered.slice();
        const badge = document.getElementById('dietHistoryCountBadge');
        if (badge) badge.textContent = `Записей: ${rows.length}`;
        if (!rows.length) {
          dietHistoryListEl.innerHTML = '<div class="meta-line">Нет записей рациона по выбранным параметрам.</div>';
          return;
        }
        dietHistoryListEl.innerHTML = rows.slice(0, 120).map((r) => {
          const d = String(getRowFieldCI(r, ['дата', 'date']) || '').trim();
          const key = normalizeDietKey(d) || d;
          const isOpen = expandedDietHistoryKeys.has(key);
          const kcal = sanitizeDietNumStr_(getRowFieldCI(r, ['ккал', 'kcal'])) || '—';
          const p = sanitizeDietNumStr_(getRowFieldCI(r, ['белки', 'protein'])) || '—';
          const f = sanitizeDietNumStr_(getRowFieldCI(r, ['жиры', 'fat'])) || '—';
          const c = sanitizeDietNumStr_(getRowFieldCI(r, ['углеводы', 'carbs'])) || '—';
          const txt = String(getRowFieldCI(r, ['рацион', 'text']) || '').trim();
          return `
            <div class="sub-card" data-diet-history-key="${escapeHtmlDiet_(key)}" style="margin:0;padding:6px 12px;border-radius:10px;border:1px solid var(--border);background:rgba(15,23,42,0.55);">
              <button type="button" data-diet-history-toggle="${escapeHtmlDiet_(key)}" aria-expanded="${isOpen ? 'true' : 'false'}" style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;background:none;border:none;padding:0;color:inherit;cursor:pointer;text-align:left;min-width:0;">
                <strong style="font-size:14px;white-space:nowrap;flex-shrink:0;">${escapeHtmlDiet_(d || 'Без даты')}</strong>
                <span style="display:inline-flex;gap:8px;align-items:center;flex-wrap:nowrap;justify-content:flex-end;min-width:0;flex:1 1 auto;">
                  <span class="meta-line" style="margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;">${escapeHtmlDiet_(kcal)} ккал · Б ${escapeHtmlDiet_(p)} / Ж ${escapeHtmlDiet_(f)} / У ${escapeHtmlDiet_(c)}</span>
                  <span style="color:var(--accent,#38bdf8);font-size:12px;line-height:1;white-space:nowrap;flex-shrink:0;">${isOpen ? '▲' : '▼'}</span>
                </span>
              </button>
              <div class="${isOpen ? '' : 'hidden'}" style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.18);">
                <div style="white-space:pre-wrap;line-height:1.5;font-size:13.5px;color:var(--text,#e2e8f0);">${txt ? escapeHtmlDiet_(txt) : '<span class="meta-line">Текст рациона не заполнен.</span>'}</div>
                <div class="row" style="justify-content:flex-end;margin-top:10px;">
                  <button type="button" class="secondary small" data-diet-history-open-date="${escapeHtmlDiet_(d)}">Открыть на вкладке «Сегодня»</button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      };
      window.renderDietHistoryView_ = renderDietHistoryView_;

      const DIET_CHART_METRICS_KEY = 'workout_pwa_diet_chart_metrics_v1';
      const DIET_CHART_METRIC_ORDER = ['kcal', 'protein', 'fat', 'carbs', 'weight', 'bodyFat'];
      const DIET_CHART_META = {
        kcal: { label: 'кКал', fields: ['ккал', 'kcal'], color: '#ef4444', targetKey: 'kcal', kind: 'diet', unit: 'ккал' },
        protein: { label: 'Белки (г)', fields: ['белки', 'protein'], color: '#94a3b8', targetKey: 'protein', kind: 'diet', unit: 'г' },
        fat: { label: 'Жиры (г)', fields: ['жиры', 'fat'], color: '#eab308', targetKey: 'fat', kind: 'diet', unit: 'г' },
        carbs: { label: 'Углеводы (г)', fields: ['углеводы', 'carbs'], color: '#14b8a6', targetKey: 'carbs', kind: 'diet', unit: 'г' },
        weight: { label: 'Вес (кг)', fields: ['вес', 'weight'], color: '#38bdf8', targetKey: '', kind: 'meas', unit: 'кг' },
        bodyFat: { label: '% жира', fields: ['процент жира', 'жир %', 'bodyfat', 'body_fat'], color: '#a855f7', targetKey: '', kind: 'meas', unit: '%' }
      };

      const collectMeasurementMapForDietChart_ = () => {
        let rows = [];
        if (typeof measurementsHistoryRows !== 'undefined' && Array.isArray((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : [])) && (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []).length) {
          rows = (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []);
        } else {
          try {
            const raw = localStorage.getItem(STORAGE_KEYS && STORAGE_KEYS.measurementsCache ? STORAGE_KEYS.measurementsCache : 'workout_pwa_measurements_cache_v1');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) rows = parsed;
              else if (parsed && Array.isArray(parsed.rows)) rows = parsed.rows;
            }
          } catch (_) {}
        }
        const map = {};
        rows.forEach((r) => {
          if (!r || typeof r !== 'object') return;
          const dRaw = getRowFieldCI(r, ['дата', 'date']) || '';
          const dKey = normalizeDietChartDateKey_(dRaw);
          if (!dKey) return;
          const wRaw = getRowFieldCI(r, ['вес', 'weight', 'вес (кг)']);
          const bfRaw = getRowFieldCI(r, ['процент жира', 'примерный процент жира', 'жир %', 'bodyfat', 'body_fat']);
          const parseNum = (v) => {
            if (v === null || v === undefined || v === '') return null;
            const n = parseFloat(String(v).replace(/\s+/g, '').replace(',', '.'));
            return Number.isFinite(n) && n > 0 ? n : null;
          };
          map[dKey] = {
            weight: parseNum(wRaw),
            bodyFat: parseNum(bfRaw)
          };
        });
        return map;
      };

      const loadSelectedDietChartMetrics_ = () => {
        try {
          const raw = localStorage.getItem(DIET_CHART_METRICS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const valid = parsed.filter(k => DIET_CHART_METRIC_ORDER.includes(k));
              if (valid.length > 0) return valid;
            }
          }
        } catch (e) {}
        return ['kcal'];
      };

      let selectedDietChartMetrics = loadSelectedDietChartMetrics_();

      const saveSelectedDietChartMetrics_ = (arr) => {
        const valid = Array.isArray(arr) ? arr.filter(k => DIET_CHART_METRIC_ORDER.includes(k)) : [];
        selectedDietChartMetrics = valid.length > 0 ? valid : ['kcal'];
        try {
          localStorage.setItem(DIET_CHART_METRICS_KEY, JSON.stringify(selectedDietChartMetrics));
        } catch (e) {}
      };

      let dietChartSelectedIdx_ = -1;
      let dietChartLastRows_ = [];
      let dietChartLastSeries_ = [];
      let dietChartDragging_ = false;

      const toIsoDateDietChart_ = (ruStr) => {
        const m = String(ruStr || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (!m) return '';
        return `${m[3]}-${m[2]}-${m[1]}`;
      };

      const fromIsoDateDietChart_ = (isoStr) => {
        const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return '';
        return `${m[3]}.${m[2]}.${m[1]}`;
      };

      const normalizeDietChartDateKey_ = (raw) => {
        const s = String(raw || '').trim();
        const mRu = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        if (mRu) return `${mRu[1].padStart(2,'0')}.${mRu[2].padStart(2,'0')}.${mRu[3]}`;
        const mIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (mIso) return `${mIso[3].padStart(2,'0')}.${mIso[2].padStart(2,'0')}.${mIso[1]}`;
        return s;
      };

      const bindDietChartDateControls_ = (rows, metricsToDraw) => {
        const textInp = document.getElementById('dietChartDateInput');
        const pickerBtn = document.getElementById('btnOpenDietChartDatePicker');
        const nativePicker = document.getElementById('dietChartDatePicker');
        if (!textInp) return;

        const applyTypedDate = (rawVal) => {
          const key = normalizeDietChartDateKey_(rawVal);
          if (!key) return;
          const foundIdx = rows.findIndex((r) => normalizeDietChartDateKey_(getRowFieldCI(r, ['дата', 'date'])) === key);
          if (foundIdx !== -1) {
            dietChartSelectedIdx_ = foundIdx;
            renderDietChartsView_(metricsToDraw);
          }
        };

        textInp.addEventListener('change', () => applyTypedDate(textInp.value));
        textInp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            applyTypedDate(textInp.value);
          }
        });

        if (pickerBtn && nativePicker) {
          pickerBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            const iso = toIsoDateDietChart_(textInp.value);
            if (iso) nativePicker.value = iso;
            if (typeof nativePicker.showPicker === 'function') {
              nativePicker.showPicker();
            } else {
              nativePicker.click();
            }
          });
          nativePicker.addEventListener('change', () => {
            const ru = fromIsoDateDietChart_(nativePicker.value);
            if (ru) {
              textInp.value = ru;
              applyTypedDate(ru);
            }
          });
        }
      };

      const renderDietChartInspector_ = (rows, seriesData, idx) => {
        if (!dietHistoryChartSummary || !rows || !rows.length) return;
        const safeIdx = Math.max(0, Math.min(rows.length - 1, idx));
        const row = rows[safeIdx] || {};
        const dateStr = normalizeDietChartDateKey_(getRowFieldCI(row, ['дата', 'date']) || '');
        const isoStr = toIsoDateDietChart_(dateStr);

        const cards = seriesData.map((s) => {
          const val = Number(s.vals[safeIdx] || 0);
          const isMeas = s.meta.kind === 'meas';
          const factStr = s.key === 'kcal' ? String(Math.round(val)) : (val > 0 ? val.toFixed(1) : '—');
          const targetNum = Number(s.target) || 0;
          const targetStr = (!isMeas && targetNum > 0) ? String(Math.round(targetNum)) : '';
          const factColor = isMeas
            ? s.meta.color
            : ((typeof getKbjuActualColor_ === 'function')
                ? (getKbjuActualColor_(val, targetNum > 0 ? targetNum : '') || '#c084fc')
                : '#c084fc');
          const unitSuffix = isMeas && factStr !== '—' ? ` ${s.meta.unit}` : '';
          const targetPart = targetStr
            ? `<span class="diet-chart-stat-target-slash">/ ${targetStr}</span>`
            : '';
          return `
            <div class="diet-chart-stat-card" style="border-color: ${s.meta.color}44;">
              <span class="diet-chart-stat-title">
                <span class="diet-chart-stat-dot" style="background:${s.meta.color};"></span>
                <span>${s.meta.label}</span>
              </span>
              <span class="diet-chart-stat-nums">
                <span style="color:${factColor};">${factStr}${unitSuffix}</span>
                ${targetPart}
              </span>
            </div>
          `;
        }).join('');

        dietHistoryChartSummary.innerHTML = `
          <div class="diet-chart-date-bar" style="grid-column: 1 / -1;">
            <span class="date-input-wrap">
              <input id="dietChartDateInput" type="text" class="date-text-input" aria-label="дата графика рациона" placeholder="ДД.ММ.ГГГГ" inputmode="numeric" autocomplete="off" value="${dateStr}" />
              <button id="btnOpenDietChartDatePicker" type="button" class="calendar-trigger-btn" title="Выбрать дату в календаре" aria-label="Выбрать дату в календаре">📅</button>
              <input id="dietChartDatePicker" type="date" class="hidden-date-picker" tabindex="-1" value="${isoStr}" />
            </span>
          </div>
          ${cards}
        `;

        const activeMetrics = seriesData.map(s => s.key);
        bindDietChartDateControls_(rows, activeMetrics);
      };

      const renderDietChartsView_ = (metricsArg) => {
        if (!dietHistoryChartSvg) return;
        const activeMetrics = (Array.isArray(metricsArg) && metricsArg.length > 0)
          ? metricsArg.filter(k => DIET_CHART_METRIC_ORDER.includes(k))
          : selectedDietChartMetrics;
        const metricsToDraw = activeMetrics.length > 0 ? activeMetrics : ['kcal'];

        const rows = collectDietHistoryRows_().slice(0, 21).reverse();
        if (!rows.length) {
          dietHistoryChartSvg.innerHTML = '<text x="340" y="155" text-anchor="middle" fill="#cbd5e1" font-size="15">Нет данных для графика</text>';
          if (dietHistoryChartSummary) dietHistoryChartSummary.innerHTML = '';
          return;
        }

        const measMap = collectMeasurementMapForDietChart_();
        let lastWeight = null;
        let lastBodyFat = null;
        const measByRow = rows.map((r) => {
          const dKey = normalizeDietChartDateKey_(getRowFieldCI(r, ['дата', 'date']) || '');
          const entry = measMap[dKey] || {};
          if (entry.weight != null) lastWeight = entry.weight;
          if (entry.bodyFat != null) lastBodyFat = entry.bodyFat;
          return { weight: lastWeight, bodyFat: lastBodyFat };
        });

        const seriesData = metricsToDraw.map((mKey) => {
          const meta = DIET_CHART_META[mKey];
          const targetEl = meta.targetKey ? (dietTargetInputs && dietTargetInputs[meta.targetKey]) : null;
          const target = Number(targetEl && targetEl.value) || 0;
          const vals = rows.map((r, rIdx) => {
            if (meta.kind === 'meas') {
              const v = measByRow[rIdx] ? measByRow[rIdx][mKey] : null;
              return Number.isFinite(v) ? v : 0;
            }
            const rawVal = getRowFieldCI(r, meta.fields);
            const raw = isBogusDietValue_(rawVal) ? '' : String(rawVal || '').replace(/\s+/g, '').replace(',', '.');
            const n = raw ? parseFloat(raw) : 0;
            return Number.isFinite(n) ? n : 0;
          });
          return { key: mKey, meta, target, vals };
        });

        dietChartLastRows_ = rows;
        dietChartLastSeries_ = seriesData;
        if (dietChartSelectedIdx_ < 0 || dietChartSelectedIdx_ >= rows.length) {
          dietChartSelectedIdx_ = rows.length - 1;
        }

        const kcalSeries = seriesData.filter(s => s.key === 'kcal');
        const macroSeries = seriesData.filter(s => s.meta.kind === 'diet' && s.key !== 'kcal');
        const measSeries = seriesData.filter(s => s.meta.kind === 'meas');
        const weightSeries = seriesData.filter(s => s.key === 'weight');
        const bodyFatSeries = seriesData.filter(s => s.key === 'bodyFat');

        const hasKcal = kcalSeries.length > 0;
        const hasMeas = measSeries.length > 0;
        const hasMacro = macroSeries.length > 0;

        const computeDomain_ = (vals, targetVal, padRatio = 0.12) => {
          const pos = (vals || []).filter(v => Number.isFinite(v) && v > 0);
          if (!pos.length) return { min: 0, max: Math.max(1, targetVal || 1) };
          let minV = Math.min.apply(null, pos);
          let maxV = Math.max.apply(null, pos);
          if (targetVal > 0) {
            minV = Math.min(minV, targetVal);
            maxV = Math.max(maxV, targetVal);
          }
          const span = Math.max(1e-6, maxV - minV);
          const pad = span * padRatio;
          const domMin = Math.max(0, minV - pad);
          const domMax = maxV + pad;
          return { min: domMin, max: Math.max(domMin + 1, domMax) };
        };

        const kcalDom = hasKcal
          ? computeDomain_(kcalSeries.flatMap(s => s.vals), kcalSeries[0].target || 0, 0.12)
          : { min: 0, max: 1 };
        const macroDom = hasMacro
          ? computeDomain_(macroSeries.flatMap(s => s.vals), Math.max(0, ...macroSeries.map(s => s.target || 0)), 0.12)
          : { min: 0, max: 1 };
        const weightDom = weightSeries.length > 0
          ? computeDomain_(weightSeries.flatMap(s => s.vals), 0, 0.15)
          : { min: 0, max: 1 };
        const bodyFatDom = bodyFatSeries.length > 0
          ? computeDomain_(bodyFatSeries.flatMap(s => s.vals), 0, 0.15)
          : { min: 0, max: 1 };

        const padL = (hasKcal || weightSeries.length > 0) ? 74 : 28;
        const padR = (hasMacro || bodyFatSeries.length > 0) ? 70 : 28;
        const padT = 26, padB = 78;
        const w = 680, h = hasMeas ? 560 : 440;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const stepX = rows.length > 1 ? plotW / (rows.length - 1) : plotW;

        const activeBands = (hasKcal ? 1 : 0) + (hasMeas ? 1 : 0) + (hasMacro ? 1 : 0);
        const bandGap = activeBands > 1 ? 26 : 0;
        const usableH = plotH - bandGap * Math.max(0, activeBands - 1);

        let curTop = padT;
        const kcalBand = hasKcal
          ? { top: curTop, h: usableH * (activeBands === 3 ? 0.28 : (activeBands === 2 ? 0.44 : 1)) }
          : null;
        if (kcalBand) curTop += kcalBand.h + bandGap;

        const measBand = hasMeas
          ? { top: curTop, h: usableH * (activeBands === 3 ? 0.30 : (activeBands === 2 ? 0.56 : 1)) }
          : null;
        if (measBand) curTop += measBand.h + bandGap;

        const macroBand = hasMacro
          ? { top: curTop, h: Math.max(60, padT + plotH - curTop) }
          : null;

        const mapBandY_ = (band, dom, val, innerPadPx = 10) => {
          const usable = Math.max(12, band.h - innerPadPx * 2);
          const ratio = Math.max(0, Math.min(1, (val - dom.min) / (dom.max - dom.min)));
          return band.top + innerPadPx + usable * (1 - ratio);
        };

        const mapY_ = (sKey, val) => {
          if (sKey === 'kcal' && kcalBand) return mapBandY_(kcalBand, kcalDom, val, 10);
          if (sKey === 'weight' && measBand) return mapBandY_(measBand, weightDom, val, 10);
          if (sKey === 'bodyFat' && measBand) return mapBandY_(measBand, bodyFatDom, val, 10);
          if (macroBand) return mapBandY_(macroBand, macroDom, val, 10);
          if (kcalBand) return mapBandY_(kcalBand, kcalDom, val, 10);
          return mapBandY_(measBand, weightDom, val, 10);
        };

        dietHistoryChartSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);

        let svg = '';
        if (kcalBand) {
          svg += `<rect x="${padL}" y="${kcalBand.top.toFixed(1)}" width="${plotW}" height="${kcalBand.h.toFixed(1)}" fill="rgba(248,113,113,0.04)" rx="4"/>`;
        }
        if (measBand) {
          svg += `<rect x="${padL}" y="${measBand.top.toFixed(1)}" width="${plotW}" height="${measBand.h.toFixed(1)}" fill="rgba(56,189,248,0.045)" rx="4"/>`;
        }
        if (macroBand) {
          svg += `<rect x="${padL}" y="${macroBand.top.toFixed(1)}" width="${plotW}" height="${macroBand.h.toFixed(1)}" fill="rgba(148,163,184,0.03)" rx="4"/>`;
        }
        [kcalBand, measBand, macroBand].forEach((b, idx, arr) => {
          const next = arr.slice(idx + 1).find(Boolean);
          if (b && next) {
            const midY = (b.top + b.h + next.top) / 2;
            svg += `<line x1="${padL}" y1="${midY.toFixed(1)}" x2="${w - padR}" y2="${midY.toFixed(1)}" stroke="rgba(148,163,184,0.35)" stroke-width="1.2" stroke-dasharray="5 5"/>`;
          }
        });

        for (let i = 0; i <= 4; i++) {
          const y = padT + (plotH * i) / 4;
          svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.14)" stroke-width="1"/>`;
        }

        if (kcalBand) {
          [0, 0.5, 1].forEach((frac) => {
            const v = kcalDom.min + (kcalDom.max - kcalDom.min) * frac;
            const y = mapBandY_(kcalBand, kcalDom, v, 10);
            svg += `<text x="${padL - 10}" y="${(y + 5).toFixed(1)}" text-anchor="end" fill="#f87171" font-size="14.5" font-weight="700">${Math.round(v)}</text>`;
          });
        }
        if (measBand) {
          if (weightSeries.length > 0) {
            [0, 0.5, 1].forEach((frac) => {
              const v = weightDom.min + (weightDom.max - weightDom.min) * frac;
              const y = mapBandY_(measBand, weightDom, v, 10);
              svg += `<text x="${padL - 10}" y="${(y + 5).toFixed(1)}" text-anchor="end" fill="#38bdf8" font-size="14" font-weight="700">${v.toFixed(1)}кг</text>`;
            });
          }
          if (bodyFatSeries.length > 0) {
            [0, 0.5, 1].forEach((frac) => {
              const v = bodyFatDom.min + (bodyFatDom.max - bodyFatDom.min) * frac;
              const y = mapBandY_(measBand, bodyFatDom, v, 10);
              svg += `<text x="${w - padR + 10}" y="${(y + 5).toFixed(1)}" text-anchor="start" fill="#c084fc" font-size="14" font-weight="700">${v.toFixed(1)}%</text>`;
            });
          }
        }
        if (macroBand) {
          [0, 0.5, 1].forEach((frac) => {
            const v = macroDom.min + (macroDom.max - macroDom.min) * frac;
            const y = mapBandY_(macroBand, macroDom, v, 10);
            svg += `<text x="${w - padR + 10}" y="${(y + 5).toFixed(1)}" text-anchor="start" fill="#e2e8f0" font-size="14.5" font-weight="700">${Math.round(v)}</text>`;
          });
        }

        seriesData.forEach((s) => {
          if (s.target > 0) {
            const ty = mapY_(s.key, s.target);
            svg += `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="${s.meta.color}" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.72"/>`;
          }
        });

        const labelStep = Math.max(1, Math.ceil(rows.length / 9));
        rows.forEach((r, idx) => {
          const cx = rows.length > 1 ? padL + idx * stepX : padL + plotW / 2;
          const dLabel = String(getRowFieldCI(r, ['дата', 'date']) || '').slice(0, 5);
          if (idx % labelStep === 0 || idx === rows.length - 1) {
            const ly = padT + plotH + 18;
            svg += `<text x="${cx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="end" fill="#f1f5f9" font-size="15.5" font-weight="700" transform="rotate(-40 ${cx.toFixed(1)} ${ly.toFixed(1)})">${dLabel}</text>`;
          }
        });

        const selX = rows.length > 1 ? padL + dietChartSelectedIdx_ * stepX : padL + plotW / 2;
        svg += `<line x1="${selX.toFixed(1)}" y1="${padT}" x2="${selX.toFixed(1)}" y2="${(padT + plotH).toFixed(1)}" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="4 3" opacity="0.95"/>`;

        const orderedSeries = seriesData.slice().sort((a, b) => (a.key === 'kcal' ? 1 : -1) - (b.key === 'kcal' ? 1 : -1));
        orderedSeries.forEach((s) => {
          const pts = [];
          s.vals.forEach((v, idx) => {
            const cx = rows.length > 1 ? padL + idx * stepX : padL + plotW / 2;
            const cy = mapY_(s.key, v);
            pts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
          });
          if (pts.length > 1) {
            svg += `<polyline fill="none" stroke="${s.meta.color}" stroke-width="${s.key === 'kcal' ? '3' : '2.5'}" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>`;
          }
          s.vals.forEach((v, idx) => {
            const cx = rows.length > 1 ? padL + idx * stepX : padL + plotW / 2;
            const cy = mapY_(s.key, v);
            const isSel = idx === dietChartSelectedIdx_;
            svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isSel ? '6.2' : '3.8'}" fill="${s.meta.color}" stroke="${isSel ? '#f8fafc' : '#0f172a'}" stroke-width="${isSel ? '2' : '1.2'}"/>`;
          });
        });

        svg += `<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" data-diet-plot-hit="1"/>`;
        dietHistoryChartSvg.innerHTML = svg;

        const pickIndexFromClientX = (clientX) => {
          const rect = dietHistoryChartSvg.getBoundingClientRect();
          if (!rect.width) return dietChartSelectedIdx_;
          const vbX = ((clientX - rect.left) / rect.width) * w;
          const rel = rows.length > 1 ? (vbX - padL) / stepX : 0;
          return Math.max(0, Math.min(rows.length - 1, Math.round(rel)));
        };

        const onPointerDown = (ev) => {
          dietChartDragging_ = true;
          dietChartSelectedIdx_ = pickIndexFromClientX(ev.clientX);
          renderDietChartsView_(metricsToDraw);
        };
        const onPointerMove = (ev) => {
          if (!dietChartDragging_) return;
          const nextIdx = pickIndexFromClientX(ev.clientX);
          if (nextIdx !== dietChartSelectedIdx_) {
            dietChartSelectedIdx_ = nextIdx;
            renderDietChartsView_(metricsToDraw);
          }
        };
        const stopDrag = () => { dietChartDragging_ = false; };

        dietHistoryChartSvg.onpointerdown = onPointerDown;
        dietHistoryChartSvg.onpointermove = onPointerMove;
        dietHistoryChartSvg.onpointerup = stopDrag;
        dietHistoryChartSvg.onpointerleave = stopDrag;
        dietHistoryChartSvg.onpointercancel = stopDrag;

        renderDietChartInspector_(rows, seriesData, dietChartSelectedIdx_);
      };

      const setDietSubtab_ = (tabName, options = {}) => {
        activeDietSubtab = tabName || 'today';
        if (options.jumpToToday && dateInput) {
          dateInput.value = formatTodayRu_();
          dateInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
        dietSubtabBtns.forEach((btn) => {
          const isAct = btn.getAttribute('data-diet-subtab') === activeDietSubtab;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
        const dietDatePickerBar = document.getElementById('dietDatePickerBar');
        if (dietDatePickerBar) dietDatePickerBar.classList.toggle('hidden', activeDietSubtab !== 'today');
        if (dietViewToday) dietViewToday.classList.toggle('hidden', activeDietSubtab !== 'today');
        if (dietViewHistory) dietViewHistory.classList.toggle('hidden', activeDietSubtab !== 'history');
        if (dietViewCharts) dietViewCharts.classList.toggle('hidden', activeDietSubtab !== 'charts');
        if (dietViewRecipes) dietViewRecipes.classList.toggle('hidden', activeDietSubtab !== 'recipes');
        if (activeDietSubtab === 'history') renderDietHistoryView_();
        if (activeDietSubtab === 'charts') renderDietChartsView_(activeDietChartMetric);
        if (activeDietSubtab === 'recipes' && typeof renderRecipesList_ === 'function') renderRecipesList_();
        if (activeDietSubtab === 'recipes' && typeof window.syncRecipesFromSheet_ === 'function') window.syncRecipesFromSheet_();
        if (activeDietSubtab === 'today' && typeof refreshDietChartNow_ === 'function') {
          refreshDietChartNow_();
        }
      };

      dietSubtabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const sub = btn.getAttribute('data-diet-subtab') || 'today';
          setDietSubtab_(sub, { jumpToToday: false });
        });
      });

      if (dietHistoryListEl) {
        dietHistoryListEl.addEventListener('click', (ev) => {
          const openBtn = ev.target && ev.target.closest('[data-diet-history-open-date]');
          if (openBtn) {
            const pickedDate = openBtn.getAttribute('data-diet-history-open-date') || '';
            if (pickedDate && dateInput) {
              dateInput.value = pickedDate;
              dateInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
            setDietSubtab_('today', { jumpToToday: false });
            return;
          }
          const toggleBtn = ev.target && ev.target.closest('[data-diet-history-toggle]');
          if (!toggleBtn) return;
          const key = toggleBtn.getAttribute('data-diet-history-toggle') || '';
          if (!key) return;
          if (expandedDietHistoryKeys.has(key)) {
            expandedDietHistoryKeys.delete(key);
          } else {
            expandedDietHistoryKeys.add(key);
          }
          renderDietHistoryView_();
        });
      }

      const btnOpenDietChartSettings = document.getElementById('btnOpenDietChartSettingsModal');
      const dietChartSettingsError = document.getElementById('dietChartSettingsError');
      const btnSelectAllDietChartMetrics = document.getElementById('btnSelectAllDietChartMetrics');
      const btnSaveDietChartSettings = document.getElementById('btnSaveDietChartSettings');

      const syncDietChartModalCheckboxes_ = (metricsArr) => {
        const set = new Set(metricsArr);
        document.querySelectorAll('[data-diet-chart-metric-toggle]').forEach((cb) => {
          const k = cb.getAttribute('data-diet-chart-metric-toggle');
          cb.checked = set.has(k);
        });
        if (dietChartSettingsError) dietChartSettingsError.classList.add('hidden');
      };

      if (btnOpenDietChartSettings) {
        btnOpenDietChartSettings.addEventListener('click', () => {
          syncDietChartModalCheckboxes_(selectedDietChartMetrics);
          if (typeof openModal === 'function') {
            openModal('dietChartSettingsModal');
          } else {
            const m = document.getElementById('dietChartSettingsModal');
            if (m) m.classList.remove('hidden');
          }
        });
      }

      const btnClearDietChartMetrics = document.getElementById('btnClearDietChartMetrics');

      if (btnSelectAllDietChartMetrics) {
        btnSelectAllDietChartMetrics.addEventListener('click', () => {
          syncDietChartModalCheckboxes_(DIET_CHART_METRIC_ORDER);
        });
      }

      if (btnClearDietChartMetrics) {
        btnClearDietChartMetrics.addEventListener('click', () => {
          syncDietChartModalCheckboxes_([]);
          if (dietChartSettingsError) dietChartSettingsError.classList.remove('hidden');
        });
      }

      document.querySelectorAll('[data-diet-chart-metric-toggle]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const checkedCount = Array.from(document.querySelectorAll('[data-diet-chart-metric-toggle]')).filter(x => x.checked).length;
          if (dietChartSettingsError) {
            dietChartSettingsError.classList.toggle('hidden', checkedCount > 0);
          }
        });
      });

      if (btnSaveDietChartSettings) {
        btnSaveDietChartSettings.addEventListener('click', () => {
          const chosen = Array.from(document.querySelectorAll('[data-diet-chart-metric-toggle]'))
            .filter(cb => cb.checked)
            .map(cb => cb.getAttribute('data-diet-chart-metric-toggle'));
          if (!chosen.length) {
            if (dietChartSettingsError) dietChartSettingsError.classList.remove('hidden');
            return;
          }
          saveSelectedDietChartMetrics_(chosen);
          renderDietChartsView_(selectedDietChartMetrics);
          if (typeof closeModal === 'function') {
            closeModal('dietChartSettingsModal');
          } else {
            const m = document.getElementById('dietChartSettingsModal');
            if (m) m.classList.add('hidden');
          }
        });
      }

      if (btnReloadDiet) {
        btnReloadDiet.addEventListener('click', async () => {
          if (typeof setRefreshButtonBusy === 'function') setRefreshButtonBusy('btnReloadDiet', true);
          try {
            if (typeof fetchDietRowsFromSheet === 'function') {
              await fetchDietRowsFromSheet(true);
            }
            if (typeof syncDietDateState === 'function') syncDietDateState();
        try {
          const dEl = document.getElementById('dietDate');
          const dVal = dEl ? String(dEl.value || '').trim() : '';
          if (dVal && typeof isDietDateSaved_ === 'function' && isDietDateSaved_(dVal) && typeof setDietFieldsReadOnly === 'function') {
            setDietFieldsReadOnly(true);
          }
        } catch (_) {}
            if (typeof window.__dietSyncDateFromCache_ === 'function') window.__dietSyncDateFromCache_();
            if (typeof window.forceDietTextareaRepaint_ === 'function') window.forceDietTextareaRepaint_();
            if (typeof window.syncRecipesFromSheet_ === 'function') {
              await window.syncRecipesFromSheet_({ silent: true });
            }
            if (activeDietSubtab === 'history') renderDietHistoryView_();
            if (activeDietSubtab === 'charts') renderDietChartsView_(activeDietChartMetric);
            if (typeof refreshDietChartNow_ === 'function') refreshDietChartNow_();
          } catch (err) {
            if (typeof logMsg === 'function') logMsg('Ошибка обновления рациона: ' + (err && err.message ? err.message : err));
          } finally {
            if (typeof setRefreshButtonBusy === 'function') setRefreshButtonBusy('btnReloadDiet', false);
          }
        });
      }

      if (!window.__dietHistSettingsBound__) {
        window.__dietHistSettingsBound__ = true;
  const btnOpenDietHistSettings = document.getElementById('btnOpenDietHistorySettingsModal');
  const btnDietHistSortDesc = document.getElementById('btnDietHistSortDesc');
  const btnDietHistSortAsc = document.getElementById('btnDietHistSortAsc');
  const dietHistDateFromEl = document.getElementById('dietHistDateFrom');
  const dietHistDateToEl = document.getElementById('dietHistDateTo');
  const btnDietHistShowAll = document.getElementById('btnDietHistShowAll');
  const btnSaveDietHistSettings = document.getElementById('btnSaveDietHistorySettings');
  let draftDietHistSort_ = dietHistorySettings_.sort;

  const syncDietHistSortButtons_ = (sortMode) => {
    draftDietHistSort_ = sortMode === 'asc' ? 'asc' : 'desc';
    if (btnDietHistSortDesc) {
      btnDietHistSortDesc.className = draftDietHistSort_ === 'desc' ? 'small primary' : 'small secondary';
    }
    if (btnDietHistSortAsc) {
      btnDietHistSortAsc.className = draftDietHistSort_ === 'asc' ? 'small primary' : 'small secondary';
    }
  };

  const openDietHistorySettingsModal_ = () => {
    syncDietHistSortButtons_(dietHistorySettings_.sort);
    if (dietHistDateFromEl) dietHistDateFromEl.value = dietHistorySettings_.dateFrom || '';
    if (dietHistDateToEl) dietHistDateToEl.value = dietHistorySettings_.dateTo || '';
    const m = document.getElementById('dietHistorySettingsModal');
    if (typeof openModal === 'function') {
      openModal('dietHistorySettingsModal');
    } else if (m) {
      m.classList.remove('hidden');
    }
  };
  if (btnOpenDietHistSettings) {
    btnOpenDietHistSettings.addEventListener('click', openDietHistorySettingsModal_);
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target && ev.target.closest ? ev.target.closest('#btnOpenDietHistorySettingsModal') : null;
    if (t) {
      ev.preventDefault();
      openDietHistorySettingsModal_();
    }
  });
  if (btnDietHistSortDesc) btnDietHistSortDesc.addEventListener('click', () => syncDietHistSortButtons_('desc'));
  if (btnDietHistSortAsc) btnDietHistSortAsc.addEventListener('click', () => syncDietHistSortButtons_('asc'));
  if (btnDietHistShowAll) {
    btnDietHistShowAll.addEventListener('click', () => {
      syncDietHistSortButtons_('desc');
      if (dietHistDateFromEl) dietHistDateFromEl.value = '';
      if (dietHistDateToEl) dietHistDateToEl.value = '';
      saveDietHistorySettings_({ sort: 'desc', dateFrom: '', dateTo: '' });
      renderDietHistoryView_();
      if (typeof closeModal === 'function') closeModal('dietHistorySettingsModal');
    });
  }
  if (btnSaveDietHistSettings) {
    btnSaveDietHistSettings.addEventListener('click', () => {
      saveDietHistorySettings_({
        sort: draftDietHistSort_,
        dateFrom: dietHistDateFromEl ? dietHistDateFromEl.value : '',
        dateTo: dietHistDateToEl ? dietHistDateToEl.value : ''
      });
      renderDietHistoryView_();
      if (typeof closeModal === 'function') closeModal('dietHistorySettingsModal');
    });
  }

      }

      if (btnSaveDietTargets) {
        btnSaveDietTargets.addEventListener('click', () => {
          const next = {
            kcal: dietTargetInputs.kcal ? dietTargetInputs.kcal.value.trim() : '',
            protein: dietTargetInputs.protein ? dietTargetInputs.protein.value.trim() : '',
            fat: dietTargetInputs.fat ? dietTargetInputs.fat.value.trim() : '',
            carbs: dietTargetInputs.carbs ? dietTargetInputs.carbs.value.trim() : ''
          };
          localStorage.setItem(DIET_TARGETS_KEY, JSON.stringify(next));
          applyDietTargetsUI();
          if (typeof renderDietChartsView_ === 'function') renderDietChartsView_();
          if (typeof refreshDietChartNow_ === 'function') refreshDietChartNow_();
          if (typeof isLoggedIn === 'function' && isLoggedIn() && typeof callApi === 'function') {
            callApi('saveDiet', { targets: next })
              .then(() => {
                if (typeof logMsg === 'function') logMsg('Цели КБЖУ сохранены в таблицу (строка «цель»).');
              })
              .catch((err) => {
                if (typeof logMsg === 'function') logMsg(`Не удалось сохранить цели в таблицу: ${err && err.message ? err.message : err}`);
              });
          }
          if (typeof closeModal === 'function') {
            closeModal('dietSettingsModal');
          } else {
            const modalEl = document.getElementById('dietSettingsModal');
            if (modalEl) modalEl.classList.add('hidden');
          }
        });
      }

      if (btnResetDietTargets) {
        btnResetDietTargets.addEventListener('click', () => {
          localStorage.removeItem(DIET_TARGETS_KEY);
          applyDietTargetsUI();
          if (typeof closeModal === 'function') {
            closeModal('dietSettingsModal');
          } else {
            const modalEl = document.getElementById('dietSettingsModal');
            if (modalEl) modalEl.classList.add('hidden');
          }
        });
      }

      applyDietTargetsUI();

      let dietSheetRows = []; window.dietSheetRows = dietSheetRows;
      let dietLoadedOnce = false;
      let dietEditingKey = '';
      let dietSnapshotBeforeEdit = null;

      const normalizeDietKey = (raw) => {
        const s = String(raw || '').trim();
        if (!s) return '';
        if (typeof normalizeMeasurementDateKey === 'function') {
          const k = normalizeMeasurementDateKey(s);
          if (k) return k;
        }
        let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
        if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        m = s.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
        if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        return s.toLowerCase();
      };

      let _dietCacheMem = null;
      let _dietCacheRawMem = null;
      const readDietCache = () => {
        try {
          const raw = localStorage.getItem(STORAGE_KEYS.dietCache);
          if (_dietCacheMem !== null && raw === _dietCacheRawMem) {
            return _dietCacheMem;
          }
          const arr = raw ? JSON.parse(raw) : [];
          _dietCacheRawMem = raw;
          _dietCacheMem = Array.isArray(arr) ? arr : [];
          return _dietCacheMem;
        } catch (_) {
          return [];
        }
      };

      const writeDietCache = (rows, opts = {}) => {
        try {
          const arr = Array.isArray(rows) ? rows : [];
          if (arr.length === 0 && !(opts && opts.allowEmpty)) {
            const existing = readDietCache();
            if (Array.isArray(existing) && existing.length > 0) return;
          }
          const raw = JSON.stringify(arr);
          _dietCacheMem = arr;
          _dietCacheRawMem = raw;
          localStorage.setItem(STORAGE_KEYS.dietCache, raw);
        } catch (_) {}
      };

      const DIET_SAVED_DATES_KEY = 'workout_pwa_diet_saved_dates_v2_353';
      let _dietSavedDatesMem = null;
      const readDietSavedDates_ = () => {
        if (_dietSavedDatesMem && typeof _dietSavedDatesMem === 'object') return _dietSavedDatesMem;
        try {
          const raw = localStorage.getItem(DIET_SAVED_DATES_KEY);
          const obj = raw ? JSON.parse(raw) : {};
          _dietSavedDatesMem = (obj && typeof obj === 'object') ? obj : {};
        } catch (_) {
          _dietSavedDatesMem = {};
        }
        return _dietSavedDatesMem;
      };
      const markDietDateSaved_ = (dateRaw, hasText = true) => {
        const key = normalizeDietKey(dateRaw);
        if (!key) return;
        const map = readDietSavedDates_();
        if (hasText) {
          map[key] = Date.now();
        } else {
          delete map[key];
        }
        _dietSavedDatesMem = map;
        try { localStorage.setItem(DIET_SAVED_DATES_KEY, JSON.stringify(map)); } catch (_) {}
      };
      const isDietDateSaved_ = (dateRaw) => {
        const key = normalizeDietKey(dateRaw);
        if (!key) return false;
        const map = readDietSavedDates_();
        return Boolean(map && map[key]);
      };

      const reconcileDietSavedDatesWithRows_ = (rows) => {
        const list = Array.isArray(rows) ? rows : [];
        const validKeys = new Set();
        list.forEach(r => {
          if (!r || typeof r !== 'object') return;
          const d = r['дата'] !== undefined ? r['дата'] : r['date'];
          const txt = r['Рацион'] !== undefined ? r['Рацион'] : (r['рацион'] !== undefined ? r['рацион'] : r['text']);
          const k = normalizeDietKey(d);
          if (k && String(txt || '').trim()) {
            validKeys.add(k);
          }
        });
        const map = readDietSavedDates_();
        const nextMap = {};
        let changed = false;
        Object.keys(map || {}).forEach(k => {
          if (validKeys.has(k)) {
            nextMap[k] = map[k];
          } else {
            changed = true;
          }
        });
        validKeys.forEach(k => {
          if (!nextMap[k]) {
            nextMap[k] = Date.now();
            changed = true;
          }
        });
        if (changed || !_dietSavedDatesMem) {
          _dietSavedDatesMem = nextMap;
          try { localStorage.setItem(DIET_SAVED_DATES_KEY, JSON.stringify(nextMap)); } catch (_) {}
        }
      };
      window.reconcileDietSavedDatesWithRows_ = reconcileDietSavedDatesWithRows_;

      dietSheetRows = readDietCache(); window.dietSheetRows = dietSheetRows;
      reconcileDietSavedDatesWithRows_(dietSheetRows);

      const getRowFieldCI = (row, names) => {
        if (!row || typeof row !== 'object') return undefined;
        for (const n of names) {
          if (row[n] !== undefined) return row[n];
        }
        const lowerMap = {};
        Object.keys(row).forEach(k => {
          lowerMap[String(k || '').trim().toLowerCase()] = row[k];
        });
        for (const n of names) {
          const v = lowerMap[String(n || '').trim().toLowerCase()];
          if (v !== undefined) return v;
        }
        return undefined;
      };

      const findDietRowByDate = (dateRaw) => {
        const key = normalizeDietKey(dateRaw);
        if (!key) return null;
        return dietSheetRows.find(r => {
          if (!r || typeof r !== 'object') return false;
          const d = getRowFieldCI(r, ['дата', 'date']);
          return normalizeDietKey(d) === key;
        }) || null;
      };

            const forceDietDomSync_ = window.__forceDietDomSync_ = () => {
        try {
          const inp = document.getElementById('dietDate');
          const ta = document.getElementById('dietText');
          const hl = document.getElementById('dietTextHighlight');
          if (!inp || !ta) return;
          const rawDate = String(inp.value || '').trim();
          const key = (typeof normalizeDietKey === 'function') ? normalizeDietKey(rawDate) : rawDate;
          if (!key) return;

          const rows = (typeof dietSheetRows !== 'undefined' && Array.isArray(dietSheetRows) && dietSheetRows.length)
            ? dietSheetRows
            : (Array.isArray(window.__dietSheetRowsCache_) && window.__dietSheetRowsCache_.length
              ? window.__dietSheetRowsCache_
              : (typeof readDietCache === 'function' ? readDietCache() : []));

          const row = Array.isArray(rows)
            ? rows.find(r => r && typeof r === 'object' && normalizeDietKey(getRowFieldCI(r, ['дата', 'date'])) === key)
            : null;

          let nextText = '';
          let nextKcal = '';
          let nextP = '';
          let nextF = '';
          let nextC = '';

          if (row) {
            const rv = getRowFieldCI(row, ['Рацион', 'рацион', 'text']);
            nextText = rv !== undefined && rv !== null ? String(rv) : '';
            nextKcal = sanitizeDietNumStr_(getRowFieldCI(row, ['кКал', 'ккал', 'kcal']));
            nextP = sanitizeDietNumStr_(getRowFieldCI(row, ['Белки', 'белки', 'protein']));
            nextF = sanitizeDietNumStr_(getRowFieldCI(row, ['Жиры', 'жиры', 'fat']));
            nextC = sanitizeDietNumStr_(getRowFieldCI(row, ['Углеводы', 'углеводы', 'carbs']));
          } else {
            const map = (typeof readDietMap === 'function') ? readDietMap() : {};
            const dr = map && map[key];
            const valid = dr && typeof dr === 'object'
              && (!dr.savedDateKey || normalizeDietKey(dr.savedDateKey) === key)
              && (!dr.savedAt || (Date.now() - Number(dr.savedAt)) <= 24 * 60 * 60 * 1000);
            if (valid) {
              nextText = String(dr.text || '');
              nextKcal = String(dr.kcal || '');
              nextP = String(dr.protein || '');
              nextF = String(dr.fat || '');
              nextC = String(dr.carbs || '');
            }
          }

          if (ta.value !== nextText) {
            ta.value = nextText;
            ta.defaultValue = nextText;
          }
          if (dietKcal && dietKcal.value !== nextKcal) dietKcal.value = nextKcal;
          if (dietProtein && dietProtein.value !== nextP) dietProtein.value = nextP;
          if (dietFat && dietFat.value !== nextF) dietFat.value = nextF;
          if (dietCarbs && dietCarbs.value !== nextC) dietCarbs.value = nextC;

          if (hl) {
            hl.innerHTML = '';
            hl.style.display = 'none';
          }
          ta.classList.remove('has-recipe-hl');

          if (typeof updateDietActualColors_ === 'function') {
            try { updateDietActualColors_(); } catch (_) {}
          }
          if (typeof syncDietHighlight_ === 'function') {
            try { syncDietHighlight_(); } catch (_) {}
          }
        } catch (_) {}
      };

      const forceDietTextareaRepaint_ = window.forceDietTextareaRepaint_ = () => {
        if (!dietText) return;
        try {
          const val = dietText.value;
          dietText.defaultValue = val;
          const hl = document.getElementById('dietTextHighlight');
          if (hl) {
            hl.scrollTop = dietText.scrollTop;
            hl.scrollLeft = dietText.scrollLeft;
          }
          requestAnimationFrame(() => {
            if (dietText.value !== val) {
              dietText.value = val;
            }
            if (typeof syncDietHighlight_ === 'function') {
              try { syncDietHighlight_(); } catch (_) {}
            }
          });
        } catch (_) {}
      };
      const setDietFieldsReadOnly = (locked) => {
        const isLocked = Boolean(locked);
        [dietText, dietKcal, dietProtein, dietFat, dietCarbs].forEach(el => {
          if (!el) return;
          el.readOnly = isLocked;
          el.classList.toggle('is-readonly', isLocked);
        });
        const recipesBtn = document.getElementById('btnInsertFromRecipes');
        if (recipesBtn) {
          recipesBtn.classList.toggle('hidden', isLocked);
          recipesBtn.disabled = isLocked;
        }
        const calcBtn = document.getElementById('btnCalculateDietKbju');
        if (calcBtn) {
          calcBtn.classList.toggle('hidden', isLocked);
          calcBtn.disabled = isLocked;
        }
        forceDietTextareaRepaint_();
      };

      const isBogusDietValue_ = (val) => {
        if (val === null || val === undefined) return false;
        if (Object.prototype.toString.call(val) === '[object Date]') return true;
        const s = String(val).trim();
        return /GMT[+-]\d{4}|\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/i.test(s);
      };

      const sanitizeDietNumStr_ = (val) => {
        if (isBogusDietValue_(val)) return '';
        const s = String(val || '').replace(/\s+/g, '').replace(',', '.').trim();
        if (!s) return '';
        const n = Number(s);
        return Number.isFinite(n) ? String(n) : '';
      };

      const applyDietEntryToInputs = (entry) => {
        let text = '', kcal = '', protein = '', fat = '', carbs = '';
        if (typeof entry === 'string') {
          text = entry;
        } else if (entry && typeof entry === 'object') {
          const rVal = getRowFieldCI(entry, ['Рацион', 'рацион', 'text']);
          text = rVal !== undefined && rVal !== null ? String(rVal) : '';
          const kVal = getRowFieldCI(entry, ['кКал', 'ккал', 'kcal']);
          const pVal = getRowFieldCI(entry, ['Белки', 'белки', 'protein']);
          const fVal = getRowFieldCI(entry, ['Жиры', 'жиры', 'fat']);
          const cVal = getRowFieldCI(entry, ['Углеводы', 'углеводы', 'carbs']);
          kcal = sanitizeDietNumStr_(kVal);
          protein = sanitizeDietNumStr_(pVal);
          fat = sanitizeDietNumStr_(fVal);
          carbs = sanitizeDietNumStr_(cVal);
        }
        if (dietText) dietText.value = text;
        if (dietKcal) dietKcal.value = kcal;
        if (dietProtein) dietProtein.value = protein;
        if (dietFat) dietFat.value = fat;
        if (dietCarbs) dietCarbs.value = carbs;
        if (typeof updateDietActualColors_ === 'function') {
          try { updateDietActualColors_(); } catch (_) {}
        }
        if (typeof syncDietHighlight_ === 'function') {
          try { syncDietHighlight_(); } catch (_) {}
        }
        if (typeof forceDietTextareaRepaint_ === 'function') {
          forceDietTextareaRepaint_();
        }
      };

      const readDietMap = () => {
        try {
          const raw = localStorage.getItem(STORAGE_KEYS.dietNotes);
          const obj = raw ? JSON.parse(raw) : {};
          return (obj && typeof obj === 'object') ? obj : {};
        } catch (_) {
          return {};
        }
      };

      let dietSyncingDate_ = false;
      const saveDietTextForDate = () => {
        if (dietSyncingDate_) return;
        const map = readDietMap();
        const key = normalizeDietKey(dateInput && dateInput.value ? dateInput.value : '');
        if (!key) return;
        const text = dietText ? dietText.value : '';
        const kcal = dietKcal ? dietKcal.value.trim() : '';
        const protein = dietProtein ? dietProtein.value.trim() : '';
        const fat = dietFat ? dietFat.value.trim() : '';
        const carbs = dietCarbs ? dietCarbs.value.trim() : '';

        if (!text.trim() && !kcal && !protein && !fat && !carbs) {
          delete map[key];
        } else {
          map[key] = { text, kcal, protein, fat, carbs, savedDateKey: key, savedAt: Date.now() };
        }
        try {
          localStorage.setItem(STORAGE_KEYS.dietNotes, JSON.stringify(map));
        } catch (_) {}
      };

            const DIET_LAST_DATE_KEY = 'workout_pwa_diet_last_date_v2_369';
      let _dietDateSrc_ = 'init';
      try {
        localStorage.removeItem('workout_pwa_diet_last_date_v2_362');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_363');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_364');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_365');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_366');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_367');
        localStorage.removeItem('workout_pwa_diet_last_date_v2_368');
        localStorage.removeItem(DIET_LAST_DATE_KEY);
      } catch (_) {}
      const saveLastDietDate_ = window.saveLastDietDate_ = (ruDate) => {
        const s = String(ruDate || '').trim();
        if (!/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return;
        try { sessionStorage.setItem(DIET_LAST_DATE_KEY, s); } catch (_) {}
      };
      const loadLastDietDate_ = window.loadLastDietDate_ = () => {
        try {
          const ss = sessionStorage.getItem(DIET_LAST_DATE_KEY);
          if (ss && /^\d{2}\.\d{2}\.\d{4}$/.test(ss.trim())) return ss.trim();
        } catch (_) {}
        return '';
      };
      let _lastDietDiagSig_ = '';
      const logDietLockDiag_ = (phase, extra = '') => {
        try {
          if (typeof logMsg !== 'function') return;
          const dEl = document.getElementById('dietDate');
          const taEl = document.getElementById('dietText');
          const rawDate = dEl ? String(dEl.value || '').trim() : '';
          const key = (typeof normalizeDietKey === 'function') ? normalizeDietKey(rawDate) : rawDate;
          const row = (typeof findDietRowByDate === 'function') ? findDietRowByDate(rawDate) : null;
          const savedFlag = (typeof isDietDateSaved_ === 'function') ? Boolean(isDietDateSaved_(key)) : false;
          const editingKey = (typeof dietEditingKey !== 'undefined') ? String(dietEditingKey || '') : '';
          const rowsLen = (typeof dietSheetRows !== 'undefined' && Array.isArray(dietSheetRows)) ? dietSheetRows.length : -1;
          const loadedOnce = (typeof dietLoadedOnce !== 'undefined') ? Boolean(dietLoadedOnce) : false;
          const ro = taEl ? Boolean(taEl.readOnly) : false;
          const taLen = taEl ? String(taEl.value || '').length : -1;
          const bannerHidden = (() => {
            const b = document.getElementById('dietDateStatusBanner');
            return b ? b.classList.contains('hidden') : true;
          })();
          const sig = `${phase}|src=${_dietDateSrc_}|${rawDate}|${key}|row=${Boolean(row)}|saved=${savedFlag}|edit=${editingKey}|rows=${rowsLen}|loaded=${loadedOnce}|ro=${ro}|len=${taLen}|banH=${bannerHidden}|${extra}`;
          if (sig === _lastDietDiagSig_) return;
          _lastDietDiagSig_ = sig;
          logMsg(`[DIAG-DIET] ${sig}`);
        } catch (_) {}
      };

      const syncDietDateState = () => {
        dietSyncingDate_ = true;
        try {
        let rawDate = String(dateInput && dateInput.value ? dateInput.value : '').trim();
        if (rawDate) {
          _dietDateSrc_ = 'input';
          try {
            const isUserPicked = dateInput && dateInput.getAttribute('data-user-picked-date') === '1';
            const persisted = loadLastDietDate_();
            if (!isUserPicked && persisted && persisted !== rawDate && typeof findDietRowByDate === 'function') {
              const pRow = findDietRowByDate(persisted);
              const curRow = findDietRowByDate(rawDate);
              if (pRow && !curRow) {
                rawDate = persisted;
                if (dateInput) dateInput.value = persisted;
                _dietDateSrc_ = 'saved-override';
              }
            }
          } catch (_) {}
        } else if (nativePicker && nativePicker.value && typeof fromIsoDate === 'function') {
          rawDate = fromIsoDate(nativePicker.value) || '';
          if (rawDate && dateInput) {
            dateInput.value = rawDate;
            _dietDateSrc_ = 'picker';
          }
        }
        if (!rawDate) {
          const persisted = loadLastDietDate_();
          if (persisted) {
            rawDate = persisted;
            if (dateInput) dateInput.value = persisted;
            _dietDateSrc_ = 'saved';
          } else {
            _dietDateSrc_ = 'today';
          }
        }
        if (/^\d{2}\.\d{2}\.\d{4}$/.test(rawDate)) {
          saveLastDietDate_(rawDate);
        }
        const key = normalizeDietKey(rawDate);
        if (!key) {
          applyDietEntryToInputs({ text: '', kcal: '', protein: '', fat: '', carbs: '' });
          setDietFieldsReadOnly(false);
          if (bannerEl) bannerEl.classList.add('hidden');
          if (btnEditDiet) btnEditDiet.classList.add('hidden');
          if (btnCancelEditDiet) btnCancelEditDiet.classList.add('hidden');
          if (btnSaveDiet) btnSaveDiet.classList.remove('hidden');
          return;
        }
        const sheetRow = findDietRowByDate(rawDate);
        if (sheetRow && String(getRowFieldCI(sheetRow, ['Рацион', 'рацион', 'text']) || '').trim()) {
          markDietDateSaved_(key, true);
        }
        const isEditingThis = Boolean(dietEditingKey && key && dietEditingKey === key);

        if (sheetRow && !isEditingThis) {
          applyDietEntryToInputs(sheetRow);
          setDietFieldsReadOnly(true);
          if (bannerEl) bannerEl.classList.remove('hidden');
          if (bannerTextEl) bannerTextEl.textContent = `За ${rawDate} рацион уже сохранён в таблице (просмотр).`;
          if (btnEditDiet) btnEditDiet.classList.remove('hidden');
          if (btnCancelEditDiet) btnCancelEditDiet.classList.add('hidden');
          if (btnSaveDiet) btnSaveDiet.classList.add('hidden');
          const expectedText = String(getRowFieldCI(sheetRow, ['Рацион', 'рацион', 'text']) || '');
          requestAnimationFrame(() => {
            if (dietText && dietText.value !== expectedText) {
              dietText.value = expectedText;
              if (typeof syncDietHighlight_ === 'function') {
                try { syncDietHighlight_(); } catch (_) {}
              }
            }
          });
          return;
        }

        if (sheetRow && isEditingThis) {
          setDietFieldsReadOnly(false);
          if (bannerEl) bannerEl.classList.remove('hidden');
          if (bannerTextEl) bannerTextEl.textContent = `Редактирование рациона за ${rawDate}.`;
          if (btnEditDiet) btnEditDiet.classList.add('hidden');
          if (btnCancelEditDiet) btnCancelEditDiet.classList.remove('hidden');
          if (btnSaveDiet) btnSaveDiet.classList.remove('hidden');
          return;
        }

        const map = readDietMap();
        const dr = (map && key) ? map[key] : null;
        const drOk = dr && typeof dr === 'object'
          && (!dr.savedDateKey || normalizeDietKey(dr.savedDateKey) === key)
          && (!dr.savedAt || (Date.now() - Number(dr.savedAt)) <= 24 * 60 * 60 * 1000);
        applyDietEntryToInputs(drOk ? dr : null);
        if (!isEditingThis && isDietDateSaved_(key)) {
          setDietFieldsReadOnly(true);
          if (bannerEl) bannerEl.classList.remove('hidden');
          if (bannerTextEl) bannerTextEl.textContent = `За ${rawDate} рацион сохранён (просмотр).`;
          if (btnEditDiet) btnEditDiet.classList.remove('hidden');
          if (btnCancelEditDiet) btnCancelEditDiet.classList.add('hidden');
          if (btnSaveDiet) btnSaveDiet.classList.add('hidden');
          return;
        }
        setDietFieldsReadOnly(false);
        if (bannerEl) bannerEl.classList.add('hidden');
        if (btnEditDiet) btnEditDiet.classList.add('hidden');
        if (btnCancelEditDiet) btnCancelEditDiet.classList.add('hidden');
        if (btnSaveDiet) btnSaveDiet.classList.remove('hidden');
        try {
          const b = document.getElementById('dietDateStatusBanner');
          const editBtn = document.getElementById('btnEditCompletedDiet');
          const saveBtn = document.getElementById('btnSaveDiet');
          const isLocked = Boolean(dietText && dietText.readOnly);
          if (isLocked && !isEditingThis) {
            if (b) b.classList.remove('hidden');
            if (editBtn) editBtn.classList.remove('hidden');
            if (saveBtn) saveBtn.classList.add('hidden');
          }
        } catch (_) {}
        logDietLockDiag_('syncDietDateState:end');
        } finally {
          dietSyncingDate_ = false;
        }
      };
      window.__dietSyncDateFromCache_ = function() {
        try {
          if (typeof isUserActivelyEditingDiet_ === 'function' && isUserActivelyEditingDiet_()) {
            return;
          }
          if (typeof dietSheetRows !== 'undefined' && Array.isArray(dietSheetRows) && dietSheetRows.length) {
            window.__dietSheetRowsCache_ = dietSheetRows;
          }
          if (typeof syncDietDateState === 'function') {
            syncDietDateState();
          }
        } catch (_) {}
      };

      const DIET_REV_KEY = 'workout_pwa_diet_rev_v1';
      let lastDietRevision = '';
      let pendingSheetTargets = null;
      let lastDietSyncTs = 0;

      const computeDietFingerprint_ = (rows, targets) => {
        const tStr = targets
          ? [targets.kcal || '', targets.protein || '', targets.fat || '', targets.carbs || ''].join('|')
          : '';
        const rStr = Array.isArray(rows)
          ? rows.map(r => [
              getRowFieldCI(r, ['дата', 'date']) || '',
              getRowFieldCI(r, ['кКал', 'ккал', 'kcal']) || '',
              getRowFieldCI(r, ['Белки', 'белки', 'protein']) || '',
              getRowFieldCI(r, ['Жиры', 'жиры', 'fat']) || '',
              getRowFieldCI(r, ['Углеводы', 'углеводы', 'carbs']) || ''
            ].join(':')).join(';')
          : '';
        return `${tStr}#${rStr}`;
      };

      const isUserActivelyEditingDietTargets_ = () => {
        const modal = document.getElementById('dietSettingsModal');
        const modalOpen = modal && !modal.classList.contains('hidden');
        const active = document.activeElement;
        const targetEls = Object.values(dietTargetInputs || {}).filter(Boolean);
        const focusedTarget = active && targetEls.includes(active);
        return Boolean(modalOpen || focusedTarget);
      };

      const isUserActivelyEditingDiet_ = () => {
        if (dietEditingKey) return true;
        const active = document.activeElement;
        const dietTab = document.getElementById('tab-analytics');
        if (active && dietTab && dietTab.contains(active)) {
          const tag = (active.tagName || '').toUpperCase();
          if ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && !active.readOnly && !active.disabled) {
            return true;
          }
        }
        const editableDietEls = [dietText, dietKcal, dietProtein, dietFat, dietCarbs].filter(Boolean);
        if (editableDietEls.some(el => !el.readOnly && !el.disabled && el.value.trim() !== '' && !findDietRowByDate(dateInput.value))) {
          return true;
        }
        return isUserActivelyEditingDietTargets_();
      };

      const fetchDietRowsFromSheet = async (force = false) => {
        if (dietLoadedOnce && !force) return;
        if (typeof isLoggedIn === 'function' && !isLoggedIn()) return;
        const now = Date.now();
        if (force && lastDietSyncTs && (now - lastDietSyncTs) < 1200) {
          if (!isUserActivelyEditingDiet_() && typeof syncDietDateState === 'function') {
            syncDietDateState();
          }
          return;
        }
        try {
          let prevRevForReq = lastDietRevision;
          if (!prevRevForReq) {
            try { prevRevForReq = localStorage.getItem(DIET_REV_KEY) || ''; } catch (_) {}
          }
          const reqPayload = (dietLoadedOnce && prevRevForReq) ? { knownRevision: prevRevForReq } : {};
          const res = await callApi('getDiet', reqPayload);
          lastDietSyncTs = Date.now();
          if (res && res.notModified) {
            if (!isUserActivelyEditingDiet_() && typeof syncDietDateState === 'function') {
              syncDietDateState();
            }
            if (typeof refreshDietChartNow_ === 'function') {
              try { refreshDietChartNow_(); } catch (_) {}
            }
            return;
          }
          const rows = Array.isArray(res && res.rows) ? res.rows : [];
          const serverTargets = (res && res.targets && typeof res.targets === 'object') ? res.targets : null;
          const serverRev = (res && typeof res.revision === 'string' && res.revision)
            ? res.revision
            : computeDietFingerprint_(rows, serverTargets);

          let prevRev = lastDietRevision;
          if (!prevRev) {
            try { prevRev = localStorage.getItem(DIET_REV_KEY) || ''; } catch (_) {}
          }
          const changed = !dietLoadedOnce || (serverRev !== prevRev);

          dietSheetRows = rows; window.dietSheetRows = dietSheetRows;
          window.__dietSheetRowsCache_ = dietSheetRows;
          dietLoadedOnce = true;
          lastDietRevision = serverRev;
          writeDietCache(rows);
          try { localStorage.setItem(DIET_REV_KEY, serverRev); } catch (_) {}

          if (serverTargets) {
            const currentT = loadDietTargets();
            const mergedT = {
              kcal: serverTargets.kcal !== undefined && serverTargets.kcal !== '' ? String(serverTargets.kcal) : (currentT.kcal || ''),
              protein: serverTargets.protein !== undefined && serverTargets.protein !== '' ? String(serverTargets.protein) : (currentT.protein || ''),
              fat: serverTargets.fat !== undefined && serverTargets.fat !== '' ? String(serverTargets.fat) : (currentT.fat || ''),
              carbs: serverTargets.carbs !== undefined && serverTargets.carbs !== '' ? String(serverTargets.carbs) : (currentT.carbs || '')
            };
            const targetsChanged = JSON.stringify(currentT) !== JSON.stringify(mergedT);
            try {
              localStorage.setItem(DIET_TARGETS_KEY, JSON.stringify(mergedT));
            } catch (_) {}
            if (isUserActivelyEditingDietTargets_()) {
              pendingSheetTargets = mergedT;
            } else {
              pendingSheetTargets = null;
              applyDietTargetsUI();
            }
            if (changed && targetsChanged && typeof logMsg === 'function') {
              logMsg('Обновлены целевые уровни КБЖУ из таблицы (строка «цель»).');
            }
          }

          if (!isUserActivelyEditingDiet_()) {
            syncDietDateState();
            logDietLockDiag_('fetchDiet:after_apply', `changed=${changed}`);
          } else {
            logDietLockDiag_('fetchDiet:skipped_editing', `changed=${changed}`);
          }
          if (changed) {
            if (activeDietSubtab === 'history' && typeof renderDietHistoryView_ === 'function') renderDietHistoryView_();
            if (activeDietSubtab === 'charts' && typeof renderDietChartsView_ === 'function') renderDietChartsView_();
            if (typeof refreshDietChartNow_ === 'function') refreshDietChartNow_();
          }
        } catch (err) {
          if (typeof logMsg === 'function') {
            logMsg(`Не удалось загрузить рацион из таблицы: ${err && err.message ? err.message : err}`);
          }
        }
      };

      const saveDietToSheet = async () => {
        saveDietTextForDate();
        if (typeof isLoggedIn === 'function' && !isLoggedIn()) {
          if (typeof logMsg === 'function') logMsg('Рацион сохранён локально. Для отправки в таблицу выполните вход.');
          return;
        }
        const dateStr = (typeof formatBirthDateFromSheet === 'function')
          ? formatBirthDateFromSheet(dateInput.value || '')
          : String(dateInput.value || '').trim();
        const toIntDietStr_ = (el) => {
          if (!el) return '';
          const s = String(el.value || '').replace(/\s+/g, '').replace(',', '.').trim();
          if (!s) return '';
          const n = Number(s);
          return Number.isFinite(n) ? String(Math.round(n)) : '';
        };
        const payloadRow = {
          'дата': dateStr,
          'кКал': toIntDietStr_(dietKcal),
          'Белки': toIntDietStr_(dietProtein),
          'Жиры': toIntDietStr_(dietFat),
          'Углеводы': toIntDietStr_(dietCarbs),
          'Рацион': dietText ? dietText.value : ''
        };
        const key = normalizeDietKey(dateStr || dateInput.value);
        const savedText = String(payloadRow['Рацион'] || '').trim();
        const upsertLocalDietRow_ = () => {
          if (!key) return;
          const idx = dietSheetRows.findIndex(r => normalizeDietKey(getRowFieldCI(r, ['дата', 'date'])) === key);
          if (idx >= 0) {
            dietSheetRows[idx] = Object.assign({}, dietSheetRows[idx], payloadRow);
          } else {
            dietSheetRows.push(payloadRow);
          }
          writeDietCache(dietSheetRows);
          markDietDateSaved_(key, savedText.length > 0);
        };
        upsertLocalDietRow_();
        if (btnSaveDiet) btnSaveDiet.disabled = true;
        try {
          await callApi('saveDiet', { row: payloadRow });
          upsertLocalDietRow_();
          dietEditingKey = '';
          dietSnapshotBeforeEdit = null;
          syncDietDateState();
          if (typeof logMsg === 'function') logMsg(`Рацион за ${dateStr || dateInput.value} сохранён в таблицу.`);
        } catch (err) {
          if (typeof logMsg === 'function') logMsg(`Ошибка сохранения рациона: ${err && err.message ? err.message : err}`);
        } finally {
          if (btnSaveDiet) btnSaveDiet.disabled = false;
        }
      };

      let dietCalcAbortController = null;
      let dietCalcInFlight = false;

      const dietCalcErrorBanner = document.getElementById('dietCalcErrorBanner');
      const dietCalcErrorBannerText = document.getElementById('dietCalcErrorBannerText');
      const btnCloseDietCalcError = document.getElementById('btnCloseDietCalcError');

      const showDietCalcError_ = (msg) => {
        if (!dietCalcErrorBanner) return;
        if (dietCalcErrorBannerText) {
          dietCalcErrorBannerText.textContent = msg || 'Gemini пока не отвечает, попробуйте повторить расчёт через несколько минут.';
        }
        dietCalcErrorBanner.classList.remove('hidden');
      };

      const hideDietCalcError_ = () => {
        if (dietCalcErrorBanner) dietCalcErrorBanner.classList.add('hidden');
      };

      if (btnCloseDietCalcError) {
        btnCloseDietCalcError.addEventListener('click', hideDietCalcError_);
      }

      const setDietCalcButtonState_ = (running) => {
        if (btnCalculateDietKbju) {
          btnCalculateDietKbju.disabled = false;
          btnCalculateDietKbju.classList.toggle('is-canceling', Boolean(running));
          if (running) {
            btnCalculateDietKbju.innerHTML = '<span class="diet-btn-spinner" aria-hidden="true"></span><span>Отмена</span>';
          } else {
            btnCalculateDietKbju.textContent = 'Рассчитать КБЖУ';
          }
        }
        const recalcBtn = document.getElementById('btnCalcResultRecalc');
        const cancelBtn = document.getElementById('btnCalcResultCancel');
        if (recalcBtn) {
          recalcBtn.disabled = false;
          recalcBtn.classList.toggle('is-canceling', Boolean(running));
          if (running) {
            recalcBtn.innerHTML = '<span class="diet-btn-spinner" aria-hidden="true"></span><span>Отмена</span>';
          } else {
            recalcBtn.textContent = 'Пересчитать';
          }
        }
        if (cancelBtn) {
          cancelBtn.classList.toggle('hidden', Boolean(running));
        }
      };

            if (typeof window !== 'undefined' && typeof window.loadDietTextForDate !== 'function') {
        window.loadDietTextForDate = function() {};
      }
const calculateDietKbjuForDate = async () => {
        if (dietCalcInFlight && dietCalcAbortController) {
          dietCalcAbortController.abort();
          if (btnCalculateDietKbju) btnCalculateDietKbju.disabled = true;
          if (typeof logMsg === 'function') logMsg('Отмена расчёта КБЖУ...');
          return;
        }

        hideDietCalcError_();
        saveDietTextForDate();
        const rawDate = String(dateInput.value || '').trim();
        const dateStr = (typeof formatBirthDateFromSheet === 'function')
          ? formatBirthDateFromSheet(rawDate)
          : rawDate;
        const textVal = dietText ? String(dietText.value || '').trim() : '';

        if (!dateStr) {
          if (typeof logMsg === 'function') logMsg('Укажите дату для расчёта КБЖУ.');
          return;
        }
        if (typeof isLoggedIn === 'function' && !isLoggedIn()) {
          if (typeof logMsg === 'function') logMsg('Для расчёта КБЖУ через Gemini выполните вход.');
          return;
        }

        const prevSnapshot = {
          key: normalizeDietKey(dateStr || rawDate),
          text: dietText ? dietText.value : '',
          kcal: dietKcal ? dietKcal.value : '',
          protein: dietProtein ? dietProtein.value : '',
          fat: dietFat ? dietFat.value : '',
          carbs: dietCarbs ? dietCarbs.value : '',
          sheetRowsBackup: safeClone_(dietSheetRows || [], [])
        };
        window.__DIET_CALC_SNAPSHOT__ = prevSnapshot;

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        dietCalcAbortController = controller;
        dietCalcInFlight = true;
        setDietCalcButtonState_(true);

        try {
          const splitRes = (typeof window.splitDietTextForHybridCalc_ === 'function')
            ? window.splitDietTextForHybridCalc_(textVal)
            : { recipesTotal: { kcal: 0, protein: 0, fat: 0, carbs: 0, count: 0, items: [] }, freeText: textVal, hasFreeText: Boolean(textVal.trim()) };

          const rec = splitRes.recipesTotal;
          let aiKcal = 0, aiProtein = 0, aiFat = 0, aiCarbs = 0;
          let res = { model: 'hybrid-math', meals: [], note: '' };

          if (splitRes.hasFreeText) {
            res = await callApi('calculateDietKbju', {
              date: dateStr,
              text: splitRes.freeText,
              previewOnly: true,
              saveToSheet: false
            }, null, controller ? { signal: controller.signal } : null);

            if (controller && controller.signal.aborted) return;

            const toNum_ = (v) => {
              if (v === undefined || v === null || String(v).trim() === '') return 0;
              const n = Number(String(v).replace(/\s+/g, '').replace(',', '.'));
              return Number.isFinite(n) ? n : 0;
            };
            aiKcal = toNum_(res.kcal);
            aiProtein = toNum_(res.protein);
            aiFat = toNum_(res.fat);
            aiCarbs = toNum_(res.carbs);
          }

          const totalKcal = Math.round(rec.kcal + aiKcal);
          const totalProtein = Math.round(rec.protein + aiProtein);
          const totalFat = Math.round(rec.fat + aiFat);
          const totalCarbs = Math.round(rec.carbs + aiCarbs);

          if (dietKcal) dietKcal.value = String(totalKcal);
          if (dietProtein) dietProtein.value = String(totalProtein);
          if (dietFat) dietFat.value = String(totalFat);
          if (dietCarbs) dietCarbs.value = String(totalCarbs);
          saveDietTextForDate();
          if (typeof updateDietActualColors_ === 'function') updateDietActualColors_();
          if (typeof renderDietKbjuChart_ === 'function') renderDietKbjuChart_();
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_();

          const parts = [];
          if (rec.count > 0) {
            parts.push(`Рецепты (${rec.count}): ${Math.round(rec.kcal)} кКал / Б ${Math.round(rec.protein)} / Ж ${Math.round(rec.fat)} / У ${Math.round(rec.carbs)}`);
          }
          if (splitRes.hasFreeText) {
            parts.push(`Gemini: ${Math.round(aiKcal)} кКал / Б ${Math.round(aiProtein)} / Ж ${Math.round(aiFat)} / У ${Math.round(aiCarbs)}`);
          } else {
            parts.push('Gemini не вызывался (все позиции из рецептов)');
          }
          if (res && res.note) parts.push(String(res.note).trim());

          const modalEl = document.getElementById('dietCalcResultModal');
          const summaryEl = document.getElementById('dietCalcResultSummary');
          if (summaryEl) {
            const targets = (typeof loadDietTargets === 'function') ? loadDietTargets() : {};
            const fmtT_ = (val, tgt) => {
              const tNum = Number(tgt);
              if (!Number.isFinite(tNum) || tNum <= 0) return `${val}`;
              const pct = Math.round(((val - tNum) / tNum) * 100);
              const sign = pct > 0 ? '+' : '';
              return `${val} / ${tNum} (${sign}${pct}%)`;
            };
            const modelLbl = splitRes.hasFreeText ? `${res.model || 'gemini'} + math` : 'math-only';
            summaryEl.innerHTML =
              `<div class="meta-line" style="margin-bottom: 10px;">Дата: <strong>${dateStr}</strong> · ${modelLbl}</div>` +
              `<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">` +
                `<div class="sub-card" style="padding:8px 10px;display:flex;justify-content:space-between;"><span>кКал</span><strong>${fmtT_(totalKcal, targets.kcal)}</strong></div>` +
                `<div class="sub-card" style="padding:8px 10px;display:flex;justify-content:space-between;"><span>Белки</span><strong>${fmtT_(totalProtein, targets.protein)}</strong></div>` +
                `<div class="sub-card" style="padding:8px 10px;display:flex;justify-content:space-between;"><span>Жиры</span><strong>${fmtT_(totalFat, targets.fat)}</strong></div>` +
                `<div class="sub-card" style="padding:8px 10px;display:flex;justify-content:space-between;"><span>Углеводы</span><strong>${fmtT_(totalCarbs, targets.carbs)}</strong></div>` +
              `</div>` +
              `<div class="meta-line">${parts.join(' | ')}</div>`;
          }
          if (modalEl) {
            modalEl.style.display = '';
            modalEl.classList.remove('hidden');
            if (typeof openModal === 'function') openModal('dietCalcResultModal');
          }
        } catch (err) {
          const isAbort = (err && err.name === 'AbortError') || (controller && controller.signal.aborted);
          if (isAbort) {
            hideDietCalcError_();
            if (typeof logMsg === 'function') logMsg('Расчёт КБЖУ отменён.');
          } else {
            showDietCalcError_('Gemini пока не отвечает, попробуйте повторить расчёт через несколько минут.');
            if (typeof logMsg === 'function') {
              logMsg(`Ошибка расчёта КБЖУ: ${err && err.message ? err.message : err}`);
            }
          }
        } finally {
          dietCalcInFlight = false;
          dietCalcAbortController = null;
          setDietCalcButtonState_(false);
        }
      };

      const hideCalcResultModal_ = () => {
        const b = document.getElementById('dietCalcResultModal');
        if (b) {
          b.classList.add('hidden');
          b.style.zIndex = '';
          b.style.display = 'none';
        }
      };

      const restoreCalcSnapshotAndClose_ = (msg) => {
        if (dietCalcInFlight && dietCalcAbortController) {
          dietCalcAbortController.abort();
        }
        const snap = window.__DIET_CALC_SNAPSHOT__;
        window.__DIET_CALC_SNAPSHOT__ = null;
        if (snap) {
          if (dietText) dietText.value = snap.text;
          if (dietKcal) dietKcal.value = snap.kcal;
          if (dietProtein) dietProtein.value = snap.protein;
          if (dietFat) dietFat.value = snap.fat;
          if (dietCarbs) dietCarbs.value = snap.carbs;
          if (Array.isArray(snap.sheetRowsBackup)) {
            dietSheetRows = snap.sheetRowsBackup; window.dietSheetRows = dietSheetRows;
            writeDietCache(dietSheetRows);
          }
          saveDietTextForDate();
          if (typeof updateDietActualColors_ === 'function') updateDietActualColors_();
          if (typeof renderDietKbjuChart_ === 'function') renderDietKbjuChart_();
        if (typeof renderDietKbju7dChart_ === 'function') renderDietKbju7dChart_();
        }
        hideCalcResultModal_();
        if (msg && typeof logMsg === 'function') logMsg(msg);
      };

      const btnCalcResultClose = document.getElementById('btnCalcResultClose');
      const btnCalcResultSave = document.getElementById('btnCalcResultSave');
      const btnCalcResultRecalc = document.getElementById('btnCalcResultRecalc');
      const btnCalcResultCancel = document.getElementById('btnCalcResultCancel');

      if (btnCalcResultClose) {
        btnCalcResultClose.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          restoreCalcSnapshotAndClose_('Окно расчёта закрыто, изменения отменены.');
        });
      }
      if (btnCalcResultSave) {
        btnCalcResultSave.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const rawDate = String(dateInput.value || '').trim();
          const dateStr = (typeof formatBirthDateFromSheet === 'function')
            ? formatBirthDateFromSheet(rawDate)
            : rawDate;
          const key = normalizeDietKey(dateStr || rawDate);
          const textVal = dietText ? String(dietText.value || '').trim() : '';
          const savedRow = {
            'дата': dateStr,
            'кКал': dietKcal ? dietKcal.value : '',
            'Белки': dietProtein ? dietProtein.value : '',
            'Жиры': dietFat ? dietFat.value : '',
            'Углеводы': dietCarbs ? dietCarbs.value : '',
            'Рацион': textVal
          };
          const rowIdx = dietSheetRows.findIndex(r => normalizeDietKey(getRowFieldCI(r, ['дата', 'date'])) === key);
          if (rowIdx >= 0) {
            dietSheetRows[rowIdx] = Object.assign({}, dietSheetRows[rowIdx], savedRow);
          } else if (key) {
            dietSheetRows.push(savedRow);
          }
          writeDietCache(dietSheetRows);
          window.__DIET_CALC_SNAPSHOT__ = null;
          hideCalcResultModal_();
          if (typeof saveDietToSheet === 'function') {
            await saveDietToSheet();
          }
        });
      }
      if (btnCalcResultRecalc) {
        btnCalcResultRecalc.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dietCalcInFlight && dietCalcAbortController) {
            dietCalcAbortController.abort();
            btnCalcResultRecalc.disabled = true;
            if (typeof logMsg === 'function') logMsg('Отмена пересчёта КБЖУ...');
            return;
          }
          calculateDietKbjuForDate();
        });
      }
      if (btnCalcResultCancel) {
        btnCalcResultCancel.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          restoreCalcSnapshotAndClose_('Результат расчёта отменён, таблица не изменена.');
        });
      }

      if (btnCalculateDietKbju) {
        btnCalculateDietKbju.addEventListener('click', calculateDietKbjuForDate);
      }

      if (btnEditDiet) {
        btnEditDiet.addEventListener('click', () => {
          const key = normalizeDietKey(dateInput.value);
          if (!key) return;
          dietEditingKey = key;
          dietSnapshotBeforeEdit = {
            text: dietText ? dietText.value : '',
            kcal: dietKcal ? dietKcal.value : '',
            protein: dietProtein ? dietProtein.value : '',
            fat: dietFat ? dietFat.value : '',
            carbs: dietCarbs ? dietCarbs.value : ''
          };
          syncDietDateState();
          if (typeof logMsg === 'function') logMsg(`Включено редактирование рациона за ${dateInput.value}.`);
        });
      }

      if (btnCancelEditDiet) {
        btnCancelEditDiet.addEventListener('click', () => {
          dietEditingKey = '';
          if (dietSnapshotBeforeEdit) {
            applyDietEntryToInputs(dietSnapshotBeforeEdit);
            dietSnapshotBeforeEdit = null;
          }
          syncDietDateState();
        });
      }

      syncDietDateState();
      fetchDietRowsFromSheet(false);

      [dietText, dietKcal, dietProtein, dietFat, dietCarbs].forEach(el => {
        if (el) el.addEventListener('input', () => {
          if (el.readOnly) return;
          saveDietTextForDate();
        });
      });
      if (btnSaveDiet) {
        btnSaveDiet.addEventListener('click', saveDietToSheet);
      }
      const onDietDateChanged = () => {
        dietEditingKey = '';
        dietSnapshotBeforeEdit = null;
        syncDietDateState();
        if (typeof refreshDietChartNow_ === 'function') {
          refreshDietChartNow_();
          setTimeout(refreshDietChartNow_, 80);
        }
        if (typeof syncDietHighlight_ === 'function') {
          syncDietHighlight_();
          setTimeout(syncDietHighlight_, 80);
        }
        if (typeof forceDietTextareaRepaint_ === 'function') {
          forceDietTextareaRepaint_();
        }
        /* v2.389: Local-First date switch — read from in-memory/cache immediately without hitting the network */
        if (typeof window.__forceDietDomSync_ === 'function') window.__forceDietDomSync_();
        if (typeof refreshDietChartNow_ === 'function') refreshDietChartNow_();
        if (typeof syncDietHighlight_ === 'function') syncDietHighlight_();
      };
      dateInput.addEventListener('input', onDietDateChanged);
      dateInput.addEventListener('change', onDietDateChanged);
      if (nativePicker) {
        const handleNativePicker_ = () => {
          const ru = fromIsoDate(nativePicker.value);
          if (ru) {
            dateInput.value = ru;
            onDietDateChanged();
          }
        };
        nativePicker.addEventListener('change', handleNativePicker_);
        nativePicker.addEventListener('input', handleNativePicker_);
      }

      const tabAnalyticsBtn = document.querySelector('[data-tab="analytics"]');
      if (tabAnalyticsBtn) {
        tabAnalyticsBtn.addEventListener('click', () => fetchDietRowsFromSheet(false));
      }

      window.addEventListener('pageshow', () => {
        const dEl = document.getElementById('dietDate');
        if (dEl && dEl.value) dEl.setAttribute('data-user-picked-date', '1');
        if (typeof isLoggedIn === 'function' && isLoggedIn()) {
          Promise.resolve(fetchDietRowsFromSheet(true)).finally(() => {
            if (!isUserActivelyEditingDiet_() && typeof syncDietDateState === 'function') {
              syncDietDateState();
            }
          });
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && typeof isLoggedIn === 'function' && isLoggedIn()) {
          Promise.resolve(fetchDietRowsFromSheet(true)).finally(() => {
            if (!isUserActivelyEditingDiet_() && typeof syncDietDateState === 'function') {
              syncDietDateState();
            }
          });
        }
      });

      (function initDietPullToRefresh_() {
        let startY = 0;
        let pulling = false;
        let triggered = false;
        document.addEventListener('touchstart', (e) => {
          if (!e.touches || e.touches.length !== 1) return;
          if (window.scrollY > 2) return;
          if (isUserActivelyEditingDiet_()) return;
          startY = e.touches[0].clientY;
          pulling = true;
          triggered = false;
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
          if (!pulling || triggered || !e.touches || e.touches.length !== 1) return;
          const dy = e.touches[0].clientY - startY;
          if (dy > 95 && window.scrollY <= 2 && !isUserActivelyEditingDiet_()) {
            triggered = true;
            // Preserve the user-selected date across pull-to-refresh; do not auto-jump to today
            const lockedDietDateEl = document.getElementById('dietDate');
            const lockedDietDateVal = lockedDietDateEl ? String(lockedDietDateEl.value || '').trim() : '';
            if (lockedDietDateEl && lockedDietDateVal && typeof markDietDateSaved_ === 'function' && typeof isDietDateSaved_ === 'function') {
              const taEl = document.getElementById('dietText');
              if (taEl && String(taEl.value || '').trim()) {
                markDietDateSaved_(lockedDietDateVal, true);
              }
            }
            if (lockedDietDateEl && lockedDietDateVal) {
              lockedDietDateEl.setAttribute('data-user-picked-date', '1');
            }
            if (typeof isLoggedIn === 'function' && isLoggedIn()) {
              try { lastDietSyncTs = 0; } catch (_) {}
              Promise.resolve(fetchDietRowsFromSheet(true)).finally(() => {
                if (lockedDietDateEl && lockedDietDateVal && !lockedDietDateEl.value) {
                  lockedDietDateEl.value = lockedDietDateVal;
                  const pickerEl = document.getElementById('dietDatePicker');
                  const m = lockedDietDateVal.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
                  if (pickerEl && m) pickerEl.value = `${m[3]}-${m[2]}-${m[1]}`;
                }
                if (!isUserActivelyEditingDiet_() && typeof syncDietDateState === 'function') {
                  syncDietDateState();
                }
                if (typeof refreshDietChartNow_ === 'function') {
                  try { refreshDietChartNow_(); } catch (_) {}
                }
              });
            }
          }
        }, { passive: true });

        document.addEventListener('touchend', () => {
          pulling = false;
          triggered = false;
          const ta = document.getElementById('dietText');
          if (ta && !isUserActivelyEditingDiet_()) {
            ta.style.transform = 'translateZ(0)';
            requestAnimationFrame(() => { ta.style.transform = ''; });
          }
        }, { passive: true });
      })();


    })();

    function activateTab(tabName, options = {}) {
      const validTabs = ['profile', 'measurements', 'health', 'workout', 'analytics', 'day-report'];
      const tab = validTabs.includes(tabName) ? tabName : 'workout';
      document.querySelectorAll('.tab-btn').forEach(b => {
        const isMatch = b.getAttribute('data-tab') === tab;
        b.classList.toggle('active', isMatch);
        b.setAttribute('aria-selected', String(isMatch));
      });
      const elWorkout = document.getElementById('tab-workout');
      const elMeas = document.getElementById('tab-measurements');
      const elHealth = document.getElementById('tab-health');
      const elProfile = document.getElementById('tab-profile');
      const elAnalytics = document.getElementById('tab-analytics');
      const elDayReport = document.getElementById('tab-day-report');
      if (elWorkout) elWorkout.classList.toggle('hidden', tab !== 'workout');
      if (elMeas) elMeas.classList.toggle('hidden', tab !== 'measurements');
      if (elHealth) elHealth.classList.toggle('hidden', tab !== 'health');
      if (elProfile) elProfile.classList.toggle('hidden', tab !== 'profile');
      if (elAnalytics) elAnalytics.classList.toggle('hidden', tab !== 'analytics');
      if (elDayReport) elDayReport.classList.toggle('hidden', tab !== 'day-report');
      try {
        if (options.persist !== false) {
          localStorage.setItem(STORAGE_KEYS.activeTab, tab);
        }
      } catch (_) {}
      if (tab === 'analytics') {
        renderAnalyticsExerciseCharts(currentAnalyticsPayload);
      }
      const earlyStyle = document.getElementById('earlyTabLockStyle');
      if (earlyStyle && !window.__APP_BOOT_LOCKED__ && options.releaseEarlyLock !== false) {
        earlyStyle.remove();
      }
      if (tab === 'measurements') {
        if (typeof updateMeasurementTrendDeltas === 'function') updateMeasurementTrendDeltas();
        if (typeof renderMeasurementHistory === 'function') renderMeasurementHistory();
      }
      if (tab === 'day-report') {
        if (typeof renderDayReportForSelectedDate === 'function') renderDayReportForSelectedDate();
      }
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activateTab(btn.getAttribute('data-tab'));
      });
    });

    document.getElementById('btnReloadWorkout').addEventListener('click', async () => {
      try {
        localStorage.removeItem(STORAGE_KEYS.analytics);
        localStorage.removeItem(STORAGE_KEYS.nextWorkout);
      } catch (_) {}
      await Promise.allSettled([
        loadNextWorkout(),
        loadAnalytics({ source: 'strategy_saved' })
      ]);
    });
    let pendingHoldActionKey = null;
    let modalHoldRafId = null;
    let modalHoldStartTime = 0;
    let modalHoldCompleted = false;
    const MODAL_HOLD_CONFIRM_MS = 1200;

    function deleteWorkoutDraftAndRefresh() {
      if (typeof clearWorkoutDraftFromStorage === 'function') {
        clearWorkoutDraftFromStorage(typeof state !== 'undefined' ? state.workoutData : null);
      }
      try {
        localStorage.removeItem(STORAGE_KEYS.draft);
      } catch (_) {}
      if (typeof state !== 'undefined' && state.workoutData && typeof renderExercises === 'function') {
        renderExercises(state.workoutData);
      }
      if (typeof setSyncStatus === 'function') {
        setSyncStatus('Черновик удалён', 'ok');
      }
      if (typeof logMsg === 'function') {
        logMsg('Локальный черновик тренировки удалён.');
      }
    }

    const HOLD_ACTION_MAP = {
      saveDraft: {
        title: 'Сохранить черновик',
        warning: 'Текущие введённые значения будут сохранены в локальный черновик. Удерживайте кнопку подтверждения.',
        btnClass: 'hold-confirm-btn primary',
        run: () => saveDraftLocal()
      },
      deleteDraft: {
        title: 'Удалить черновик',
        warning: 'Внимание: локальный черновик введённых значений будет удалён. Удерживайте кнопку подтверждения.',
        btnClass: 'hold-confirm-btn danger',
        run: () => deleteWorkoutDraftAndRefresh()
      },
      submitWorkout: {
        title: 'Отправить тренировку',
        warning: 'Внимание: данные тренировки будут отправлены в таблицу и запустят пересчёт плана. Удерживайте кнопку подтверждения.',
        btnClass: 'hold-confirm-btn success',
        run: () => submitWorkout()
      }
    };

    function resetHoldConfirmationState() {
      if (modalHoldRafId) {
        cancelAnimationFrame(modalHoldRafId);
        modalHoldRafId = null;
      }
      modalHoldStartTime = 0;
      modalHoldCompleted = false;
      const bar = document.getElementById('holdConfirmProgress');
      if (bar) bar.style.width = '0%';
    }

    function openHoldConfirmationModal(actionKey) {
      const cfg = HOLD_ACTION_MAP[actionKey];
      if (!cfg) return;
      pendingHoldActionKey = actionKey;
      resetHoldConfirmationState();
      const titleEl = document.getElementById('actionConfirmTitle');
      const warnEl = document.getElementById('actionConfirmWarning');
      const holdBtn = document.getElementById('btnConfirmHoldAction');
      const labelEl = document.getElementById('holdConfirmLabel');
      if (titleEl) titleEl.textContent = cfg.title;
      if (warnEl) warnEl.textContent = cfg.warning;
      if (holdBtn) holdBtn.className = cfg.btnClass;
      if (labelEl) labelEl.textContent = 'Удерживайте для подтверждения';
      openModal('actionConfirmModal');
    }

    function stepHoldConfirmation(now) {
      if (!modalHoldStartTime || modalHoldCompleted) return;
      const elapsed = now - modalHoldStartTime;
      const pct = Math.min(100, (elapsed / MODAL_HOLD_CONFIRM_MS) * 100);
      const bar = document.getElementById('holdConfirmProgress');
      if (bar) bar.style.width = pct.toFixed(1) + '%';

      if (elapsed >= MODAL_HOLD_CONFIRM_MS) {
        modalHoldCompleted = true;
        const actionKey = pendingHoldActionKey;
        pendingHoldActionKey = null;
        resetHoldConfirmationState();
        closeModal('actionConfirmModal');
        if (actionKey && HOLD_ACTION_MAP[actionKey]) {
          HOLD_ACTION_MAP[actionKey].run();
        }
        return;
      }
      modalHoldRafId = requestAnimationFrame(stepHoldConfirmation);
    }

    function startHoldConfirmation(e) {
      if (!pendingHoldActionKey) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      resetHoldConfirmationState();
      modalHoldStartTime = performance.now();
      const labelEl = document.getElementById('holdConfirmLabel');
      if (labelEl) labelEl.textContent = 'Продолжайте удерживать...';
      modalHoldRafId = requestAnimationFrame(stepHoldConfirmation);
    }

    function cancelHoldConfirmation() {
      if (modalHoldCompleted) return;
      if (modalHoldStartTime) {
        resetHoldConfirmationState();
        const labelEl = document.getElementById('holdConfirmLabel');
        if (labelEl) labelEl.textContent = 'Удерживайте для подтверждения';
      }
    }

    const btnSaveDraftEl = document.getElementById('btnSaveDraft');
    if (btnSaveDraftEl) btnSaveDraftEl.addEventListener('click', () => openHoldConfirmationModal('saveDraft'));

    const btnDeleteDraftEl = document.getElementById('btnDeleteDraft');
    if (btnDeleteDraftEl) btnDeleteDraftEl.addEventListener('click', () => openHoldConfirmationModal('deleteDraft'));

    const btnSubmitWorkoutEl = document.getElementById('btnSubmitWorkout');
    if (btnSubmitWorkoutEl) btnSubmitWorkoutEl.addEventListener('click', () => openHoldConfirmationModal('submitWorkout'));

    const holdConfirmBtnEl = document.getElementById('btnConfirmHoldAction');
    if (holdConfirmBtnEl) {
      holdConfirmBtnEl.addEventListener('pointerdown', startHoldConfirmation);
      holdConfirmBtnEl.addEventListener('pointerup', cancelHoldConfirmation);
      holdConfirmBtnEl.addEventListener('pointercancel', cancelHoldConfirmation);
      holdConfirmBtnEl.addEventListener('pointerleave', cancelHoldConfirmation);
    }

    const cancelHoldBtnEl = document.getElementById('btnCancelHoldAction');
    if (cancelHoldBtnEl) {
      cancelHoldBtnEl.addEventListener('click', () => {
        pendingHoldActionKey = null;
        resetHoldConfirmationState();
      });
    }
    document.getElementById('analyticsSplitSelect').addEventListener('change', () => {
      if (currentAnalyticsPayload) {
        renderAnalyticsExerciseCharts(currentAnalyticsPayload);
      }
    });
    const btnWSubToday = document.getElementById('btnWorkoutSubtabToday');
    const btnWSubJournal = document.getElementById('btnWorkoutSubtabJournal');
    const btnWSubDynamics = document.getElementById('btnWorkoutSubtabDynamics');
    if (btnWSubToday) btnWSubToday.addEventListener('click', () => setWorkoutSubtab('today'));
    if (btnWSubJournal) btnWSubJournal.addEventListener('click', () => setWorkoutSubtab('journal'));
    if (btnWSubDynamics) btnWSubDynamics.addEventListener('click', () => setWorkoutSubtab('dynamics'));

    const btnMSubNew = document.getElementById('btnMeasSubtabNew');
    const btnMSubHist = document.getElementById('btnMeasSubtabHistory');
    const btnMSubCharts = document.getElementById('btnMeasSubtabCharts');
    if (btnMSubNew) btnMSubNew.addEventListener('click', () => setMeasSubtab('new'));
    if (btnMSubHist) btnMSubHist.addEventListener('click', () => setMeasSubtab('history'));
    if (btnMSubCharts) btnMSubCharts.addEventListener('click', () => setMeasSubtab('charts'));

    document.getElementById('btnLoadAnalytics')?.addEventListener('click', () => loadAnalytics({ force: true, source: 'btn_load_analytics' }));
    document.getElementById('btnReloadJournal')?.addEventListener('click', () => loadAnalytics({ force: true, source: 'btn_reload_journal' }));
    document.getElementById('journalWorkoutFilter')?.addEventListener('change', () => {
      renderWorkoutJournal(currentAnalyticsPayload || {});
    });
    document.getElementById('journalSortSelect')?.addEventListener('change', () => {
      renderWorkoutJournal(currentAnalyticsPayload || {});
    });
    document.getElementById('btnLoadProfile')?.addEventListener('click', loadProfile);
    document.getElementById('btnSaveProfile')?.addEventListener('click', saveProfile);
    function getUserDataStorageKey() {
      const uname = (state && state.username) ? String(state.username).trim().toLowerCase() : 'guest';
      return 'lifelog_user_extra_data_' + uname;
    }
    function readUserDataFromStorage() {
      try {
        const raw = localStorage.getItem(getUserDataStorageKey());
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    }
    function fillUserDataModal() {
      const d = readUserDataFromStorage();
      const uname = (typeof state !== 'undefined' && state && state.username) ? String(state.username) : '';
      setUserDataFieldValue('profUsername', d.username || uname);
      setUserDataFieldValue('profGender', d.gender || '');
      setUserDataFieldValue('profBirthDate', d.birthDate || '');
      setUserDataFieldValue('profNotes', d.notes || '');
      const birthDisp = document.getElementById('profBirthDateDisplay');
      if (birthDisp) {
        if (d.birthDate) {
          birthDisp.textContent = d.birthDate;
          birthDisp.classList.remove('placeholder');
        } else {
          birthDisp.textContent = 'ДД.ММ.ГГГГ';
          birthDisp.classList.add('placeholder');
        }
      }
      if (typeof syncProfileSummaryDisplay === 'function') syncProfileSummaryDisplay();
    }
    document.getElementById('btnOpenUserDataModal').addEventListener('click', () => {
      fillUserDataModal();
      openModal('userDataModal');
    });
    function persistUserDataModalState_() {
      const uname = (typeof state !== 'undefined' && state && state.username) ? String(state.username) : '';
      const payload = {
        username: getUserDataFieldValue('profUsername') || uname,
        gender: getUserDataFieldValue('profGender'),
        birthDate: getUserDataFieldValue('profBirthDate'),
        notes: getUserDataFieldValue('profNotes').trim(),
        updatedAt: new Date().toISOString()
      };
      try {
        localStorage.setItem(getUserDataStorageKey(), JSON.stringify(payload));
        logMsg('Данные пользователя сохранены.');
      } catch (e) {
        logMsg('Ошибка сохранения данных пользователя: ' + e.message);
      }
    }
    document.getElementById('btnSaveUserData').addEventListener('click', () => {
      persistUserDataModalState_();
      closeModal('userDataModal');
    });
    document.getElementById('btnClearUserData').addEventListener('click', () => {
      try {
        localStorage.removeItem(getUserDataStorageKey());
      } catch (e) {}
      fillUserDataModal();
      logMsg('Дополнительные данные пользователя очищены.');
    });

    const factDateTextEl = document.getElementById('factDateInput');
    const factDatePickerEl = document.getElementById('factDatePicker');
    setFactDateInputFromIso(formatDateIsoLocal(new Date()));

    document.getElementById('btnOpenFactDatePicker').addEventListener('click', () => {
      const currentParsed = parseDdMmYyyyToDate(factDateTextEl.value.trim());
      factDatePickerEl.value = formatDateIsoLocal(currentParsed || new Date());
      try {
        if (typeof factDatePickerEl.showPicker === 'function') {
          factDatePickerEl.showPicker();
          return;
        }
      } catch (_) {}
      factDatePickerEl.focus();
      factDatePickerEl.click();
    });

    const syncFactDateFromPicker = () => {
      if (!factDatePickerEl.value) return;
      const ruDate = isoToDdMmYyyy(factDatePickerEl.value);
      if (!ruDate) return;
      factDateTextEl.value = ruDate;
      workoutEditUnlockedDateKey = '';
      factDateTextEl.dispatchEvent(new Event('input', { bubbles: true }));
      factDateTextEl.dispatchEvent(new Event('change', { bubbles: true }));
      applyCompletedDateLockState();
    };
    factDatePickerEl.addEventListener('input', syncFactDateFromPicker);
    factDatePickerEl.addEventListener('change', syncFactDateFromPicker);

    factDateTextEl.addEventListener('input', () => {
      const parsed = parseDdMmYyyyToDate(factDateTextEl.value.trim());
      if (parsed) {
        factDatePickerEl.value = formatDateIsoLocal(parsed);
      }
      applyCompletedDateLockState();
    });

    document.getElementById('btnEditCompletedWorkout').addEventListener('click', () => {
      const dateIso = getFactDateInputIso();
      workoutEditUnlockedDateKey = dateIso;
      applyCompletedDateLockState();
      const dispDate = dateIso ? isoToDdMmYyyy(dateIso) : factDateTextEl.value;
      logMsg(`Разблокировано редактирование сохранённой тренировки за ${dispDate}.`);
    });

    document.getElementById('btnCancelEditCompletedWorkout').addEventListener('click', () => {
      const dateIso = getFactDateInputIso();
      const dispDate = dateIso ? isoToDdMmYyyy(dateIso) : factDateTextEl.value;
      workoutEditUnlockedDateKey = '';
      applyCompletedDateLockState();
      logMsg(`Изменения за ${dispDate} отменены, поля снова заблокированы.`);
    });


    const MEASUREMENT_DRAFT_FIELD_IDS = [
      'measDate', 'measHeight', 'measWeight', 'measWaist', 'measChest',
      'measThigh', 'measHips', 'measNeck', 'measBicep',
      'measFoldAbdomen', 'measFoldSuprailiac', 'measFoldChest', 'measFoldThigh', 'measFoldTricep'
    ];

    function collectMeasurementDraft() {
      const fields = {};
      MEASUREMENT_DRAFT_FIELD_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) fields[id] = el.value;
      });
      return {
        user: (state && state.username) || '',
        updatedAt: Date.now(),
        fields
      };
    }


    function hasUnsavedMeasurementDraft() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementDraft);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && p.fields && Object.values(p.fields).some(v => String(v || '').trim() !== '')) return true;
        }
        const uRaw = localStorage.getItem(STORAGE_KEYS.universalDraft);
        if (uRaw) {
          const u = safeJsonParse_(uRaw, null);
          if (u && u.fields) {
            return MEASUREMENT_DRAFT_FIELD_IDS.some(id => {
              if (id === 'measDate') return false;
              const entry = u.fields[id];
              return entry && String(entry.value || '').trim() !== '';
            });
          }
        }
      } catch (_) {}
      return false;
    }

    function saveMeasurementDraftToStorage() {
      try {
        const payload = collectMeasurementDraft();
        const hasAny = Object.values(payload.fields).some(v => String(v || '').trim() !== '');
        if (!hasAny) return;
        localStorage.setItem(STORAGE_KEYS.measurementDraft, JSON.stringify(payload));
      } catch (_) {}
    }

    function restoreMeasurementDraftFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementDraft);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.fields || typeof parsed.fields !== 'object') return false;
        if (parsed.user && state && state.username && parsed.user !== state.username) return false;
        let restored = false;
        MEASUREMENT_DRAFT_FIELD_IDS.forEach(id => {
          const val = parsed.fields[id];
          const el = document.getElementById(id);
          if (el && val !== undefined && val !== null && String(val) !== '') {
            el.value = String(val);
            restored = true;
          }
        });
        if (restored) {
          if (typeof syncMeasurementDeltas === 'function') syncMeasurementDeltas();
          if (typeof updateEstimatedBodyFat === 'function') updateEstimatedBodyFat();
        }
        return restored;
      } catch (_) {
        return false;
      }
    }

    function clearMeasurementDraftStorage() {
      try {
        localStorage.removeItem(STORAGE_KEYS.measurementDraft);
      } catch (_) {}
    }

    function bindMeasurementDraftAutosave() {
      if (window.__measurementDraftAutosaveBound) return;
      window.__measurementDraftAutosaveBound = true;
      const panel = document.getElementById('tab-measurements') || document.body;
      const onChange = () => saveMeasurementDraftToStorage();
      panel.addEventListener('input', onChange);
      panel.addEventListener('change', onChange);
    }


    function getSubtabStateSnapshot() {
      const getActiveData = (sel, attr) => {
        const el = document.querySelector(sel);
        return el ? el.getAttribute(attr) : '';
      };
      return {
        mainTab: (localStorage.getItem(STORAGE_KEYS.activeTab) || getActiveData('.tab-btn.active', 'data-tab') || 'workout'),
        workoutSubtab: getActiveData('.workout-subtab-btn.active', 'data-workout-subtab'),
        measSubtab: getActiveData('[data-meas-subtab].active', 'data-meas-subtab'),
        analyticsSubtab: getActiveData('.analytics-subtab-btn.active', 'data-analytics-subtab')
      };
    }

    function collectUniversalDraft() {
      const fields = {};
      document.querySelectorAll('input, select, textarea').forEach(el => {
        if (!el.id) return;
        if (el.type === 'password' || el.type === 'file') return;
        if (el.closest('#authModal')) return;
        if (el.type === 'checkbox' || el.type === 'radio') {
          fields[el.id] = { kind: 'checked', value: Boolean(el.checked) };
        } else {
          fields[el.id] = { kind: 'value', value: el.value };
        }
      });
      const openModals = Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)'))
        .map(m => m.id)
        .filter(id => id && id !== 'authModal');
      return {
        user: (state && state.username) || '',
        updatedAt: Date.now(),
        subtabs: getSubtabStateSnapshot(),
        openModals,
        fields
      };
    }

    function saveUniversalDraftToStorage() {
      try {
        if (window.__restoringUniversalDraft) return;
        const payload = collectUniversalDraft();
        localStorage.setItem(STORAGE_KEYS.universalDraft, JSON.stringify(payload));
      } catch (_) {}
    }

    function restoreUniversalDraftFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.universalDraft);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return false;
        if (parsed.user && state && state.username && parsed.user !== state.username) return false;

        window.__restoringUniversalDraft = true;
        const fields = parsed.fields || {};
        const dietDraftIds = new Set(['dietText', 'dietKcal', 'dietProtein', 'dietFat', 'dietCarbs', 'dietNote', 'dietNotes']);
        Object.keys(fields).forEach(id => {
          if (window.__coldStartClearedDietDraft && dietDraftIds.has(id)) return;
          const entry = fields[id];
          const el = document.getElementById(id);
          if (!el || !entry) return;
          if (entry.kind === 'checked') {
            el.checked = Boolean(entry.value);
          } else if (entry.kind === 'value' && entry.value !== undefined && entry.value !== null) {
            if (String(entry.value) !== '' || el.tagName === 'SELECT') {
              el.value = String(entry.value);
            }
          }
        });

        const subtabs = parsed.subtabs || {};
        if (subtabs.mainTab && typeof activateTab === 'function') {
          activateTab(subtabs.mainTab, { persist: false });
        }
        if (subtabs.workoutSubtab && typeof setWorkoutSubtab === 'function') {
          setWorkoutSubtab(subtabs.workoutSubtab);
        }
        if (subtabs.measSubtab) {
          const btn = document.querySelector(`[data-meas-subtab="${subtabs.measSubtab}"]`);
          if (btn) btn.click();
        }
        if (subtabs.analyticsSubtab && typeof setAnalyticsSubtab === 'function') {
          setAnalyticsSubtab(subtabs.analyticsSubtab);
        }

        if (typeof syncMeasurementDeltas === 'function') syncMeasurementDeltas();
        if (typeof updateEstimatedBodyFat === 'function') updateEstimatedBodyFat();
        if (typeof saveWorkoutDraftToStorage === 'function' && state && state.workoutData) {
          saveWorkoutDraftToStorage(state.workoutData);
        }
        saveMeasurementDraftToStorage();
        syncProfileSummaryDisplay();
        return true;
      } catch (_) {
        return false;
      } finally {
        window.__restoringUniversalDraft = false;
      }
    }

    function bindUniversalDraftAutosave() {
      if (window.__universalDraftAutosaveBound) return;
      window.__universalDraftAutosaveBound = true;
      const saveDebounced = () => {
        if (window.__restoringUniversalDraft) return;
        saveUniversalDraftToStorage();
        if (typeof saveWorkoutDraftToStorage === 'function' && state && state.workoutData) {
          saveWorkoutDraftToStorage(state.workoutData);
        }
        saveMeasurementDraftToStorage();
      };
      document.addEventListener('input', saveDebounced, true);
      document.addEventListener('change', saveDebounced, true);
      document.addEventListener('click', (ev) => {
        const target = ev.target && ev.target.closest ? ev.target.closest('button, [role="tab"]') : null;
        if (!target) return;
        if (target.id === 'btnCancelEditCompletedMeasurement' || target.id === 'btnClearMeasurementForm') {
          try { localStorage.removeItem(STORAGE_KEYS.measurementDraft); } catch (_) {}
        }
        setTimeout(saveDebounced, 60);
      }, true);
    }

    function flushAllDraftsBeforeUnload() {
      try {
        if (typeof saveWorkoutDraftToStorage === 'function') {
          saveWorkoutDraftToStorage(typeof state !== 'undefined' ? state.workoutData : null);
        }
      } catch (_) {}
      saveMeasurementDraftToStorage();
      saveUniversalDraftToStorage();
    }

    function restoreCachedMeasurementsOnInit() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementsCache);
        if (!raw) return false;
        const rows = JSON.parse(raw);
        if (!Array.isArray(rows) || rows.length === 0) return false;
        measurementsHistoryRows = rows; window.measurementsHistoryRows = measurementsHistoryRows;
        renderMeasurementsHistory(rows);
        renderMeasurementDynamicsCharts(rows);
        if (typeof applyMeasurementDateState === 'function') {
          applyMeasurementDateState({ populate: false });
        }
        if (typeof updateMeasurementTrendDeltas === 'function') {
          updateMeasurementTrendDeltas();
        }
        return true;
      } catch (_) {
        return false;
      }
    }



    function getLatestMeasurementHeightWeight() {
      try {
        let rows = null;
        if (typeof measurementsHistoryRows !== 'undefined' && Array.isArray((typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : [])) && (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []).length > 0) {
          rows = (typeof measurementsHistoryRows !== 'undefined' ? measurementsHistoryRows : []);
        } else {
          const raw = localStorage.getItem(STORAGE_KEYS.measurementsCache);
          if (raw) {
            const parsed = safeJsonParse_(raw, null);
            if (Array.isArray(parsed) && parsed.length > 0) rows = parsed;
          }
        }
        if (!rows || !rows.length) return { height: '', weight: '', hasRow: false };
        const lastRow = rows[rows.length - 1] || {};
        const hRaw = lastRow['Рост'] ?? lastRow['рост'] ?? '';
        const wRaw = lastRow['вес'] ?? lastRow['Вес'] ?? '';
        const h = String(hRaw).trim().replace(',', '.');
        const w = String(wRaw).trim().replace(',', '.');
        let bf = '';
        if (typeof getSheetBodyFatFromRow === 'function') {
          const sheetBf = getSheetBodyFatFromRow(lastRow);
          if (sheetBf !== null && Number.isFinite(sheetBf)) {
            bf = String(sheetBf);
          }
        }
        if (!bf) {
          const keys = Object.keys(lastRow || {});
          const bfKey = keys.find(k => String(k || '').replace(/\s+/g, ' ').trim().toLowerCase() === 'примерный процент жира');
          if (bfKey) {
            const rawBf = String(lastRow[bfKey] ?? '').replace('%', '').replace(',', '.').trim();
            const numBf = Number(rawBf);
            if (rawBf !== '' && Number.isFinite(numBf)) bf = String(numBf);
          }
        }
        return { height: h, weight: w, bodyFat: bf, hasRow: Boolean(h || w || bf) };
      } catch (_) {
        return { height: '', weight: '', hasRow: false };
      }
    }

    
    function setProfileLockedMetricDisplay(elId, rawVal, unit) {
      const el = document.getElementById(elId);
      if (!el) return;
      const cleaned = String(rawVal ?? '').trim().replace(',', '.');
      el.setAttribute('data-value', cleaned);
      if (!cleaned) {
        el.innerHTML = '<span class="muted">—</span>';
        return;
      }
      const dispNum = cleaned.replace('.', ',');
      el.textContent = unit ? `${dispNum} ${unit}` : dispNum;
    }

    function getProfileLockedMetricValue(elId) {
      const el = document.getElementById(elId);
      if (!el) return '';
      if ('value' in el && typeof el.value === 'string') return el.value.trim();
      return String(el.getAttribute('data-value') || '').trim();
    }

    function applyMeasurementsHeightWeightToProfile(forceFromMeasurements = true) {
      const info = getLatestMeasurementHeightWeight();
      const hHint = document.getElementById('profHeightSourceHint');
      const wHint = document.getElementById('profWeightSourceHint');
      const dHLabel = document.getElementById('profDisplayHeightLabel');
      const dWLabel = document.getElementById('profDisplayWeightLabel');

      if (info.hasRow && forceFromMeasurements) {
        if (info.height) setProfileLockedMetricDisplay('profHeight', info.height, 'см');
        if (info.weight) setProfileLockedMetricDisplay('profWeight', info.weight, 'кг');
        if (info.bodyFat) setProfileLockedMetricDisplay('profBodyFat', info.bodyFat, '%');
        if (hHint) hHint.textContent = info.height ? 'из последних замеров' : '';
        if (wHint) wHint.textContent = info.weight ? 'из последних замеров' : '';
        const bfHint = document.getElementById('profBodyFatSourceHint');
        if (bfHint) bfHint.textContent = info.bodyFat ? 'из последних замеров' : '';
        if (dHLabel) dHLabel.textContent = 'Рост (см)';
        if (dWLabel) dWLabel.textContent = 'Вес (кг)';
        const dBfLabel = document.getElementById('profDisplayBodyFatLabel');
        if (dBfLabel) dBfLabel.textContent = 'Процент жира';
      } else {
        if (hHint) hHint.textContent = '';
        if (wHint) wHint.textContent = '';
        if (dHLabel) dHLabel.textContent = 'Рост (см)';
        if (dWLabel) dWLabel.textContent = 'Вес (кг)';
      }
    }

    const USER_DATA_VIS_MAP = {
      username: 'showOnHomeUsername',
      height: 'showOnHomeHeight',
      weight: 'showOnHomeWeight',
      bodyFat: 'showOnHomeBodyFat',
      gender: 'showOnHomeGender',
      birthDate: 'showOnHomeBirthDate',
      age: 'showOnHomeAge',
      notes: 'showOnHomeNotes'
    };

    function getUserDataVisibilityState() {
      const defaults = {
        username: true,
        height: true,
        weight: true,
        bodyFat: true,
        gender: true,
        birthDate: true,
        age: true,
        notes: true
      };
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.userDataVisibility);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return Object.assign({}, defaults, parsed && typeof parsed === 'object' ? parsed : {});
      } catch (_) {
        return defaults;
      }
    }

    function saveUserDataVisibilityState() {
      const stateVis = {};
      Object.keys(USER_DATA_VIS_MAP).forEach(key => {
        const cb = document.getElementById(USER_DATA_VIS_MAP[key]);
        stateVis[key] = cb ? Boolean(cb.checked) : true;
      });
      try {
        localStorage.setItem(STORAGE_KEYS.userDataVisibility, JSON.stringify(stateVis));
      } catch (_) {}
      return stateVis;
    }

    function restoreUserDataVisibilityState() {
      const vis = getUserDataVisibilityState();
      Object.keys(USER_DATA_VIS_MAP).forEach(key => {
        const cb = document.getElementById(USER_DATA_VIS_MAP[key]);
        if (cb) cb.checked = vis[key] !== false;
      });
    }

    function syncProfileSummaryDisplay() {
      if (typeof applyMeasurementsHeightWeightToProfile === 'function') {
        applyMeasurementsHeightWeightToProfile(true);
      }
      const u = (document.getElementById('profUsername')?.value || state?.username || '').trim();
      const h = getProfileLockedMetricValue('profHeight');
      const w = getProfileLockedMetricValue('profWeight');
      const gRaw = (document.getElementById('profGender')?.value || '').trim();
      const gMap = { 'М': 'Мужской', 'Ж': 'Женский', 'M': 'Мужской', 'F': 'Женский' };
      const g = gMap[gRaw] || gRaw;
      const b = (document.getElementById('profBirthDate')?.value || document.getElementById('profBirthDateDisplay')?.textContent || '').trim();
      const bDisp = (b && b !== 'ДД.ММ.ГГГГ') ? b : '';
      const ageRaw = (document.getElementById('profAgeDisplay')?.textContent || '').trim();
      const ageDisp = (ageRaw && ageRaw !== '—') ? ageRaw : '';
      const notes = (document.getElementById('profNotes')?.value || '').trim();

      const elU = document.getElementById('profDisplayUsername');
      const elH = document.getElementById('profDisplayHeight');
      const bf = getProfileLockedMetricValue('profBodyFat');
      const elW = document.getElementById('profDisplayWeight');
      const elBf = document.getElementById('profDisplayBodyFat');
      const elG = document.getElementById('profDisplayGender');
      const elB = document.getElementById('profDisplayBirthDate');
      const elA = document.getElementById('profDisplayAge');
      const elN = document.getElementById('profDisplayNotes');
      if (elU) elU.textContent = u || '—';
      if (elH) elH.textContent = h ? `${h} см` : '—';
      if (elW) elW.textContent = w ? `${w} кг` : '—';
      if (elBf) elBf.textContent = bf ? `${bf.replace('.', ',')} %` : '—';
      if (elG) elG.textContent = g || '—';
      if (elB) elB.textContent = bDisp || '—';
      if (elA) elA.textContent = ageDisp || '—';
      if (elN) elN.textContent = notes || '—';

      const vis = getUserDataVisibilityState();
      document.querySelectorAll('#profileSummaryCard [data-vis-key]').forEach(item => {
        const k = item.getAttribute('data-vis-key');
        const show = vis[k] !== false;
        item.classList.toggle('hidden', !show);
      });
    }

    function restoreCachedProfileOnInit() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.profileCache);
        if (!raw) return false;
        const res = JSON.parse(raw);
        if (!res || typeof res !== 'object') return false;
        const p = res.profile || {};
        if (p['Имя пользователя']) {
          state.username = String(p['Имя пользователя']).trim();
          if (typeof syncProfileUsernameField === 'function') syncProfileUsernameField();
        }
        const hEl = document.getElementById('profHeight');
        const wEl = document.getElementById('profWeight');
        const nEl = document.getElementById('profNotes');
        if (hEl && !getProfileLockedMetricValue('profHeight')) setProfileLockedMetricDisplay('profHeight', p['Рост'] || p['рост'] || '', 'см');
        if (wEl && !getProfileLockedMetricValue('profWeight')) setProfileLockedMetricDisplay('profWeight', p['Вес'] || p['вес'] || '', 'кг');
        if (typeof setProfileGenderValue === 'function') setProfileGenderValue(p['пол'] || p['Пол'] || '');
        if (typeof setProfileBirthDateValue === 'function' && typeof formatBirthDateFromSheet === 'function') {
          setProfileBirthDateValue(formatBirthDateFromSheet(p['дата рождения'] || p['Дата рождения'] || ''));
        }
        if (nEl && !nEl.value) nEl.value = p['notes'] || '';
        if (Object.prototype.hasOwnProperty.call(res, 'strategy') && typeof applyServerStrategyState === 'function') {
          applyServerStrategyState(res.strategy);
        }
        return true;
      } catch (_) {
        return false;
      }
    }


    (function bindMovedProfileSummarySync() {
      restoreUserDataVisibilityState();
      ['profUsername', 'profHeight', 'profWeight', 'profGender', 'profBirthDate', 'profNotes'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', syncProfileSummaryDisplay);
        el.addEventListener('change', syncProfileSummaryDisplay);
      });
      Object.values(USER_DATA_VIS_MAP).forEach(cbId => {
        const cb = document.getElementById(cbId);
        if (!cb) return;
        cb.addEventListener('change', () => {
          saveUserDataVisibilityState();
          syncProfileSummaryDisplay();
        });
      });
      const btnSaveUserData = document.getElementById('btnSaveUserData') || document.querySelector('#userDataModal .primary');
      if (btnSaveUserData) {
        btnSaveUserData.addEventListener('click', () => {
          if (typeof persistUserDataModalState_ === 'function') persistUserDataModalState_();
          saveUserDataVisibilityState();
          syncProfileSummaryDisplay();
        });
      }
      syncProfileSummaryDisplay();
    })();

    loadSession();
    loadStrategyBuilderState();

    if (isLoggedIn()) {
      const cachedNext = localStorage.getItem(STORAGE_KEYS.nextWorkout);
      if (cachedNext) {
        try {
          const parsedNext = JSON.parse(cachedNext);
          state.workoutData = parsedNext;
          renderExercises(parsedNext);
          applyDraftToWorkoutInputs(parsedNext);
          setSyncStatus('Загружен кэш', 'ok');
        } catch (_) {}
      }
      const cachedAnalytics = localStorage.getItem(STORAGE_KEYS.analytics);
      if (cachedAnalytics) {
        try {
          renderAnalytics(JSON.parse(cachedAnalytics));
        } catch (_) {}
      }
      window.__APP_BOOT_LOCKED__ = true;
      bindWorkoutDraftAutosave();
      bindMeasurementDraftAutosave();
      bindUniversalDraftAutosave();
      try {
        const savedTab = localStorage.getItem(STORAGE_KEYS.activeTab);
        if (savedTab) activateTab(savedTab, { persist: false, releaseEarlyLock: false });
      } catch (_) {}
      
    const MEAS_FIELDS_CONFIG = [
      { key: 'height', label: 'Рост (см)' },
      { key: 'weight', label: 'Вес (кг)' },
      { key: 'waist', label: 'Обхват талии по пупку (см)' },
      { key: 'chest', label: 'Обхват груди (см)' },
      { key: 'thigh', label: 'Обхват бедра (см)' },
      { key: 'hips', label: 'Обхват таза (см)' },
      { key: 'neck', label: 'Обхват шеи (см)' },
      { key: 'bicep', label: 'Обхват плеча / бицепс (см)' },
      { key: 'foldAbdomen', label: 'Складка на животе (мм)' },
      { key: 'foldSuprailiac', label: 'Складка на подвздошной (мм)' },
      { key: 'foldChest', label: 'Складка на груди (мм)' },
      { key: 'foldThigh', label: 'Складка на бедре (мм)' },
      { key: 'foldTricep', label: 'Складка на трицепсе (мм)' },
      { key: 'bodyFat', label: 'Примерный процент жира (%)' }
    ];

    function getMeasurementVisibleFieldsState() {
      const defaults = {};
      MEAS_FIELDS_CONFIG.forEach(item => { defaults[item.key] = true; });
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.measurementVisibleFields);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return defaults;
        return Object.assign({}, defaults, parsed);
      } catch (_) {
        return defaults;
      }
    }

    function saveMeasurementVisibleFieldsState(mapObj) {
      try {
        localStorage.setItem(STORAGE_KEYS.measurementVisibleFields, JSON.stringify(mapObj));
      } catch (_) {}
    }

    function parseMeasDateToObj_(raw) {
      const s = String(raw || '').trim();
      let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
      m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      return new Date();
    }

    function isMeasFieldScheduledForDate_(fieldKey, dateObj) {
      let schedMap = {};
      try {
        const raw = localStorage.getItem('workout_pwa_meas_field_schedules_v1');
        const parsed = raw ? JSON.parse(raw) : {};
        if (parsed && typeof parsed === 'object') schedMap = parsed;
      } catch (_) {}

      const cfg = schedMap[fieldKey];
      if (!cfg || typeof cfg !== 'object') return true;

      const d = (dateObj instanceof Date && !isNaN(dateObj.getTime())) ? dateObj : new Date();
      const dayOfWeek = d.getDay(); // 0=Sun..6=Sat
      const dayOfMonth = d.getDate();
      const lastDayOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

      let mode = cfg.whenMode;
      if (!mode) {
        if (cfg.lastDayOfMonth) mode = 'last_day_of_month';
        else if (Number(cfg.periodDays) > 1) mode = 'period_days';
        else if (Array.isArray(cfg.daysOfWeek) && cfg.daysOfWeek.length > 0 && cfg.daysOfWeek.length < 7) mode = 'weekdays';
        else mode = 'every_day';
      }

      if (mode === 'every_day') return true;

      if (mode === 'weekdays') {
        if (!Array.isArray(cfg.daysOfWeek) || cfg.daysOfWeek.length === 0) return false;
        return cfg.daysOfWeek.map(Number).includes(dayOfWeek);
      }

      if (mode === 'month_day') {
        let list = [];
        if (Array.isArray(cfg.monthDays) && cfg.monthDays.length) {
          list = cfg.monthDays.map(Number).filter(n => Number.isFinite(n) && n >= 1 && n <= 31);
        } else if (cfg.monthDay) {
          list = String(cfg.monthDay).split(/[,;\s]+/).map(Number).filter(n => Number.isFinite(n) && n >= 1 && n <= 31);
        }
        return list.length ? list.includes(dayOfMonth) : true;
      }

      if (mode === 'last_day_of_month') {
        return dayOfMonth === lastDayOfMonth;
      }

      if (mode === 'period_days') {
        const period = Math.max(1, Number(cfg.periodDays) || 1);
        if (period <= 1) return true;
        const rows = (() => {
          try {
            if (typeof measurementsHistoryRows !== 'undefined' && Array.isArray(measurementsHistoryRows)) return measurementsHistoryRows;
          } catch (_) {}
          return Array.isArray(window.measurementsHistoryRows) ? window.measurementsHistoryRows : [];
        })();
        const targetUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
        let lastUtc = null;
        rows.forEach(r => {
          const rd = parseMeasDateToObj_((r && (r['дата'] || r.date)) || '');
          const rUtc = Date.UTC(rd.getFullYear(), rd.getMonth(), rd.getDate());
          if (rUtc >= targetUtc) return;
          const val = r && (r[fieldKey] !== undefined ? r[fieldKey] : '');
          if (val !== '' && val !== null && val !== undefined) {
            if (lastUtc === null || rUtc > lastUtc) lastUtc = rUtc;
          }
        });
        if (lastUtc === null) return true;
        const diffDays = Math.floor((targetUtc - lastUtc) / 86400000);
        return diffDays >= period;
      }

      return true;
    }

    function applyMeasurementVisibleFields() {
      const vis = getMeasurementVisibleFieldsState();
      const dateEl = document.getElementById('measDate');
      const dateObj = parseMeasDateToObj_(dateEl ? dateEl.value : '');
      document.querySelectorAll('#measSubtabNew [data-meas-field]').forEach(el => {
        const key = el.getAttribute('data-meas-field');
        const visibleByCheck = vis[key] !== false;
        const scheduledToday = isMeasFieldScheduledForDate_(key, dateObj);
        const show = visibleByCheck && scheduledToday;
        el.classList.toggle('hidden', !show);
      });
    }

    function renderMeasFieldsModalList() {
      const wrap = document.getElementById('measFieldsCheckboxesList');
      if (!wrap) return;
      const vis = getMeasurementVisibleFieldsState();
      wrap.innerHTML = '';
      MEAS_FIELDS_CONFIG.forEach(item => {
        const row = document.createElement('div');
        row.className = 'user-data-row';

        const fieldBox = document.createElement('div');
        fieldBox.className = 'profile-age-value';
        fieldBox.style.height = '42px';
        fieldBox.style.minHeight = '42px';
        fieldBox.style.maxHeight = '42px';
        fieldBox.style.justifyContent = 'space-between';
        fieldBox.style.alignItems = 'center';
        fieldBox.style.gap = '8px';
        fieldBox.style.paddingRight = '6px';

        const labelSpan = document.createElement('span');
        labelSpan.textContent = item.label;
        labelSpan.style.overflow = 'hidden';
        labelSpan.style.textOverflow = 'ellipsis';
        labelSpan.style.whiteSpace = 'nowrap';

        const gearBtn = document.createElement('button');
        gearBtn.type = 'button';
        gearBtn.className = 'small secondary';
        gearBtn.title = 'Настройки расписания замера';
        gearBtn.setAttribute('aria-label', 'Настройки расписания замера');
        gearBtn.style.padding = '4px 7px';
        gearBtn.style.lineHeight = '1';
        gearBtn.style.flex = '0 0 auto';
        gearBtn.style.borderRadius = '7px';
        gearBtn.style.borderColor = 'rgba(148, 163, 184, 0.25)';
        gearBtn.style.background = 'rgba(15, 23, 42, 0.55)';
        gearBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;pointer-events:none;"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
        gearBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof window.openMeasFieldScheduleModal_ === 'function') {
            window.openMeasFieldScheduleModal_(item.key, item.label);
          }
        });

        fieldBox.appendChild(labelSpan);
        fieldBox.appendChild(gearBtn);

        const toggleLbl = document.createElement('label');
        toggleLbl.className = 'user-data-toggle';
        toggleLbl.title = 'Показывать на экране «Новый замер»';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.dataset.measFieldKey = item.key;
        cb.checked = vis[item.key] !== false;

        toggleLbl.appendChild(cb);
        row.appendChild(fieldBox);
        row.appendChild(toggleLbl);
        wrap.appendChild(row);
      });
    }

    (function initMeasFieldsCustomizer() {
      const btnOpen = document.getElementById('btnOpenMeasFieldsModal');
      if (btnOpen) {
        btnOpen.addEventListener('click', () => {
          renderMeasFieldsModalList();
          if (typeof openModal === 'function') openModal('measFieldsModal');
        });
      }
      const btnAll = document.getElementById('btnMeasFieldsSelectAll');
      if (btnAll) {
        btnAll.addEventListener('click', () => {
          document.querySelectorAll('#measFieldsCheckboxesList input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
          });
        });
      }
      const btnReset = document.getElementById('btnMeasFieldsResetDefault');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          document.querySelectorAll('#measFieldsCheckboxesList input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
          });
        });
      }
      const btnSave = document.getElementById('btnSaveMeasFields');
      if (btnSave) {
        btnSave.addEventListener('click', () => {
          const nextMap = {};
          MEAS_FIELDS_CONFIG.forEach(item => { nextMap[item.key] = true; });
          document.querySelectorAll('#measFieldsCheckboxesList input[type="checkbox"]').forEach(cb => {
            const key = cb.dataset.measFieldKey;
            if (key) nextMap[key] = Boolean(cb.checked);
          });
          saveMeasurementVisibleFieldsState(nextMap);
          applyMeasurementVisibleFields();
          if (typeof closeModal === 'function') closeModal('measFieldsModal');
          if (typeof logMsg === 'function') logMsg('Настройки отображаемых полей замера сохранены.');
        });
      }
      applyMeasurementVisibleFields();
    })();

      window.addEventListener('DOMContentLoaded', () => {
        restoreCachedProfileOnInit();
        restoreCachedMeasurementsOnInit();
        restoreMeasurementDraftFromStorage();
        if (typeof applyMeasurementVisibleFields === 'function') applyMeasurementVisibleFields();
        restoreUniversalDraftFromStorage();
        if (typeof applyMeasurementDateState === 'function') {
          applyMeasurementDateState({ populate: false });
        }
        if (typeof updateMeasurementTrendDeltas === 'function') {
          updateMeasurementTrendDeltas();
        }
        window.__APP_BOOT_LOCKED__ = false;
        const bootEarlyStyle = document.getElementById('earlyTabLockStyle');
        if (bootEarlyStyle) bootEarlyStyle.remove();
      }, { once: true });
      if (WEB_APP_URL) {
        loadNextWorkout().then(() => {
          if (!hasUnsavedMeasurementDraft()) {
            restoreUniversalDraftFromStorage();
          }
        }).catch(() => {});
        loadProfile();
        loadAnalytics({ source: 'startup' });
        if (typeof loadMeasurements === 'function') {
          loadMeasurements().catch(() => {});
        }
        if (typeof window.syncRecipesFromSheet_ === 'function') {
          window.syncRecipesFromSheet_({ silent: true });
        }
      }
    } else {
      clearWorkoutAndAnalyticsUi();
      resetStrategyStateToEmpty(false);
      const earlyStyle = document.getElementById('earlyTabLockStyle');
      if (earlyStyle) earlyStyle.remove();
    }

    window.addEventListener('pagehide', flushAllDraftsBeforeUnload);
    window.addEventListener('beforeunload', flushAllDraftsBeforeUnload);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) flushAllDraftsBeforeUnload();
    });

    if ('serviceWorker' in navigator) {
      let pwaRefreshing_ = false;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (pwaRefreshing_) return;
        pwaRefreshing_ = true;
        window.location.reload();
      });

      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
          logMsg('Service Worker зарегистрирован (./sw.js, v2.453).');
          if (reg.waiting && navigator.serviceWorker.controller) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                nw.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
          const checkUpdate = () => reg.update().catch(() => {});
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') checkUpdate();
          });
          window.addEventListener('pageshow', checkUpdate);
        }).catch(err => {
          logMsg('Ошибка регистрации SW: ' + err.message);
        });
      });
    }
  
    // Горизонтальная прокрутка строки вкладок с угасанием и стрелками
    function updateTabsScrollUI() {
      const wrap = document.getElementById('tabsScrollWrap');
      const row = document.getElementById('tabsRow');
      if (!wrap || !row) return;
      const maxScroll = Math.max(0, row.scrollWidth - row.clientWidth);
      const canLeft = row.scrollLeft > 2;
      const canRight = row.scrollLeft < maxScroll - 2;
      wrap.classList.toggle('can-scroll-left', canLeft);
      wrap.classList.toggle('can-scroll-right', canRight);
    }

    (function initTabsScroll() {
      const row = document.getElementById('tabsRow');
      const btnLeft = document.getElementById('tabsScrollLeft');
      const btnRight = document.getElementById('tabsScrollRight');
      if (!row) return;
      if (btnLeft) {
        btnLeft.addEventListener('click', () => {
          row.scrollBy({ left: -160, behavior: 'smooth' });
        });
      }
      if (btnRight) {
        btnRight.addEventListener('click', () => {
          row.scrollBy({ left: 160, behavior: 'smooth' });
        });
      }
      row.addEventListener('scroll', updateTabsScrollUI, { passive: true });
      window.addEventListener('resize', updateTabsScrollUI);
      window.addEventListener('load', updateTabsScrollUI);
      requestAnimationFrame(updateTabsScrollUI);
      setTimeout(updateTabsScrollUI, 150);
    })();

  
    // Выбор даты рождения прокруткой (ДД.ММ.ГГГГ) в цветовой схеме приложения
    const DRUM_ITEM_HEIGHT = 36;
    const MONTHS_RU = [
      'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
      'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];
    const BIRTH_MIN_YEAR = 1930;
    const BIRTH_MAX_YEAR = new Date().getFullYear();
    let drumDraftState = { day: 9, month: 3, year: 1983 };
    let drumScrollTimers = {};

    function pad2(n) {
      return String(n).padStart(2, '0');
    }

    function getDaysInMonth(year, month) {
      return new Date(year, month, 0).getDate();
    }

    function normalizeGenderInput(raw) {
      const s = String(raw || '').trim().toLowerCase();
      if (!s) return '';
      if (s === 'м' || s === 'муж' || s === 'мужской' || s === 'male' || s === 'm') return 'М';
      if (s === 'ж' || s === 'жен' || s === 'женский' || s === 'female' || s === 'f') return 'Ж';
      return String(raw).trim();
    }

    function setProfileGenderValue(raw) {
      const sel = document.getElementById('profGender');
      if (!sel) return;
      const norm = normalizeGenderInput(raw);
      if (norm && !Array.from(sel.options).some(o => o.value === norm)) {
        const opt = document.createElement('option');
        opt.value = norm;
        opt.textContent = norm;
        sel.appendChild(opt);
      }
      sel.value = norm;
    }

    function formatBirthDateFromSheet(val) {
      if (!val) return '';
      if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
        // Если время в полночь UTC/локальное, берем корректную календарную дату
        const y = val.getUTCFullYear();
        const m = val.getUTCMonth() + 1;
        const d = val.getUTCDate();
        if (val.getUTCHours() >= 18) {
          const shifted = new Date(val.getTime() + 6 * 3600 * 1000);
          return `${pad2(shifted.getUTCDate())}.${pad2(shifted.getUTCMonth() + 1)}.${shifted.getUTCFullYear()}`;
        }
        return `${pad2(d)}.${pad2(m)}.${y}`;
      }
      const str = String(val).trim();
      let m = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
      if (m) {
        return `${pad2(Number(m[1]))}.${pad2(Number(m[2]))}.${Number(m[3])}`;
      }
      m = str.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:[T\s].*)?$/i);
      if (m) {
        const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
        if (str.includes('T') || str.includes(' ')) {
          const parsedIso = new Date(str);
          if (!isNaN(parsedIso.getTime())) {
            const shifted = new Date(parsedIso.getTime() + 6 * 3600 * 1000);
            return `${pad2(shifted.getUTCDate())}.${pad2(shifted.getUTCMonth() + 1)}.${shifted.getUTCFullYear()}`;
          }
        }
        return `${pad2(dt.getUTCDate())}.${pad2(dt.getUTCMonth() + 1)}.${dt.getUTCFullYear()}`;
      }
      return str;
    }

    function formatYearsRu(years) {
      const n = Math.abs(Number(years));
      const mod100 = n % 100;
      if (mod100 >= 11 && mod100 <= 14) return `${n} лет`;
      const mod10 = n % 10;
      if (mod10 === 1) return `${n} год`;
      if (mod10 >= 2 && mod10 <= 4) return `${n} года`;
      return `${n} лет`;
    }

    function updateProfileAgeDisplay(birthDateStr) {
      const ageEl = document.getElementById('profAgeDisplay');
      if (!ageEl) return;
      const clean = formatBirthDateFromSheet(birthDateStr);
      const m = clean.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
      if (!m) {
        ageEl.innerHTML = '<span class="muted">—</span>';
        return;
      }
      const day = Number(m[1]);
      const month = Number(m[2]);
      const year = Number(m[3]);
      const now = new Date();
      let age = now.getFullYear() - year;
      const curMonth = now.getMonth() + 1;
      const curDay = now.getDate();
      if (curMonth < month || (curMonth === month && curDay < day)) {
        age -= 1;
      }
      if (age < 0 || age > 130) {
        ageEl.innerHTML = '<span class="muted">—</span>';
        return;
      }
      ageEl.textContent = formatYearsRu(age);
    }

    function parseBirthDateParts(str) {
      const clean = formatBirthDateFromSheet(str);
      const m = clean.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
      if (!m) return { day: 9, month: 3, year: 1983 };
      const year = Math.min(BIRTH_MAX_YEAR, Math.max(BIRTH_MIN_YEAR, Number(m[3])));
      const month = Math.min(12, Math.max(1, Number(m[2])));
      const maxD = getDaysInMonth(year, month);
      const day = Math.min(maxD, Math.max(1, Number(m[1])));
      return { day, month, year };
    }

    function setProfileBirthDateValue(str) {
      const clean = formatBirthDateFromSheet(str);
      const hidden = document.getElementById('profBirthDate');
      const disp = document.getElementById('profBirthDateDisplay');
      if (hidden) hidden.value = clean;
      if (disp) {
        if (clean) {
          disp.textContent = clean;
          disp.classList.remove('placeholder');
        } else {
          disp.textContent = 'ДД.ММ.ГГГГ';
          disp.classList.add('placeholder');
        }
      }
      updateProfileAgeDisplay(clean);
    }

    function updateBirthDrumPreview() {
      const preview = document.getElementById('birthDrumPreview');
      if (!preview) return;
      preview.textContent = `${pad2(drumDraftState.day)}.${pad2(drumDraftState.month)}.${drumDraftState.year}`;
    }

    function highlightDrumColumn(colEl, selectedValue) {
      if (!colEl) return;
      colEl.querySelectorAll('.birth-drum-item').forEach(item => {
        item.classList.toggle('active', Number(item.dataset.val) === Number(selectedValue));
      });
    }

    function populateBirthDrumColumns(smooth) {
      const dayCol = document.getElementById('drumDayCol');
      const monthCol = document.getElementById('drumMonthCol');
      const yearCol = document.getElementById('drumYearCol');
      if (!dayCol || !monthCol || !yearCol) return;

      const maxDays = getDaysInMonth(drumDraftState.year, drumDraftState.month);
      if (drumDraftState.day > maxDays) {
        drumDraftState.day = maxDays;
      }

      dayCol.innerHTML = '';
      for (let d = 1; d <= maxDays; d++) {
        const el = document.createElement('div');
        el.className = 'birth-drum-item';
        el.dataset.val = String(d);
        el.textContent = pad2(d);
        el.addEventListener('click', () => {
          drumDraftState.day = d;
          dayCol.scrollTo({ top: (d - 1) * DRUM_ITEM_HEIGHT, behavior: 'smooth' });
          highlightDrumColumn(dayCol, d);
          updateBirthDrumPreview();
        });
        dayCol.appendChild(el);
      }

      if (!monthCol.dataset.ready) {
        monthCol.innerHTML = '';
        for (let m = 1; m <= 12; m++) {
          const el = document.createElement('div');
          el.className = 'birth-drum-item';
          el.dataset.val = String(m);
          el.textContent = MONTHS_RU[m - 1];
          el.addEventListener('click', () => {
            drumDraftState.month = m;
            monthCol.scrollTo({ top: (m - 1) * DRUM_ITEM_HEIGHT, behavior: 'smooth' });
            highlightDrumColumn(monthCol, m);
            populateBirthDrumColumns(true);
            updateBirthDrumPreview();
          });
          monthCol.appendChild(el);
        }
        monthCol.dataset.ready = '1';
      }

      if (!yearCol.dataset.ready) {
        yearCol.innerHTML = '';
        for (let y = BIRTH_MIN_YEAR; y <= BIRTH_MAX_YEAR; y++) {
          const el = document.createElement('div');
          el.className = 'birth-drum-item';
          el.dataset.val = String(y);
          el.textContent = String(y);
          el.addEventListener('click', () => {
            drumDraftState.year = y;
            yearCol.scrollTo({ top: (y - BIRTH_MIN_YEAR) * DRUM_ITEM_HEIGHT, behavior: 'smooth' });
            highlightDrumColumn(yearCol, y);
            populateBirthDrumColumns(true);
            updateBirthDrumPreview();
          });
          yearCol.appendChild(el);
        }
        yearCol.dataset.ready = '1';
      }

      const behavior = smooth ? 'smooth' : 'auto';
      dayCol.scrollTo({ top: (drumDraftState.day - 1) * DRUM_ITEM_HEIGHT, behavior });
      monthCol.scrollTo({ top: (drumDraftState.month - 1) * DRUM_ITEM_HEIGHT, behavior });
      yearCol.scrollTo({ top: (drumDraftState.year - BIRTH_MIN_YEAR) * DRUM_ITEM_HEIGHT, behavior });

      highlightDrumColumn(dayCol, drumDraftState.day);
      highlightDrumColumn(monthCol, drumDraftState.month);
      highlightDrumColumn(yearCol, drumDraftState.year);
      updateBirthDrumPreview();
    }

    function attachDrumScrollHandler(colEl, key, getValByIndex, onValueChanged) {
      if (!colEl) return;
      colEl.addEventListener('scroll', () => {
        const idx = Math.round(colEl.scrollTop / DRUM_ITEM_HEIGHT);
        const maxIdx = Math.max(0, colEl.children.length - 1);
        const clamped = Math.min(maxIdx, Math.max(0, idx));
        const val = getValByIndex(clamped);
        highlightDrumColumn(colEl, val);

        clearTimeout(drumScrollTimers[key]);
        drumScrollTimers[key] = setTimeout(() => {
          const prev = drumDraftState[key];
          drumDraftState[key] = val;
          colEl.scrollTo({ top: clamped * DRUM_ITEM_HEIGHT, behavior: 'smooth' });
          if (typeof onValueChanged === 'function' && prev !== val) {
            onValueChanged(val);
          } else {
            updateBirthDrumPreview();
          }
        }, 75);
      }, { passive: true });
    }

    (function initBirthDatePicker() {
      const btnOpen = document.getElementById('btnOpenBirthPicker');
      const btnConfirm = document.getElementById('btnConfirmBirthDate');
      const btnClear = document.getElementById('btnClearBirthDate');
      const dayCol = document.getElementById('drumDayCol');
      const monthCol = document.getElementById('drumMonthCol');
      const yearCol = document.getElementById('drumYearCol');

      attachDrumScrollHandler(
        dayCol,
        'day',
        (i) => i + 1,
        () => updateBirthDrumPreview()
      );
      attachDrumScrollHandler(
        monthCol,
        'month',
        (i) => i + 1,
        () => {
          populateBirthDrumColumns(true);
          updateBirthDrumPreview();
        }
      );
      attachDrumScrollHandler(
        yearCol,
        'year',
        (i) => BIRTH_MIN_YEAR + i,
        () => {
          populateBirthDrumColumns(true);
          updateBirthDrumPreview();
        }
      );

      if (btnOpen) {
        btnOpen.addEventListener('click', () => {
          const currentVal = document.getElementById('profBirthDate')?.value || '';
          drumDraftState = parseBirthDateParts(currentVal);
          openModal('birthDateModal');
          requestAnimationFrame(() => populateBirthDrumColumns(false));
        });
      }

      if (btnConfirm) {
        btnConfirm.addEventListener('click', () => {
          const formatted = `${pad2(drumDraftState.day)}.${pad2(drumDraftState.month)}.${drumDraftState.year}`;
          setProfileBirthDateValue(formatted);
          closeModal('birthDateModal');
        });
      }

      if (btnClear) {
        btnClear.addEventListener('click', () => {
          setProfileBirthDateValue('');
          closeModal('birthDateModal');
        });
      }
    })();

  
    // Открытие окна настройки сплита и тренировок с экрана «Тренировка»
    (function initStrategyModalTrigger() {
      const btnOpen = document.getElementById('btnOpenStrategyModal');
      if (btnOpen) {
        btnOpen.addEventListener('click', () => {
          openModal('strategyModal');
        });
      }
    })();

  
    // === РАЗДЕЛ «ЗАМЕРЫ» ===
    let measurementsHistoryRows = []; window.measurementsHistoryRows = measurementsHistoryRows;
    var sheetBodyFatPercentValue = null;
    let measurementEditUnlockedDateKey = '';

    const BODY_FAT_EXPLANATION_TEXT = [
        'Ориентировочный % жира (округление до 0,1%) с учётом пола и даты рождения из профиля.',
        '',
        'В расчёт входят доступные замеры без подстановки средних значений по людям:',
        '• Калиперометрия по 3 складкам и перевод плотности в % жира (для мужчин: живот, грудь, бедро; для женщин: трицепс, подвздошная, бедро).',
        '• Оценка по талии и весу (с поправкой на пол).',
        '• Отношение роста к талии (с поправкой на пол).',
        '• Метод окружностей ВМС США (для мужчин: талия, шея, рост; для женщин: талия, таз, шея, рост).',
        '• ИМТ с учётом возраста (с поправкой на пол).',
        '• Отношение таза к росту.',
        '',
        'Неполные данные и точность:',
        '• Незаполненные или некорректные параметры отключают зависящие от них расчёты и не подставляются как нулевые замеры.',
        '• Значимость методов автоматически подстраивается под те замеры, которые у вас есть.',
        '• Чем меньше замеров заполнено, тем ниже точность — это ориентир динамики, а не лабораторный анализ.'
      ].join('\n');

    const MEAS_EDITABLE_INPUT_IDS = [
      'measHeight', 'measWeight', 'measWaist', 'measChest', 'measThigh',
      'measHips', 'measNeck', 'measBicep', 'measFoldAbdomen', 'measFoldSuprailiac',
      'measFoldChest', 'measFoldThigh', 'measFoldTricep'
    ];

    function normalizeMeasurementDateKey(rawVal) {
      const s = String(rawVal || '').trim();
      if (!s) return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
      if (mRu) {
        return `${mRu[3]}-${String(mRu[2]).padStart(2, '0')}-${String(mRu[1]).padStart(2, '0')}`;
      }
      if (typeof parseDdMmYyyyToDate === 'function' && typeof formatDateIsoLocal === 'function') {
        const dt = parseDdMmYyyyToDate(s);
        if (dt) return formatDateIsoLocal(dt);
      }
      return s;
    }

    function formatMeasurementDisplayDate(rawVal) {
      const s = String(rawVal || '').trim();
      if (!s) return '';
      if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
      const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (mIso) return `${mIso[3]}.${mIso[2]}.${mIso[1]}`;
      const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
      if (mRu) return `${String(mRu[1]).padStart(2, '0')}.${String(mRu[2]).padStart(2, '0')}.${mRu[3]}`;
      return s;
    }

    function findMeasurementRowByDateKey(dateKey) {
      if (!dateKey || !Array.isArray(measurementsHistoryRows)) return null;
      const matches = measurementsHistoryRows.filter(r => normalizeMeasurementDateKey(r['дата']) === dateKey);
      if (matches.length === 0) return null;
      return matches[matches.length - 1];
    }

    function getLatestMeasurementRow() {
      if (!Array.isArray(measurementsHistoryRows) || measurementsHistoryRows.length === 0) return null;
      return measurementsHistoryRows[measurementsHistoryRows.length - 1];
    }

    function setMeasurementAutoStyle(el, isAuto) {
      if (!el) return;
      if (isAuto) {
        el.classList.add('meas-auto-filled');
      } else {
        el.classList.remove('meas-auto-filled');
      }
    }

    function markAllMeasurementInputsAuto(isAuto) {
      MEAS_EDITABLE_INPUT_IDS.forEach(id => {
        const el = document.getElementById(id);
        setMeasurementAutoStyle(el, isAuto && Boolean(el && String(el.value || '').trim() !== ''));
      });
      const disp = document.getElementById('measEstimatedFatDisplay');
      setMeasurementAutoStyle(disp, isAuto && Boolean(disp && disp.textContent.trim() !== '—'));
    }

    function parseNumInput(id) {
      const el = document.getElementById(id);
      if (!el) return null;
      const raw = String(el.value || '').trim().replace(',', '.');
      if (raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    }

    function normalizeSheetNumStr(val) {
      if (val === null || val === undefined) return '';
      return String(val).trim().replace(',', '.');
    }

    function getSheetBodyFatFromRow(row) {
      if (!row || typeof row !== 'object') return null;
      const keys = Object.keys(row);
      const matchedKey = keys.find(k => String(k || '').replace(/\s+/g, ' ').trim().toLowerCase() === 'примерный процент жира');
      if (!matchedKey) return null;
      const raw = String(row[matchedKey] ?? '').replace('%', '').replace(',', '.').trim();
      if (!raw) return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    }

    function getUserAgeYears() {
      const bStr = (document.getElementById('profBirthDate') && document.getElementById('profBirthDate').value) || '';
      const clean = formatBirthDateFromSheet(bStr);
      const m = clean.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
      if (!m) return 43;
      const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
      const now = new Date();
      let age = now.getFullYear() - y;
      if ((now.getMonth() + 1) < mo || ((now.getMonth() + 1) === mo && now.getDate() < d)) age -= 1;
      return (age > 0 && age < 130) ? age : 43;
    }

    function getUserGenderKey() {
      const sel = document.getElementById('profGender');
      const v = sel ? String(sel.value || '').toLowerCase() : '';
      return (v.includes('жен') || v.startsWith('ж') || v.includes('fem')) ? 'female' : 'male';
    }

    function calculateEstimatedBodyFat() {
      const gender = getUserGenderKey();
      const age = getUserAgeYears();

      const fChest = parseNumInput('measFoldChest');
      const fAbd = parseNumInput('measFoldAbdomen');
      const fThigh = parseNumInput('measFoldThigh');
      const fTri = parseNumInput('measFoldTricep');
      const fSup = parseNumInput('measFoldSuprailiac');

      if (gender === 'male' && fChest !== null && fAbd !== null && fThigh !== null && (fChest + fAbd + fThigh) > 0) {
        const s = fChest + fAbd + fThigh;
        const bodyDensity = 1.10938 - (0.0008267 * s) + (0.0000016 * s * s) - (0.0002574 * age);
        if (bodyDensity > 0.5) {
          const pct = (495 / bodyDensity) - 450;
          return Math.max(2, Math.min(60, Number(pct.toFixed(1))));
        }
      }

      if (gender === 'female' && fTri !== null && fSup !== null && fThigh !== null && (fTri + fSup + fThigh) > 0) {
        const s = fTri + fSup + fThigh;
        const bodyDensity = 1.0994921 - (0.0009929 * s) + (0.0000023 * s * s) - (0.0001392 * age);
        if (bodyDensity > 0.5) {
          const pct = (495 / bodyDensity) - 450;
          return Math.max(5, Math.min(65, Number(pct.toFixed(1))));
        }
      }

      const folds = [fChest, fAbd, fThigh, fTri, fSup].filter(v => v !== null && v > 0);
      if (folds.length >= 2) {
        const sumF = folds.reduce((a, b) => a + b, 0);
        const avgF = sumF / folds.length;
        const est = gender === 'female'
          ? (8.5 + avgF * 0.72 + age * 0.03)
          : (6.2 + avgF * 0.68 + age * 0.03);
        return Math.max(3, Math.min(60, Number(est.toFixed(1))));
      }

      const waist = parseNumInput('measWaist');
      const neck = parseNumInput('measNeck');
      const height = parseNumInput('measHeight') || parseNumInput('profHeight');
      const hips = parseNumInput('measHips');

      if (waist !== null && neck !== null && height !== null && height > 0) {
        if (gender === 'male' && (waist - neck) > 0) {
          const pct = 86.010 * Math.log10(waist - neck) - 70.041 * Math.log10(height) + 36.76;
          return Math.max(2, Math.min(60, Number(pct.toFixed(1))));
        }
        if (gender === 'female' && hips !== null && (waist + hips - neck) > 0) {
          const pct = 163.205 * Math.log10(waist + hips - neck) - 97.684 * Math.log10(height) - 78.387;
          return Math.max(5, Math.min(65, Number(pct.toFixed(1))));
        }
      }

      return null;
    }

    const MEAS_DELTA_CONFIG = [
      { inputId: 'measHeight', badgeId: 'measDeltaHeight', key: 'Рост', unit: 'см' },
      { inputId: 'measWeight', badgeId: 'measDeltaWeight', key: 'вес', unit: 'кг' },
      { inputId: 'measWaist', badgeId: 'measDeltaWaist', key: 'обхват талии по пупку', unit: 'см' },
      { inputId: 'measChest', badgeId: 'measDeltaChest', key: 'обхват груди', unit: 'см' },
      { inputId: 'measThigh', badgeId: 'measDeltaThigh', key: 'обхват бедра', unit: 'см' },
      { inputId: 'measHips', badgeId: 'measDeltaHips', key: 'обхват таза', unit: 'см' },
      { inputId: 'measNeck', badgeId: 'measDeltaNeck', key: 'обхват шеи', unit: 'см' },
      { inputId: 'measBicep', badgeId: 'measDeltaBicep', key: 'обхват плеча (бицепс)', unit: 'см' },
      { inputId: 'measFoldAbdomen', badgeId: 'measDeltaFoldAbdomen', key: 'складка на животе', unit: 'мм' },
      { inputId: 'measFoldSuprailiac', badgeId: 'measDeltaFoldSuprailiac', key: 'складка на подвздошной', unit: 'мм' },
      { inputId: 'measFoldChest', badgeId: 'measDeltaFoldChest', key: 'складка на груди', unit: 'мм' },
      { inputId: 'measFoldThigh', badgeId: 'measDeltaFoldThigh', key: 'складка на бедре', unit: 'мм' },
      { inputId: 'measFoldTricep', badgeId: 'measDeltaFoldTricep', key: 'складка на трицепсе', unit: 'мм' }
    ];

    function getPreviousMeasurementRowForComparison() {
      const list = Array.isArray(measurementsHistoryRows) ? measurementsHistoryRows : [];
      if (!list.length) return null;

      const sorted = list.slice().sort((a, b) => {
        const da = typeof parseMeasurementDateObj === 'function' ? parseMeasurementDateObj(a['дата']) : null;
        const db = typeof parseMeasurementDateObj === 'function' ? parseMeasurementDateObj(b['дата']) : null;
        if (da && db) return da.getTime() - db.getTime();
        if (da) return -1;
        if (db) return 1;
        return 0;
      });

      const dateEl = document.getElementById('measDate');
      const curDateStr = dateEl ? formatBirthDateFromSheet(dateEl.value || '') : '';
      const curTs = curDateStr && typeof parseMeasurementDateObj === 'function' ? parseMeasurementDateObj(curDateStr) : null;

      if (curTs) {
        const earlier = sorted.filter(r => {
          const d = typeof parseMeasurementDateObj === 'function' ? parseMeasurementDateObj(r['дата']) : null;
          return d && d.getTime() < curTs.getTime();
        });
        if (earlier.length > 0) {
          return earlier[earlier.length - 1];
        }
      }

      if (sorted.length >= 2 && curDateStr && String(sorted[sorted.length - 1]['дата'] || '').trim() === curDateStr) {
        return sorted[sorted.length - 2];
      }

      return sorted[sorted.length - 1];
    }

    function applyDeltaBadgeVisual(badgeEl, curVal, prevVal, unit, prevDateLabel) {
      if (!badgeEl) return;
      if (curVal === null || !Number.isFinite(curVal) || prevVal === null || !Number.isFinite(prevVal)) {
        badgeEl.className = 'meas-delta-badge is-empty';
        badgeEl.textContent = '';
        badgeEl.removeAttribute('title');
        return;
      }

      const diff = Number((curVal - prevVal).toFixed(2));
      const absDiff = Math.abs(diff);
      const formattedAbs = Number.isInteger(absDiff) ? String(absDiff) : absDiff.toFixed(1).replace('.', ',');
      const prevTxt = Number.isInteger(prevVal) ? String(prevVal) : prevVal.toFixed(1).replace('.', ',');
      const tipPrefix = prevDateLabel ? `По сравнению с ${prevDateLabel} (${prevTxt} ${unit})` : `По сравнению с прошлым замером (${prevTxt} ${unit})`;

      if (Math.abs(diff) < 0.0001) {
        badgeEl.className = 'meas-delta-badge is-same';
        badgeEl.textContent = `= 0 ${unit}`;
        badgeEl.title = `${tipPrefix}: без изменений`;
      } else if (diff > 0) {
        badgeEl.className = 'meas-delta-badge is-up';
        badgeEl.textContent = `↑ +${formattedAbs} ${unit}`;
        badgeEl.title = `${tipPrefix}: повысилось на ${formattedAbs} ${unit}`;
      } else {
        badgeEl.className = 'meas-delta-badge is-down';
        badgeEl.textContent = `↓ -${formattedAbs} ${unit}`;
        badgeEl.title = `${tipPrefix}: понизилось на ${formattedAbs} ${unit}`;
      }
    }

    function updateMeasurementTrendDeltas() {
      const prevRow = getPreviousMeasurementRowForComparison();
      const prevDate = prevRow ? String(prevRow['дата'] || '').trim() : '';

      MEAS_DELTA_CONFIG.forEach(cfg => {
        const badgeEl = document.getElementById(cfg.badgeId);
        if (!badgeEl) return;
        if (!prevRow) {
          badgeEl.className = 'meas-delta-badge is-empty';
          badgeEl.textContent = '';
          return;
        }
        const curVal = parseNumInput(cfg.inputId);
        const prevVal = toFiniteNumOrNull(prevRow[cfg.key]);
        applyDeltaBadgeVisual(badgeEl, curVal, prevVal, cfg.unit, prevDate);
      });

      const fatBadge = document.getElementById('measDeltaBodyFat');
      if (fatBadge) {
        if (!prevRow) {
          fatBadge.className = 'meas-delta-badge is-empty';
          fatBadge.textContent = '';
          return;
        }
        const curFat = (sheetBodyFatPercentValue !== null && Number.isFinite(sheetBodyFatPercentValue))
          ? sheetBodyFatPercentValue
          : getSheetBodyFatForSelectedDate();
        const prevFat = (typeof getSheetBodyFatFromRow === 'function' && getSheetBodyFatFromRow(prevRow) !== null)
          ? getSheetBodyFatFromRow(prevRow)
          : (typeof computeRowBodyFatFallback === 'function' ? computeRowBodyFatFallback(prevRow) : null);
        applyDeltaBadgeVisual(fatBadge, curFat, prevFat, '%', prevDate);
      }
    }

    function getSheetBodyFatForSelectedDate() {
      try {
        const dateEl = document.getElementById('measDate');
        const dateKey = dateEl ? normalizeMeasurementDateKey(dateEl.value.trim()) : '';
        const selectedRow = dateKey && typeof findMeasurementRowByDateKey === 'function'
          ? findMeasurementRowByDateKey(dateKey)
          : null;
        const targetRow = selectedRow || (typeof getLatestMeasurementRow === 'function' ? getLatestMeasurementRow() : null);
        if (!targetRow || typeof getSheetBodyFatFromRow !== 'function') return null;
        const sheetPct = getSheetBodyFatFromRow(targetRow);
        return (sheetPct !== null && Number.isFinite(sheetPct)) ? sheetPct : null;
      } catch (_) {
        return null;
      }
    }

    function updateEstimatedBodyFatDisplay() {
      const disp = document.getElementById('measEstimatedFatDisplay');
      if (!disp) return;
      const cachedFat = (typeof sheetBodyFatPercentValue !== 'undefined') ? sheetBodyFatPercentValue : null;
      let pct = (cachedFat !== null && Number.isFinite(cachedFat))
        ? cachedFat
        : getSheetBodyFatForSelectedDate();
      disp.textContent = (pct !== null && Number.isFinite(pct)) ? `${pct.toFixed(1).replace('.', ',')} %` : '—';
      if (typeof updateMeasurementTrendDeltas === 'function') {
        updateMeasurementTrendDeltas();
      }
    }

    function fillMeasurementInputsFromRow(row, isAuto = false) {
      if (!row || typeof row !== 'object') return;
      const fieldMap = [
        ['measHeight', 'Рост'],
        ['measWeight', 'вес'],
        ['measWaist', 'обхват талии по пупку'],
        ['measChest', 'обхват груди'],
        ['measThigh', 'обхват бедра'],
        ['measHips', 'обхват таза'],
        ['measNeck', 'обхват шеи'],
        ['measBicep', 'обхват плеча (бицепс)'],
        ['measFoldAbdomen', 'складка на животе'],
        ['measFoldSuprailiac', 'складка на подвздошной'],
        ['measFoldChest', 'складка на груди'],
        ['measFoldThigh', 'складка на бедре'],
        ['measFoldTricep', 'складка на трицепсе']
      ];

      fieldMap.forEach(([elId, colKey]) => {
        const el = document.getElementById(elId);
        if (!el) return;
        const valStr = normalizeSheetNumStr(row[colKey]);
        el.value = valStr;
        setMeasurementAutoStyle(el, Boolean(isAuto && valStr !== ''));
      });

      const sheetPct = getSheetBodyFatFromRow(row);
      sheetBodyFatPercentValue = sheetPct;
      updateEstimatedBodyFatDisplay();
      const disp = document.getElementById('measEstimatedFatDisplay');
      setMeasurementAutoStyle(disp, Boolean(isAuto && disp && disp.textContent.trim() !== '—'));
    }

    function clearDetailMeasurementFields() {
      MEAS_EDITABLE_INPUT_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.value = '';
          setMeasurementAutoStyle(el, false);
        }
      });
      sheetBodyFatPercentValue = null;
      updateEstimatedBodyFatDisplay();
      setMeasurementAutoStyle(document.getElementById('measEstimatedFatDisplay'), false);
    }

    function applyMeasurementDateState(options = {}) {
      const shouldPopulate = Boolean(options.populate);
      const dateEl = document.getElementById('measDate');
      const banner = document.getElementById('measDateStatusBanner');
      const bannerText = document.getElementById('measDateStatusText');
      const btnEdit = document.getElementById('btnEditCompletedMeasurement');
      const btnCancelEdit = document.getElementById('btnCancelEditCompletedMeasurement');
      const btnSave = document.getElementById('btnSaveMeasurement');
      const btnClear = document.getElementById('btnClearMeasurementForm');

      const rawDateVal = dateEl ? String(dateEl.value || '').trim() : '';
      const dateKey = normalizeMeasurementDateKey(rawDateVal);
      const dispDate = formatMeasurementDisplayDate(rawDateVal) || dateKey;
      const existingRow = findMeasurementRowByDateKey(dateKey);

      if (existingRow) {
        if (shouldPopulate) {
          fillMeasurementInputsFromRow(existingRow, false);
        } else {
          const sheetPct = (typeof getSheetBodyFatFromRow === 'function')
            ? getSheetBodyFatFromRow(existingRow)
            : null;
          if (sheetPct !== null && Number.isFinite(sheetPct)) {
            sheetBodyFatPercentValue = sheetPct;
          }
          if (typeof updateEstimatedBodyFatDisplay === 'function') {
            updateEstimatedBodyFatDisplay();
          }
        }
        const isUnlocked = Boolean(dateKey && measurementEditUnlockedDateKey === dateKey);
        const shouldLock = !isUnlocked;

        MEAS_EDITABLE_INPUT_IDS.forEach(id => {
          const el = document.getElementById(id);
          if (el) el.disabled = shouldLock;
        });
        if (btnSave) btnSave.disabled = shouldLock;
        if (btnClear) btnClear.disabled = shouldLock;

        if (banner && bannerText && btnEdit) {
          banner.classList.remove('hidden');
          if (isUnlocked) {
            banner.classList.add('editing-mode');
            bannerText.textContent = `Редактирование замера за ${dispDate}. После правок нажмите «Сохранить замер».`;
            btnEdit.classList.add('hidden');
            if (btnCancelEdit) btnCancelEdit.classList.remove('hidden');
          } else {
            banner.classList.remove('editing-mode');
            bannerText.textContent = `За ${dispDate} уже есть сохранённый замер. Поля заблокированы для защиты от случайного перезаписывания.`;
            btnEdit.classList.remove('hidden');
            if (btnCancelEdit) btnCancelEdit.classList.add('hidden');
          }
        }
        return;
      }

      if (shouldPopulate) {
        const latestRow = getLatestMeasurementRow();
        if (latestRow) {
          fillMeasurementInputsFromRow(latestRow, true);
        } else {
          clearDetailMeasurementFields();
          const profH = document.getElementById('profHeight');
          const hEl = document.getElementById('measHeight');
          if (hEl && profH && String(profH.value || '').trim()) {
            hEl.value = String(profH.value || '').trim();
            setMeasurementAutoStyle(hEl, true);
          }
          const profW = document.getElementById('profWeight');
          const wEl = document.getElementById('measWeight');
          if (wEl && profW && String(profW.value || '').trim()) {
            wEl.value = String(profW.value || '').trim();
            setMeasurementAutoStyle(wEl, true);
          }
        }
      }

      MEAS_EDITABLE_INPUT_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = false;
      });
      if (btnSave) btnSave.disabled = false;
      if (btnClear) btnClear.disabled = false;

      if (banner) {
        banner.classList.add('hidden');
        banner.classList.remove('editing-mode');
      }
      if (btnEdit) btnEdit.classList.remove('hidden');
      if (btnCancelEdit) btnCancelEdit.classList.add('hidden');
          if (typeof updateEstimatedBodyFatDisplay === 'function') updateEstimatedBodyFatDisplay();
    }
    function prefillMeasurementsDefaultsFromProfile() {
      const dateEl = document.getElementById('measDate');
      if (dateEl && !String(dateEl.value || '').trim()) {
        const now = new Date();
        const ruToday = `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()}`;
        dateEl.value = ruToday;
        const pickerEl = document.getElementById('measDatePicker');
        if (pickerEl && typeof formatDateIsoLocal === 'function') {
          pickerEl.value = formatDateIsoLocal(now);
        }
      }
      updateEstimatedBodyFatDisplay();
      applyMeasurementDateState({ populate: true });
    }

    function formatMeasurementCellWithUnit(rawVal, unit) {
      const s = String(rawVal === undefined || rawVal === null ? '' : rawVal).trim();
      if (!s || s === '—') {
        return { text: '—', empty: true };
      }
      if (!unit) {
        return { text: s, empty: false };
      }
      const normalizedNum = s.replace(',', '.');
      const num = Number(normalizedNum);
      const formatted = Number.isFinite(num)
        ? (Number.isInteger(num) ? String(num) : num.toFixed(1).replace('.', ','))
        : s;
      return { text: `${formatted} ${unit}`, empty: false };
    }

    const expandedMeasurementDayKeys = new Set();

    function renderMeasurementsHistory(rows) {
      const container = document.getElementById('measurementsHistoryContainer');
      const badge = document.getElementById('measurementsCountBadge');
      const rawList = Array.isArray(rows) ? rows : [];
      const activeRange = typeof getMeasurementHistoryDateRange === 'function'
        ? getMeasurementHistoryDateRange()
        : { from: '', to: '' };
      const activeWeekdays = typeof getMeasurementHistoryWeekdays === 'function'
        ? getMeasurementHistoryWeekdays()
        : [];
      const hasRangeFilter = Boolean(activeRange.from || activeRange.to);
      const hasWeekdayFilter = activeWeekdays.length > 0;
      const rangeFiltered = typeof filterMeasurementRowsByDateRange === 'function'
        ? filterMeasurementRowsByDateRange(rawList, activeRange)
        : rawList;
      const filteredList = hasWeekdayFilter && typeof filterMeasurementRowsByWeekdays === 'function'
        ? filterMeasurementRowsByWeekdays(rangeFiltered, activeWeekdays)
        : rangeFiltered;
      const sortOrder = typeof getMeasurementHistorySortOrder === 'function'
        ? getMeasurementHistorySortOrder()
        : 'asc';
      const list = sortOrder === 'desc' ? filteredList.slice().reverse() : filteredList.slice();
      if (typeof updateMeasHistorySortButtonUi === 'function') updateMeasHistorySortButtonUi();
      if (badge) badge.textContent = `Записей: ${list.length}`;
      if (typeof updateMeasurementTrendDeltas === 'function') updateMeasurementTrendDeltas();
      if (!container) return;

      if (list.length === 0) {
        container.innerHTML = (hasRangeFilter || hasWeekdayFilter)
          ? '<div class="muted">Нет записей на листе «Замеры» по выбранным фильтрам.</div>'
          : '<div class="muted">Записей на листе «Замеры» пока нет.</div>';
        return;
      }

      const metricFields = [
        { label: 'Рост', key: 'Рост', unit: 'см' },
        { label: 'Вес', key: 'вес', unit: 'кг' },
        { label: 'Талия по пупку', key: 'обхват талии по пупку', unit: 'см' },
        { label: 'Грудь', key: 'обхват груди', unit: 'см' },
        { label: 'Бедро', key: 'обхват бедра', unit: 'см' },
        { label: 'Таз', key: 'обхват таза', unit: 'см' },
        { label: 'Шея', key: 'обхват шеи', unit: 'см' },
        { label: 'Плечо (бицепс)', key: 'обхват плеча (бицепс)', unit: 'см' },
        { label: 'Складка на животе', key: 'складка на животе', unit: 'мм' },
        { label: 'Складка на подвздошной', key: 'складка на подвздошной', unit: 'мм' },
        { label: 'Складка на груди', key: 'складка на груди', unit: 'мм' },
        { label: 'Складка на бедре', key: 'складка на бедре', unit: 'мм' },
        { label: 'Складка на трицепсе', key: 'складка на трицепсе', unit: 'мм' },
        { label: 'Примерный % жира', key: 'примерный процент жира', unit: '%' }
      ];

      container.innerHTML = '';
      const listWrap = document.createElement('div');
      listWrap.className = 'meas-history-list';

      list.forEach((row, idx) => {
        const dateStr = String(row['дата'] || '').trim() || `Запись ${idx + 1}`;
        const dayKey = `${dateStr}__${idx}`;
        const isExpanded = expandedMeasurementDayKeys.has(dayKey);
        const weekday = typeof getRuWeekdayLabel === 'function' ? getRuWeekdayLabel(dateStr) : '';

        const selectedSummaryKeys = getSelectedMeasurementSummaryKeys();
        const pillsHtml = selectedSummaryKeys.map(key => {
          const mf = metricFields.find(item => item.key === key);
          if (!mf) return '';
          const fmt = formatMeasurementCellWithUnit(row[mf.key], mf.unit);
          if (fmt.empty) return '';
          return `<span class="meas-day-pill">${escapeHtml(mf.label)}: ${escapeHtml(fmt.text)}</span>`;
        }).filter(Boolean).join('');

        const filledCount = metricFields.reduce((acc, f) => {
          const fmt = formatMeasurementCellWithUnit(row[f.key], f.unit);
          return acc + (fmt.empty ? 0 : 1);
        }, 0);

        const boxEl = document.createElement('div');
        boxEl.className = 'meas-day-box' + (isExpanded ? ' expanded' : '');

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'meas-day-toggle';
        toggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

        const weekdayHtml = weekday
          ? `<span style="color: var(--muted); font-weight: 500;">(${escapeHtml(weekday)})</span>`
          : '';

        const pillsRowHtml = pillsHtml
          ? `<div class="meas-day-summary-pills">${pillsHtml}</div>`
          : '';

        toggleBtn.innerHTML = `
          <div class="meas-day-main" style="gap:8px;align-items:center;flex-wrap:nowrap;">
            <div class="meas-day-date-group" style="white-space:nowrap;flex:0 0 auto;">
              <span>${escapeHtml(dateStr)}</span>
              ${weekdayHtml}
            </div>
            <span class="meas-day-meta" style="margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;text-align:right;font-size:0.78rem;"><strong>${filledCount}</strong> / ${metricFields.length}</span>
            <span class="meas-day-right" style="flex:0 0 auto;">
              <span class="meas-day-chevron" style="color:var(--accent,#38bdf8);font-size:12px;line-height:1;">${isExpanded ? '▲' : '▼'}</span>
            </span>
          </div>
          ${pillsRowHtml}
        `;

        const bodyEl = document.createElement('div');
        bodyEl.className = 'meas-day-body' + (isExpanded ? '' : ' hidden');

        const metricsHtml = metricFields.map(f => {
          const fmt = formatMeasurementCellWithUnit(row[f.key], f.unit);
          const valCls = fmt.empty ? 'meas-day-metric-val is-empty' : 'meas-day-metric-val';
          return `
            <div class="meas-day-metric-item">
              <span class="meas-day-metric-label">${escapeHtml(f.label)}</span>
              <span class="${valCls}">${escapeHtml(fmt.text)}</span>
            </div>
          `;
        }).join('');

        bodyEl.innerHTML = `<div class="meas-day-metrics-grid">${metricsHtml}</div>`;
        const gridEl = bodyEl.querySelector('.meas-day-metrics-grid');
        if (gridEl) {
          const syncGridSingleCol_ = (el) => {
            if (!el || !el.isConnected) return;
            const cols = getComputedStyle(el).gridTemplateColumns || '';
            const colCount = cols.trim() ? cols.trim().split(/\s+/).length : 1;
            el.classList.toggle('is-single-col', colCount <= 1);
          };
          requestAnimationFrame(() => syncGridSingleCol_(gridEl));
          if (typeof ResizeObserver === 'function') {
            if (!window.__measGridResizeObserver_) {
              window.__measGridResizeObserver_ = new ResizeObserver((entries) => {
                for (const entry of entries) syncGridSingleCol_(entry.target);
              });
            }
            window.__measGridResizeObserver_.observe(gridEl);
          }
        }

        toggleBtn.addEventListener('click', () => {
          const nowExpanded = !expandedMeasurementDayKeys.has(dayKey);
          if (nowExpanded) {
            expandedMeasurementDayKeys.add(dayKey);
          } else {
            expandedMeasurementDayKeys.delete(dayKey);
          }
          boxEl.classList.toggle('expanded', nowExpanded);
          toggleBtn.setAttribute('aria-expanded', nowExpanded ? 'true' : 'false');
          bodyEl.classList.toggle('hidden', !nowExpanded);
          const rightLabel = toggleBtn.querySelector('.meas-day-right span:first-child');
          const chevron = toggleBtn.querySelector('.meas-day-chevron');
          if (rightLabel) rightLabel.textContent = nowExpanded ? 'Скрыть' : 'Открыть';
          if (chevron) chevron.textContent = nowExpanded ? '▲' : '▼';
        });

        const actionsRow = document.createElement('div');
        actionsRow.style.cssText = 'display:flex;justify-content:flex-end;margin-top:10px;';
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'small';
        editBtn.textContent = 'Изменить';
        editBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const iso = typeof parseMeasurementDateObj === 'function' ? (() => {
            const dObj = parseMeasurementDateObj(dateStr);
            if (!dObj) return '';
            const y = dObj.getFullYear();
            const m = String(dObj.getMonth() + 1).padStart(2, '0');
            const d = String(dObj.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
          })() : '';
          const measDateInput = document.getElementById('measDate') || document.getElementById('measDateInput');
          const measDatePicker = document.getElementById('measDatePicker');
          if (measDateInput) {
            measDateInput.value = dateStr;
            measDateInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (measDatePicker && iso) {
            measDatePicker.value = iso;
            measDatePicker.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (typeof setMeasurementSubtab === 'function') {
            setMeasurementSubtab('new');
          } else {
            const tabBtn = document.querySelector('[data-meas-subtab="new"]');
            if (tabBtn) tabBtn.click();
          }
          const dateKeyToUnlock = (typeof normalizeMeasurementDateKey === 'function')
            ? normalizeMeasurementDateKey(dateStr)
            : '';
          if (dateKeyToUnlock) {
            measurementEditUnlockedDateKey = dateKeyToUnlock;
          }
          if (typeof applyMeasurementDateState === 'function') {
            applyMeasurementDateState({ populate: true });
          }
          const btnUnlock = document.getElementById('btnEditCompletedMeasurement');
          if (btnUnlock && !btnUnlock.classList.contains('hidden')) {
            btnUnlock.click();
          }
          if (typeof setMeasurementFormReadOnly === 'function') {
            setMeasurementFormReadOnly(false);
          }
        });
        actionsRow.appendChild(editBtn);
        bodyEl.appendChild(actionsRow);

        boxEl.appendChild(toggleBtn);
        boxEl.appendChild(bodyEl);
        listWrap.appendChild(boxEl);
      });

      container.appendChild(listWrap);
    }

    const MEAS_SUMMARY_FIELDS_CONFIG = [
      { key: 'вес', label: 'Вес' },
      { key: 'обхват талии по пупку', label: 'Талия' },
      { key: 'примерный процент жира', label: '% жира' },
      { key: 'Рост', label: 'Рост' },
      { key: 'обхват груди', label: 'Грудь' },
      { key: 'обхват бедра', label: 'Бедро' },
      { key: 'обхват таза', label: 'Таз' },
      { key: 'обхват шеи', label: 'Шея' },
      { key: 'обхват плеча (бицепс)', label: 'Плечо (бицепс)' },
      { key: 'складка на животе', label: 'Складка на животе' },
      { key: 'складка на подвздошной', label: 'Складка на подвздошной' },
      { key: 'складка на груди', label: 'Складка на груди' },
      { key: 'складка на бедре', label: 'Складка на бедре' },
      { key: 'складка на трицепсе', label: 'Складка на трицепсе' }
    ];
    const MEAS_SUMMARY_STORAGE_KEY = 'workout_pwa_meas_summary_pills_v1';
    const MEAS_HISTORY_RANGE_STORAGE_KEY = 'workout_pwa_meas_history_range_v1';

    function parseIsoDateInputObj(isoStr) {
      const s = String(isoStr || '').trim();
      const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      const dt = new Date(y, mo - 1, d);
      if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
      return dt;
    }

    function getMeasurementHistoryDateRange() {
      try {
        const raw = localStorage.getItem(MEAS_HISTORY_RANGE_STORAGE_KEY);
        if (!raw) return { from: '', to: '' };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { from: '', to: '' };
        const from = String(parsed.from || '').trim();
        const to = String(parsed.to || '').trim();
        return {
          from: parseIsoDateInputObj(from) ? from : '',
          to: parseIsoDateInputObj(to) ? to : ''
        };
      } catch (_) {
        return { from: '', to: '' };
      }
    }

    function saveMeasurementHistoryDateRange(rangeObj) {
      const from = String((rangeObj && rangeObj.from) || '').trim();
      const to = String((rangeObj && rangeObj.to) || '').trim();
      const clean = {
        from: parseIsoDateInputObj(from) ? from : '',
        to: parseIsoDateInputObj(to) ? to : ''
      };
      try {
        localStorage.setItem(MEAS_HISTORY_RANGE_STORAGE_KEY, JSON.stringify(clean));
      } catch (_) {}
      return clean;
    }

    function filterMeasurementRowsByDateRange(rows, rangeObj) {
      const list = Array.isArray(rows) ? rows : [];
      const fromDt = parseIsoDateInputObj(rangeObj && rangeObj.from);
      const toDt = parseIsoDateInputObj(rangeObj && rangeObj.to);
      if (!fromDt && !toDt) return list;
      const fromTime = fromDt ? fromDt.getTime() : -Infinity;
      const toTime = toDt ? toDt.getTime() : Infinity;
      return list.filter(row => {
        const rowDt = parseMeasurementDateObj(row && row['дата']);
        if (!rowDt) return false;
        const t = rowDt.getTime();
        return t >= fromTime && t <= toTime;
      });
    }

    const MEAS_HISTORY_WEEKDAYS_STORAGE_KEY = 'workout_pwa_meas_history_weekdays_v1';

    function getMeasurementHistoryWeekdays() {
      try {
        const raw = localStorage.getItem(MEAS_HISTORY_WEEKDAYS_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return Array.from(new Set(parsed.map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 0 && n <= 6)));
      } catch (_) {
        return [];
      }
    }

    function saveMeasurementHistoryWeekdays(days) {
      const clean = Array.from(new Set((Array.isArray(days) ? days : []).map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 0 && n <= 6)));
      try {
        localStorage.setItem(MEAS_HISTORY_WEEKDAYS_STORAGE_KEY, JSON.stringify(clean));
      } catch (_) {}
      return clean;
    }

    function filterMeasurementRowsByWeekdays(rows, selectedDays) {
      const list = Array.isArray(rows) ? rows : [];
      if (!Array.isArray(selectedDays) || selectedDays.length === 0) return list;
      const daySet = new Set(selectedDays.map(Number));
      return list.filter(row => {
        const rowDt = parseMeasurementDateObj(row && row['дата']);
        if (!rowDt) return false;
        return daySet.has(rowDt.getDay());
      });
    }

    function renderMeasHistoryWeekdaysSelector(selectedDays) {
      const rowEl = document.getElementById('measHistoryWeekdaysRow');
      if (!rowEl) return;
      const daySet = new Set((Array.isArray(selectedDays) ? selectedDays : []).map(Number));
      rowEl.innerHTML = WEEKDAYS.map(d => {
        const checked = daySet.has(d.id);
        return `
          <label class="day-chip ${checked ? 'checked' : ''}">
            <input type="checkbox" data-meas-history-day-id="${d.id}" ${checked ? 'checked' : ''} />
            ${d.short}
          </label>
        `;
      }).join('');
      rowEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', () => {
          const chip = cb.closest('.day-chip');
          if (chip) chip.classList.toggle('checked', cb.checked);
        });
      });
    }

    const MEAS_HISTORY_SORT_STORAGE_KEY = 'workout_pwa_meas_history_sort_v1';

    function getMeasurementHistorySortOrder() {
      try {
        const raw = String(localStorage.getItem(MEAS_HISTORY_SORT_STORAGE_KEY) || '').trim().toLowerCase();
        return raw === 'desc' ? 'desc' : 'asc';
      } catch (_) {
        return 'asc';
      }
    }

    function saveMeasurementHistorySortOrder(order) {
      const clean = order === 'desc' ? 'desc' : 'asc';
      try {
        localStorage.setItem(MEAS_HISTORY_SORT_STORAGE_KEY, clean);
      } catch (_) {}
      return clean;
    }

    function updateMeasHistorySortButtonUi() {
      const order = getMeasurementHistorySortOrder();
      const sortSel = document.getElementById('measHistorySortSelect');
      if (sortSel) sortSel.value = order;
    }

    function openNativeDatePickerForInput(pickerEl) {
      if (!pickerEl) return;
      if (!pickerEl.value && typeof formatDateIsoLocal === 'function') {
        pickerEl.value = formatDateIsoLocal(new Date());
      }
      try {
        if (typeof pickerEl.showPicker === 'function') {
          pickerEl.showPicker();
          return;
        }
      } catch (_) {}
      pickerEl.focus();
      pickerEl.click();
    }

    function syncMeasHistoryRangeInputs(rangeObj) {
      const fromIso = (rangeObj && rangeObj.from) || '';
      const toIso = (rangeObj && rangeObj.to) || '';
      const fromEl = document.getElementById('measHistoryDateFrom');
      const toEl = document.getElementById('measHistoryDateTo');
      const fromTextEl = document.getElementById('measHistoryDateFromText');
      const toTextEl = document.getElementById('measHistoryDateToText');
      if (fromEl) fromEl.value = fromIso;
      if (toEl) toEl.value = toIso;
      if (fromTextEl) fromTextEl.value = fromIso && typeof isoToDdMmYyyy === 'function' ? isoToDdMmYyyy(fromIso) : '';
      if (toTextEl) toTextEl.value = toIso && typeof isoToDdMmYyyy === 'function' ? isoToDdMmYyyy(toIso) : '';
    }

    function resolveDateRangeInputIso(pickerEl, textEl) {
      const rawText = textEl ? String(textEl.value || '').trim() : '';
      if (rawText) {
        const dt = typeof parseDdMmYyyyToDate === 'function' ? parseDdMmYyyyToDate(rawText) : null;
        if (dt && typeof formatDateIsoLocal === 'function') {
          return formatDateIsoLocal(dt);
        }
      }
      const rawPicker = pickerEl ? String(pickerEl.value || '').trim() : '';
      return parseIsoDateInputObj(rawPicker) ? rawPicker : '';
    }

    function getSelectedMeasurementSummaryKeys() {
      try {
        const raw = localStorage.getItem(MEAS_SUMMARY_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const allowed = new Set(MEAS_SUMMARY_FIELDS_CONFIG.map(x => x.key));
        return parsed.filter(k => allowed.has(k));
      } catch (_) {
        return [];
      }
    }

    function saveSelectedMeasurementSummaryKeys(keys) {
      const allowed = new Set(MEAS_SUMMARY_FIELDS_CONFIG.map(x => x.key));
      const clean = Array.from(new Set((Array.isArray(keys) ? keys : []).filter(k => allowed.has(k))));
      try {
        localStorage.setItem(MEAS_SUMMARY_STORAGE_KEY, JSON.stringify(clean));
      } catch (_) {}
      return clean;
    }

    function renderMeasSummarySettingsModalList(selectedKeys) {
      const listEl = document.getElementById('measSummaryCheckboxesList');
      if (!listEl) return;
      const selectedSet = new Set(selectedKeys || []);
      listEl.innerHTML = MEAS_SUMMARY_FIELDS_CONFIG.map(field => {
        const checked = selectedSet.has(field.key) ? 'checked' : '';
        return `
          <label class="meas-summary-option-chip" title="${escapeHtml(field.label)}">
            <span class="meas-summary-option-label">${escapeHtml(field.label)}</span>
            <input type="checkbox" data-meas-summary-key="${escapeHtml(field.key)}" ${checked} />
          </label>
        `;
      }).join('');
    }

    function openMeasSummarySettingsModal() {
      renderMeasSummarySettingsModalList(getSelectedMeasurementSummaryKeys());
      syncMeasHistoryRangeInputs(getMeasurementHistoryDateRange());
      renderMeasHistoryWeekdaysSelector(getMeasurementHistoryWeekdays());
      openModal('measSummarySettingsModal');
    }

    (function initMeasurementsSummarySettingsControls() {
      function bindSummarySettings() {
        updateMeasHistorySortButtonUi();

        const sortSelect = document.getElementById('measHistorySortSelect');
        if (sortSelect && !sortSelect.dataset.boundMeasSort) {
          sortSelect.dataset.boundMeasSort = '1';
          sortSelect.addEventListener('change', () => {
            saveMeasurementHistorySortOrder(sortSelect.value === 'desc' ? 'desc' : 'asc');
            updateMeasHistorySortButtonUi();
            renderMeasurementsHistory(measurementsHistoryRows);
          });
        }

        const btnPickFrom = document.getElementById('btnPickMeasHistoryDateFrom');
        const pickerFrom = document.getElementById('measHistoryDateFrom');
        const textFrom = document.getElementById('measHistoryDateFromText');
        if (btnPickFrom && pickerFrom && !btnPickFrom.dataset.boundPickFrom) {
          btnPickFrom.dataset.boundPickFrom = '1';
          btnPickFrom.addEventListener('click', () => openNativeDatePickerForInput(pickerFrom));
        }
        if (pickerFrom && textFrom && !pickerFrom.dataset.boundSyncFrom) {
          pickerFrom.dataset.boundSyncFrom = '1';
          pickerFrom.addEventListener('change', () => {
            if (pickerFrom.value && typeof isoToDdMmYyyy === 'function') {
              textFrom.value = isoToDdMmYyyy(pickerFrom.value);
            }
          });
        }

        const btnPickTo = document.getElementById('btnPickMeasHistoryDateTo');
        const pickerTo = document.getElementById('measHistoryDateTo');
        const textTo = document.getElementById('measHistoryDateToText');
        if (btnPickTo && pickerTo && !btnPickTo.dataset.boundPickTo) {
          btnPickTo.dataset.boundPickTo = '1';
          btnPickTo.addEventListener('click', () => openNativeDatePickerForInput(pickerTo));
        }
        if (pickerTo && textTo && !pickerTo.dataset.boundSyncTo) {
          pickerTo.dataset.boundSyncTo = '1';
          pickerTo.addEventListener('change', () => {
            if (pickerTo.value && typeof isoToDdMmYyyy === 'function') {
              textTo.value = isoToDdMmYyyy(pickerTo.value);
            }
          });
        }

        const btnOpen = document.getElementById('btnOpenMeasSummarySettings');
        if (btnOpen && !btnOpen.dataset.boundSummaryOpen) {
          btnOpen.dataset.boundSummaryOpen = '1';
          btnOpen.addEventListener('click', openMeasSummarySettingsModal);
        }

        const btnAllHistory = document.getElementById('btnMeasHistoryAllTime');
        if (btnAllHistory && !btnAllHistory.dataset.boundMeasAllHistory) {
          btnAllHistory.dataset.boundMeasAllHistory = '1';
          btnAllHistory.addEventListener('click', () => {
            syncMeasHistoryRangeInputs({ from: '', to: '' });
            renderMeasHistoryWeekdaysSelector([]);
          });
        }

        const btnReset = document.getElementById('btnResetMeasSummarySettings');
        if (btnReset && !btnReset.dataset.boundSummaryReset) {
          btnReset.dataset.boundSummaryReset = '1';
          btnReset.addEventListener('click', () => {
            renderMeasSummarySettingsModalList([]);
          });
        }

        const btnSave = document.getElementById('btnSaveMeasSummarySettings');
        if (btnSave && !btnSave.dataset.boundSummarySave) {
          btnSave.dataset.boundSummarySave = '1';
          btnSave.addEventListener('click', () => {
            const fromEl = document.getElementById('measHistoryDateFrom');
            const toEl = document.getElementById('measHistoryDateTo');
            const fromTextEl = document.getElementById('measHistoryDateFromText');
            const toTextEl = document.getElementById('measHistoryDateToText');
            saveMeasurementHistoryDateRange({
              from: resolveDateRangeInputIso(fromEl, fromTextEl),
              to: resolveDateRangeInputIso(toEl, toTextEl)
            });
            const dayBoxes = Array.from(document.querySelectorAll('#measHistoryWeekdaysRow input[type="checkbox"][data-meas-history-day-id]'));
            const chosenDays = dayBoxes.filter(b => b.checked).map(b => Number(b.getAttribute('data-meas-history-day-id')));
            saveMeasurementHistoryWeekdays(chosenDays);
            const boxes = Array.from(document.querySelectorAll('#measSummaryCheckboxesList input[type="checkbox"][data-meas-summary-key]'));
            const chosen = boxes.filter(b => b.checked).map(b => b.getAttribute('data-meas-summary-key'));
            saveSelectedMeasurementSummaryKeys(chosen);
            renderMeasurementsHistory(measurementsHistoryRows);
            closeModal('measSummarySettingsModal');
          });
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindSummarySettings);
      } else {
        bindSummarySettings();
      }
    })();

    async function loadMeasurements() {
      if (!isLoggedIn()) {
        renderMeasurementsHistory([]);
        return;
      }
      setRefreshButtonBusy('btnReloadMeasurements', true);
      try {
        const res = await callApi('getMeasurements', {});
        measurementsHistoryRows = Array.isArray(res.rows) ? res.rows : []; window.measurementsHistoryRows = measurementsHistoryRows;
        try {
          localStorage.setItem(STORAGE_KEYS.measurementsCache, JSON.stringify(measurementsHistoryRows));
        } catch (_) {}
        renderMeasurementsHistory(measurementsHistoryRows);
        renderMeasurementDynamicsCharts(measurementsHistoryRows);
        const hasDraft = (typeof hasUnsavedMeasurementDraft === 'function') ? hasUnsavedMeasurementDraft() : false;
        applyMeasurementDateState({ populate: !hasDraft });
        if (hasDraft && typeof restoreUniversalDraftFromStorage === 'function') {
          restoreUniversalDraftFromStorage();
        }
        logMsg(`Загружено замеров: ${measurementsHistoryRows.length}.`);
      } catch (err) {
        const msg = err && err.message ? String(err.message) : String(err);
        if (false && msg.toLowerCase().includes('failed to fetch') && !loadMeasurementsFromSheet._retried) {
          loadMeasurementsFromSheet._retried = true;
          await new Promise(r => setTimeout(r, 900));
          try {
            return await loadMeasurementsFromSheet(forceRemote);
          } finally {
            loadMeasurementsFromSheet._retried = false;
          }
        }
        loadMeasurementsFromSheet._retried = false;
        logMsg('Ошибка загрузки замеров: ' + msg);
      } finally {
        setRefreshButtonBusy('btnReloadMeasurements', false);
      }
    }

    let pendingMeasurementConfirmResolver = null;

    function getLastMeasuredValuesMap_() {
      const map = {
        'Рост': '',
        'вес': '',
        'обхват талии по пупку': '',
        'обхват груди': '',
        'обхват бедра': '',
        'обхват таза': '',
        'обхват шеи': '',
        'обхват плеча (бицепс)': '',
        'складка на животе': '',
        'складка на подвздошной': '',
        'складка на груди': '',
        'складка на бедре': '',
        'складка на трицепсе': ''
      };
      const rows = (() => {
        try {
          if (typeof measurementsHistoryRows !== 'undefined' && Array.isArray(measurementsHistoryRows)) return measurementsHistoryRows;
        } catch (_) {}
        return Array.isArray(window.measurementsHistoryRows) ? window.measurementsHistoryRows : [];
      })();
      for (let i = rows.length - 1; i >= 0; i--) {
        const r = rows[i] || {};
        for (const k of Object.keys(map)) {
          if (map[k] !== '') continue;
          const v = r[k];
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            map[k] = v;
          }
        }
      }
      return map;
    }

    function askSaveMeasurementConfirm_(missingLabels) {
      return new Promise((resolve) => {
        pendingMeasurementConfirmResolver = resolve;
        const modal = document.getElementById('saveMeasurementConfirmModal');
        const listEl = document.getElementById('saveMeasurementMissingList');
        if (listEl) {
          listEl.textContent = missingLabels.length ? ('Не заполнено: ' + missingLabels.join(', ')) : '';
        }
        if (modal) {
          modal.style.display = '';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('saveMeasurementConfirmModal');
      });
    }

    function resolveSaveMeasurementConfirm_(accepted) {
      const modal = document.getElementById('saveMeasurementConfirmModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.style.zIndex = '';
        modal.style.display = 'none';
      }
      const resolver = pendingMeasurementConfirmResolver;
      pendingMeasurementConfirmResolver = null;
      if (typeof resolver === 'function') resolver(Boolean(accepted));
    }

    async function saveMeasurement(skipConfirm = false) {
      if (!isLoggedIn()) {
        logMsg('Сначала выполните вход в профиль.');
        return;
      }
      const dateStr = formatBirthDateFromSheet((document.getElementById('measDate') || {}).value || '');

      const fieldDefs = [
        { key: 'Рост', id: 'measHeight', label: 'Рост' },
        { key: 'вес', id: 'measWeight', label: 'вес' },
        { key: 'обхват талии по пупку', id: 'measWaist', label: 'обхват талии по пупку' },
        { key: 'обхват груди', id: 'measChest', label: 'обхват груди' },
        { key: 'обхват бедра', id: 'measThigh', label: 'обхват бедра' },
        { key: 'обхват таза', id: 'measHips', label: 'обхват таза' },
        { key: 'обхват шеи', id: 'measNeck', label: 'обхват шеи' },
        { key: 'обхват плеча (бицепс)', id: 'measBicep', label: 'обхват плеча (бицепс)' },
        { key: 'складка на животе', id: 'measFoldAbdomen', label: 'складка на животе' },
        { key: 'складка на подвздошной', id: 'measFoldSuprailiac', label: 'складка на подвздошной' },
        { key: 'складка на груди', id: 'measFoldChest', label: 'складка на груди' },
        { key: 'складка на бедре', id: 'measFoldThigh', label: 'складка на бедре' },
        { key: 'складка на трицепсе', id: 'measFoldTricep', label: 'складка на трицепсе' }
      ];

      const lastMap = getLastMeasuredValuesMap_();
      const missingLabels = [];
      const payloadRow = { 'дата': dateStr };

      for (const f of fieldDefs) {
        const rawVal = parseNumInput(f.id);
        const hasVal = rawVal !== null && rawVal !== undefined && rawVal !== '';
        if (hasVal) {
          payloadRow[f.key] = rawVal;
        } else {
          missingLabels.push(f.label);
          payloadRow[f.key] = lastMap[f.key] !== '' ? lastMap[f.key] : '';
        }
      }

      if (!skipConfirm && missingLabels.length > 0) {
        const ok = await askSaveMeasurementConfirm_(missingLabels);
        if (!ok) {
          if (typeof logMsg === 'function') logMsg('Сохранение замера отменено.');
          return;
        }
      }

      setRefreshButtonBusy('btnSaveMeasurement', true);
      try {
        await callApi('saveMeasurement', { row: payloadRow });
        measurementEditUnlockedDateKey = '';
        sheetBodyFatPercentValue = null;
        logMsg('Замер сохранён в лист «Замеры».');
        clearMeasurementDraftStorage();
        await loadMeasurements();
        const savedPct = (typeof getSheetBodyFatForSelectedDate === 'function')
          ? getSheetBodyFatForSelectedDate()
          : null;
        if (savedPct !== null && Number.isFinite(savedPct)) {
          sheetBodyFatPercentValue = savedPct;
        }
        if (typeof updateEstimatedBodyFatDisplay === 'function') {
          updateEstimatedBodyFatDisplay();
        }
        const dispEl = document.getElementById('measEstimatedFatDisplay');
        if (dispEl && typeof setMeasurementAutoStyle === 'function') {
          setMeasurementAutoStyle(dispEl, false);
        }
      } catch (err) {
        logMsg('Ошибка сохранения замера: ' + err.message);
      } finally {
        setRefreshButtonBusy('btnSaveMeasurement', false);
      }
    }

    (function initMeasurementsUi() {
      const infoModal = document.getElementById('bodyFatInfoModal');
      const infoBody = document.getElementById('bodyFatInfoModalBody');
      if (infoBody) {
        infoBody.textContent = BODY_FAT_EXPLANATION_TEXT;
      }

      const btnInfo = document.getElementById('btnOpenBodyFatInfoModal');
      if (btnInfo && infoModal) {
        btnInfo.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openModal('bodyFatInfoModal');
        });
      }

      const btnCloseInfo = document.getElementById('btnCloseBodyFatInfoModal');
      if (btnCloseInfo && infoModal) {
        btnCloseInfo.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          infoModal.classList.add('hidden');
        });
      }

      if (infoModal) {
        infoModal.addEventListener('click', (e) => {
          if (e.target === infoModal) {
            infoModal.classList.add('hidden');
          }
        });
      }

      MEAS_EDITABLE_INPUT_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', () => {
            setMeasurementAutoStyle(el, false);
            sheetBodyFatPercentValue = null;
            updateEstimatedBodyFatDisplay();
            setMeasurementAutoStyle(document.getElementById('measEstimatedFatDisplay'), false);
          });
          el.addEventListener('change', () => {
            setMeasurementAutoStyle(el, false);
            sheetBodyFatPercentValue = null;
            updateEstimatedBodyFatDisplay();
            setMeasurementAutoStyle(document.getElementById('measEstimatedFatDisplay'), false);
          });
        }
      });

      MEAS_DELTA_CONFIG.forEach(cfg => {
        const inp = document.getElementById(cfg.inputId);
        if (inp) {
          inp.addEventListener('input', updateMeasurementTrendDeltas);
          inp.addEventListener('change', updateMeasurementTrendDeltas);
        }
      });

      const measDateTextEl = document.getElementById('measDate');
      const measDatePickerEl = document.getElementById('measDatePicker');
      const btnOpenMeasDate = document.getElementById('btnOpenMeasDatePicker');

      if (btnOpenMeasDate && measDatePickerEl) {
        btnOpenMeasDate.addEventListener('click', () => {
          const currentParsed = typeof parseDdMmYyyyToDate === 'function' && measDateTextEl
            ? parseDdMmYyyyToDate(measDateTextEl.value.trim())
            : null;
          if (typeof formatDateIsoLocal === 'function') {
            measDatePickerEl.value = formatDateIsoLocal(currentParsed || new Date());
          }
          try {
            if (typeof measDatePickerEl.showPicker === 'function') {
              measDatePickerEl.showPicker();
              return;
            }
          } catch (_) {}
          measDatePickerEl.focus();
          measDatePickerEl.click();
        });
      }

      if (measDatePickerEl && measDateTextEl && typeof isoToDdMmYyyy === 'function') {
        measDatePickerEl.addEventListener('change', () => {
          if (!measDatePickerEl.value) return;
          measDateTextEl.value = isoToDdMmYyyy(measDatePickerEl.value);
          measurementEditUnlockedDateKey = '';
          applyMeasurementDateState({ populate: true });
        });
      }

      if (measDateTextEl && measDatePickerEl && typeof parseDdMmYyyyToDate === 'function' && typeof formatDateIsoLocal === 'function') {
        measDateTextEl.addEventListener('input', () => {
          const parsed = parseDdMmYyyyToDate(measDateTextEl.value.trim());
          if (parsed) {
            measDatePickerEl.value = formatDateIsoLocal(parsed);
          }
          measurementEditUnlockedDateKey = '';
          applyMeasurementDateState({ populate: true });
        });
      }

      const btnEditMeas = document.getElementById('btnEditCompletedMeasurement');
      if (btnEditMeas) {
        btnEditMeas.addEventListener('click', () => {
          const rawDateVal = measDateTextEl ? measDateTextEl.value.trim() : '';
          const dateKey = normalizeMeasurementDateKey(rawDateVal);
          measurementEditUnlockedDateKey = dateKey;
          applyMeasurementDateState({ populate: false });
          markAllMeasurementInputsAuto(false);
          const dispDate = formatMeasurementDisplayDate(rawDateVal) || dateKey;
          logMsg(`Разблокировано редактирование замера за ${dispDate}.`);
        });
      }

      const btnCancelEditMeas = document.getElementById('btnCancelEditCompletedMeasurement');
      if (btnCancelEditMeas) {
        btnCancelEditMeas.addEventListener('click', () => {
          const rawDateVal = measDateTextEl ? measDateTextEl.value.trim() : '';
          const dateKey = normalizeMeasurementDateKey(rawDateVal);
          measurementEditUnlockedDateKey = '';
          applyMeasurementDateState({ populate: true });
          const dispDate = formatMeasurementDisplayDate(rawDateVal) || dateKey;
          logMsg(`Изменения замера за ${dispDate} отменены, поля снова заблокированы.`);
        });
      }

      const btnSave = document.getElementById('btnSaveMeasurement');
      if (btnSave) btnSave.addEventListener('click', saveMeasurement);

      const btnReload = document.getElementById('btnReloadMeasurements');
      if (btnReload) {
        btnReload.addEventListener('click', async () => {
          try {
            localStorage.removeItem(STORAGE_KEYS.measurementsCache);
          } catch (_) {}
          measurementsHistoryRows = []; window.measurementsHistoryRows = measurementsHistoryRows;
          await loadMeasurements();
        });
      }

      const btnClear = document.getElementById('btnClearMeasurementForm');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          clearDetailMeasurementFields();
        });
      }

      const howModal = document.getElementById('howToMeasureModal');
      const howGenderImg = document.getElementById('howToMeasureGenderImg');
      const howGenderCaption = document.getElementById('howToMeasureGenderCaption');
      const howGenderFigure = document.getElementById('howToMeasureGenderFigure');
      const howGallery = document.getElementById('howToMeasureGallery');

      const syncHowToMeasureIllustrationByGender = () => {
        if (!howGenderImg) return;
        const gender = (typeof getUserGenderKey === 'function') ? getUserGenderKey() : 'male';
        const isFemale = gender === 'female';
        const fileName = isFemale ? 'measurement-guide-f.webp' : 'measurement-guide-m.webp';
        const encodedSrc = './assets/' + fileName;
        const labelText = isFemale
          ? 'Карта антропометрических замеров (женщины)'
          : 'Карта антропометрических замеров (мужчины)';

        howGenderImg.alt = labelText;
        if (howGenderCaption) howGenderCaption.textContent = labelText;
        if (howGenderFigure) howGenderFigure.classList.remove('hidden');
        if (howGallery) howGallery.classList.remove('hidden');

        if (howGenderImg.getAttribute('src') !== encodedSrc) {
          howGenderImg.setAttribute('src', encodedSrc);
        }
        if (howGenderImg.complete && howGenderImg.naturalWidth > 0 && howGenderFigure) {
          howGenderFigure.classList.remove('hidden');
          if (howGallery) howGallery.classList.remove('hidden');
        }
      };

      const btnOpenHow = document.getElementById('btnOpenHowToMeasureModal');
      if (btnOpenHow && howModal) {
        btnOpenHow.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          syncHowToMeasureIllustrationByGender();
          openModal('howToMeasureModal');
        });
      }

      const btnCloseHow = document.getElementById('btnCloseHowToMeasureModal');
      if (btnCloseHow && howModal) {
        btnCloseHow.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          howModal.classList.add('hidden');
        });
      }

      if (howModal) {
        howModal.addEventListener('click', (e) => {
          if (e.target === howModal) {
            howModal.classList.add('hidden');
          }
        });
      }

      const profGenderEl = document.getElementById('profGender');
      if (profGenderEl) {
        profGenderEl.addEventListener('change', syncHowToMeasureIllustrationByGender);
      }

      const lbModal = document.getElementById('imageLightboxModal');
      const lbStage = document.getElementById('imageLightboxStage');
      const lbImg = document.getElementById('imageLightboxImg');
      const lbScaleLabel = document.getElementById('lightboxScaleLabel');
      const btnLbZoomIn = document.getElementById('btnLightboxZoomIn');
      const btnLbZoomOut = document.getElementById('btnLightboxZoomOut');
      const btnLbReset = document.getElementById('btnLightboxReset');
      const btnLbClose = document.getElementById('btnLightboxClose');

      let lbScale = 1;
      let lbTx = 0;
      let lbTy = 0;
      const MIN_SCALE = 1;
      const MAX_SCALE = 6;

      const clampPan = () => {
        if (!lbStage || !lbImg) return;
        const rect = lbStage.getBoundingClientRect();
        const baseW = lbImg.clientWidth || rect.width;
        const baseH = lbImg.clientHeight || rect.height;
        const maxX = Math.max(0, (baseW * lbScale - rect.width) * 0.5 + rect.width * 0.25);
        const maxY = Math.max(0, (baseH * lbScale - rect.height) * 0.5 + rect.height * 0.25);
        if (lbScale <= 1.01) {
          lbTx = 0;
          lbTy = 0;
        } else {
          lbTx = Math.max(-maxX, Math.min(maxX, lbTx));
          lbTy = Math.max(-maxY, Math.min(maxY, lbTy));
        }
      };

      const applyLbTransform = () => {
        if (!lbImg) return;
        clampPan();
        lbImg.style.transform = `translate3d(${lbTx}px, ${lbTy}px, 0) scale(${lbScale})`;
        if (lbScaleLabel) {
          lbScaleLabel.textContent = `${Math.round(lbScale * 100)}%`;
        }
      };

      const resetLbTransform = () => {
        lbScale = 1;
        lbTx = 0;
        lbTy = 0;
        applyLbTransform();
      };

      const zoomLbBy = (factor, cx, cy) => {
        const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number((lbScale * factor).toFixed(3))));
        if (nextScale === lbScale) return;
        if (lbStage && typeof cx === 'number' && typeof cy === 'number') {
          const rect = lbStage.getBoundingClientRect();
          const stageCenterX = rect.left + rect.width * 0.5 + lbTx;
          const stageCenterY = rect.top + rect.height * 0.5 + lbTy;
          const ratio = nextScale / lbScale;
          lbTx = (stageCenterX - cx) * ratio + cx - (rect.left + rect.width * 0.5);
          lbTy = (stageCenterY - cy) * ratio + cy - (rect.top + rect.height * 0.5);
        }
        lbScale = nextScale;
        if (lbScale <= 1.01) {
          lbScale = 1;
          lbTx = 0;
          lbTy = 0;
        }
        applyLbTransform();
      };

      const openImageLightbox = (src, altText) => {
        if (!lbModal || !lbImg || !src) return;
        lbImg.src = src;
        lbImg.alt = altText || 'Иллюстрация';
        resetLbTransform();
        lbModal.classList.remove('hidden');
      };

      const closeImageLightbox = () => {
        if (!lbModal) return;
        lbModal.classList.add('hidden');
        resetLbTransform();
      };

      if (howGenderImg) {
        howGenderImg.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          syncHowToMeasureIllustrationByGender();
          const currentSrc = howGenderImg.currentSrc || howGenderImg.getAttribute('src') || '';
          openImageLightbox(currentSrc, howGenderImg.alt || 'Карта антропометрических замеров');
        });
        howGenderImg.addEventListener('error', () => {
          if (howGenderFigure) howGenderFigure.classList.add('hidden');
          if (howGallery) howGallery.classList.add('hidden');
        });
        howGenderImg.addEventListener('load', () => {
          if (howGenderFigure) howGenderFigure.classList.remove('hidden');
          if (howGallery) howGallery.classList.remove('hidden');
        });
      }

      if (btnLbZoomIn) {
        btnLbZoomIn.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomLbBy(1.3);
        });
      }
      if (btnLbZoomOut) {
        btnLbZoomOut.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomLbBy(1 / 1.3);
        });
      }
      if (btnLbReset) {
        btnLbReset.addEventListener('click', (e) => {
          e.stopPropagation();
          resetLbTransform();
        });
      }
      if (btnLbClose) {
        btnLbClose.addEventListener('click', (e) => {
          e.stopPropagation();
          closeImageLightbox();
        });
      }

      if (lbStage) {
        lbStage.addEventListener('wheel', (e) => {
          if (!lbModal || lbModal.classList.contains('hidden')) return;
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
          zoomLbBy(factor, e.clientX, e.clientY);
        }, { passive: false });

        let isPointerDown = false;
        let movedDuringDrag = false;
        let startX = 0;
        let startY = 0;
        let startTx = 0;
        let startTy = 0;
        let activePointers = new Map();
        let lastPinchDist = null;
        let lastTapTime = 0;

        const getPinchDist = () => {
          const pts = Array.from(activePointers.values());
          if (pts.length < 2) return null;
          const dx = pts[0].x - pts[1].x;
          const dy = pts[0].y - pts[1].y;
          return Math.hypot(dx, dy);
        };

        const getPinchCenter = () => {
          const pts = Array.from(activePointers.values());
          if (pts.length < 2) return null;
          return {
            x: (pts[0].x + pts[1].x) * 0.5,
            y: (pts[0].y + pts[1].y) * 0.5
          };
        };

        lbStage.addEventListener('pointerdown', (e) => {
          if (e.target.closest('.img-lightbox-controls')) return;
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (activePointers.size >= 2) {
            isPointerDown = false;
            lastPinchDist = getPinchDist();
            return;
          }
          isPointerDown = true;
          movedDuringDrag = false;
          startX = e.clientX;
          startY = e.clientY;
          startTx = lbTx;
          startTy = lbTy;
          lbStage.classList.add('dragging');
          try { lbStage.setPointerCapture(e.pointerId); } catch (_) {}
        });

        lbStage.addEventListener('pointermove', (e) => {
          if (activePointers.has(e.pointerId)) {
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }
          if (activePointers.size >= 2) {
            const dist = getPinchDist();
            const center = getPinchCenter();
            if (dist && lastPinchDist && lastPinchDist > 0 && center) {
              movedDuringDrag = true;
              zoomLbBy(dist / lastPinchDist, center.x, center.y);
            }
            lastPinchDist = dist;
            return;
          }
          if (!isPointerDown) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (Math.hypot(dx, dy) > 5) {
            movedDuringDrag = true;
          }
          if (lbScale > 1) {
            lbTx = startTx + dx;
            lbTy = startTy + dy;
            applyLbTransform();
          }
        });

        const endPointer = (e) => {
          activePointers.delete(e.pointerId);
          if (activePointers.size < 2) {
            lastPinchDist = null;
          }
          if (isPointerDown) {
            isPointerDown = false;
            lbStage.classList.remove('dragging');
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!movedDuringDrag && Math.hypot(dx, dy) <= 5) {
              const now = Date.now();
              if (now - lastTapTime < 300) {
                if (lbScale > 1) {
                  resetLbTransform();
                } else {
                  zoomLbBy(2.2, e.clientX, e.clientY);
                }
                lastTapTime = 0;
              } else {
                lastTapTime = now;
                if (lbScale <= 1.01) {
                  closeImageLightbox();
                }
              }
            }
          }
        };

        lbStage.addEventListener('pointerup', endPointer);
        lbStage.addEventListener('pointercancel', endPointer);
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lbModal && !lbModal.classList.contains('hidden')) {
          closeImageLightbox();
        }
      });

      syncHowToMeasureIllustrationByGender();

      prefillMeasurementsDefaultsFromProfile();
    })();

(function initDeviceCacheClearModal() {
  const DRAFT_EXACT_KEYS = new Set([
    'workout_pwa_measurement_draft_v2_138',
    'workout_pwa_universal_draft_v2_140',
    'wm_health_draft_v1',
    'workout_pwa_diet_notes_v2_190',
    'workout_pwa_diet_rev_v1',
    'workout_pwa_diet_saved_dates_v2_353'
  ]);
  const DRAFT_PREFIXES = [
    'workout_pwa_draft_',
    'workout_pwa_diet_cache_',
    'workout_pwa_measurements_cache_',
    'wm_health_cache_',
    'workout_pwa_analytics_'
  ];
  const SETTINGS_EXACT_KEYS = new Set([
    'wm_health_visible_fields_v1',
    'workout_pwa_meas_visible_fields_v2_159',
    'workout_pwa_user_data_visibility_v2_150',
    'workout_pwa_meas_field_schedules_v1',
    'workout_pwa_meas_chart_series_v2_164',
    'workout_pwa_meas_custom_charts_v2_168',
    'workout_pwa_meas_history_range_v1',
    'workout_pwa_meas_history_sort_v1',
    'workout_pwa_meas_history_weekdays_v1',
    'workout_pwa_meas_summary_pills_v1',
    'workout_pwa_diet_chart_metrics_v1',
    'workout_pwa_diet_history_settings_v1',
    'workout_pwa_diet_targets_v1',
    'workout_pwa_day_report_config_v2_186',
    'workout_pwa_active_tab_v2_138'
  ]);
  const SETTINGS_PREFIXES = [
    'workout_pwa_diet_last_date_',
    'wm_health_fields_modal_state_'
  ];

  function getSelectedMode() {
    const checked = document.querySelector('input[name="deviceCacheMode"]:checked');
    return checked ? checked.value : 'drafts_only';
  }

  function renderWarning() {
    const box = document.getElementById('deviceCacheWarningBox');
    if (!box) return;
    const mode = getSelectedMode();
    if (mode === 'drafts_and_settings') {
      box.innerHTML =
        '<strong>Внимание — будет удалено:</strong>' +
        '<ul>' +
        '<li>все локальные черновики и кэшированные списки (тренировки, замеры, здоровье, рацион);</li>' +
        '<li>настройки видимости полей (включая «Здоровье» и «Замеры»), расписания, графики, цели КБЖУ и активная вкладка;</li>' +
        '<li>кэш файлов Service Worker на этом устройстве (страница перезагрузится).</li>' +
        '</ul>' +
        '<div style="margin-top: 8px;"><strong>Будет сохранено:</strong> записи в Google Таблице и авторизация сессии.</div>';
    } else {
      box.innerHTML =
        '<strong>Внимание — будет удалено:</strong>' +
        '<ul>' +
        '<li>только локальные черновики и кэшированные списки (тренировки, замеры, здоровье, рацион).</li>' +
        '</ul>' +
        '<div style="margin-top: 8px;"><strong>Будет сохранено:</strong> настройки видимости полей, графиков, расписаний, цели КБЖУ, записи в Google Таблице и авторизация сессии.</div>';
    }
  }

  function clearKeysByRules(exactSet, prefixes) {
    let removed = 0;
    try {
      const keys = Object.keys(localStorage);
      keys.forEach((k) => {
        const match = exactSet.has(k) || prefixes.some((p) => k.indexOf(p) === 0);
        if (match) {
          localStorage.removeItem(k);
          removed += 1;
        }
      });
    } catch (_) {}
    return removed;
  }

  async function runCleanup() {
    const statusEl = document.getElementById('deviceCacheClearStatus');
    const btn = document.getElementById('btnConfirmDeviceCacheClear');
    const mode = getSelectedMode();
    if (btn) btn.disabled = true;
    if (statusEl) statusEl.textContent = 'Очистка...';

    const draftsRemoved = clearKeysByRules(DRAFT_EXACT_KEYS, DRAFT_PREFIXES);
    let settingsRemoved = 0;
    let swCachesRemoved = 0;

    if (mode === 'drafts_and_settings') {
      settingsRemoved = clearKeysByRules(SETTINGS_EXACT_KEYS, SETTINGS_PREFIXES);
      try {
        sessionStorage.clear();
      } catch (_) {}
      if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
        try {
          const cacheKeys = await caches.keys();
          await Promise.all(cacheKeys.map((k) => caches.delete(k)));
          swCachesRemoved = cacheKeys.length;
        } catch (_) {}
      }
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        try {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.update().catch(() => {})));
        } catch (_) {}
      }
    }

    if (typeof logMsg === 'function') {
      logMsg(
        mode === 'drafts_and_settings'
          ? `Очистка кэша: черновиков ${draftsRemoved}, настроек ${settingsRemoved}, кэшей SW ${swCachesRemoved}.`
          : `Очистка черновиков: удалено ключей ${draftsRemoved}, настройки сохранены.`
      );
    }

    if (mode === 'drafts_and_settings') {
      if (statusEl) statusEl.textContent = 'Готово, перезагрузка...';
      setTimeout(() => {
        window.location.reload();
      }, 350);
      return;
    }

    if (statusEl) {
      statusEl.textContent = `Удалено черновиков/кэшей: ${draftsRemoved}. Настройки сохранены.`;
    }
    if (btn) btn.disabled = false;
  }

  function bind() {
    const openBtn = document.getElementById('btnClearDeviceCache');
    const modal = document.getElementById('deviceCacheClearModal');
    const confirmBtn = document.getElementById('btnConfirmDeviceCacheClear');
    const statusEl = document.getElementById('deviceCacheClearStatus');

    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        if (statusEl) statusEl.textContent = '';
        renderWarning();
        if (typeof openModal === 'function') {
          openModal('deviceCacheClearModal');
        } else {
          modal.classList.remove('hidden');
        }
      });
    }

    document.querySelectorAll('input[name="deviceCacheMode"]').forEach((r) => {
      r.addEventListener('change', renderWarning);
    });

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        runCleanup();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind, { once: true });
  } else {
    bind();
  }
})();

(function registerHistorySettingsStandard() {
  if (window.HistorySettingsStandard) return;
  function normalize(cfg) {
    const src = (cfg && typeof cfg === 'object') ? cfg : {};
    const weekdays = Array.isArray(src.weekdays)
      ? Array.from(new Set(src.weekdays.map(Number).filter((d) => d >= 0 && d <= 6)))
      : [0, 1, 2, 3, 4, 5, 6];
    const summaryKeys = Array.isArray(src.summaryKeys)
      ? Array.from(new Set(src.summaryKeys.map(String)))
      : null;
    return {
      sort: src.sort === 'asc' ? 'asc' : 'desc',
      dateFrom: String(src.dateFrom || '').trim(),
      dateTo: String(src.dateTo || '').trim(),
      weekdays: weekdays.length ? weekdays : [0, 1, 2, 3, 4, 5, 6],
      summaryKeys
    };
  }
  function load(storageKey, fallbackCfg) {
    const base = normalize(fallbackCfg);
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return base;
      return normalize(Object.assign({}, base, JSON.parse(raw)));
    } catch (_) {
      return base;
    }
  }
  function save(storageKey, cfg) {
    const norm = normalize(cfg);
    try {
      localStorage.setItem(storageKey, JSON.stringify(norm));
    } catch (_) {}
    return norm;
  }
  function filterRows(rows, cfg, getIsoDate) {
    const norm = normalize(cfg);
    const wdSet = new Set(norm.weekdays);
    return (Array.isArray(rows) ? rows : []).filter((row) => {
      const iso = String(getIsoDate(row) || '').trim();
      if (!iso) return true;
      if (norm.dateFrom && iso < norm.dateFrom) return false;
      if (norm.dateTo && iso > norm.dateTo) return false;
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
      if (m) {
        const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        if (!isNaN(dt.getTime()) && !wdSet.has(dt.getDay())) return false;
      }
      return true;
    });
  }
  window.HistorySettingsStandard = { normalize, load, save, filterRows };
})();

(function bindMeasSummarySelectAll() {
  function attach() {
    const btn = document.getElementById('btnMeasSummarySelectAll');
    if (!btn || btn.dataset.boundSelectAll) return;
    btn.dataset.boundSelectAll = '1';
    btn.addEventListener('click', () => {
      const modal = document.getElementById('measSummarySettingsModal');
      if (!modal) return;
      const cbs = modal.querySelectorAll('input[type="checkbox"]:not([data-meas-history-weekday]):not([data-meas-history-day-id])');
      cbs.forEach((cb) => {
        cb.checked = true;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attach, { once: true });
  } else {
    attach();
  }
})();

(function attachHistorySettingsModalApi() {
  if (window.HistorySettingsModal) return;
  window.HistorySettingsModal = {
    openById(modalId) {
      const m = document.getElementById(modalId);
      if (!m) return;
      if (typeof openModal === 'function') openModal(modalId);
      else m.classList.remove('hidden');
    }
  };
})();

(function registerHistorySettingsStyleModule() {
  if (window.HistorySettingsStyleModule) return;
  function isoToRu(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
  }
  function ruToIsoLocal(ru) {
    const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(ru || '').trim());
    if (!m) return '';
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  function bindDatePair(textId, dateId, btnId) {
    const txt = document.getElementById(textId);
    const dt = document.getElementById(dateId);
    const btn = document.getElementById(btnId);
    if (!txt || !dt) return;
    if (dt.value) txt.value = isoToRu(dt.value);
    dt.addEventListener('change', () => {
      txt.value = dt.value ? isoToRu(dt.value) : '';
    });
    txt.addEventListener('change', () => {
      const iso = ruToIsoLocal(txt.value);
      if (iso) dt.value = iso;
    });
    if (btn) {
      btn.addEventListener('click', () => {
        if (typeof dt.showPicker === 'function') {
          try { dt.showPicker(); return; } catch (_) {}
        }
        dt.focus();
        dt.click();
      });
    }
  }
  function init() {
    bindDatePair('healthHistDateFromText', 'healthHistDateFrom', 'btnPickHealthHistDateFrom');
    bindDatePair('healthHistDateToText', 'healthHistDateTo', 'btnPickHealthHistDateTo');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
  window.HistorySettingsStyleModule = { className: 'history-settings-modal', bindDatePair, isoToRu, ruToIsoLocal };
})();

(function initWorkoutHistorySettingsModule() {
  const WORKOUT_HIST_KEY = 'wm_workout_history_settings_v2';

  function getCfg() {
    const std = window.HistorySettingsStandard;
    const fallback = {
      sort: 'desc',
      dateFrom: '',
      dateTo: '',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      workoutFilter: '__all__'
    };
    const loaded = std ? std.load(WORKOUT_HIST_KEY, fallback) : fallback;
    try {
      const raw = JSON.parse(localStorage.getItem(WORKOUT_HIST_KEY) || '{}');
      loaded.workoutFilter = raw && raw.workoutFilter ? String(raw.workoutFilter) : '__all__';
    } catch (_) {
      loaded.workoutFilter = '__all__';
    }
    return loaded;
  }

  function saveCfg(cfg) {
    const std = window.HistorySettingsStandard;
    const norm = std ? std.save(WORKOUT_HIST_KEY, cfg) : cfg;
    try {
      const cur = JSON.parse(localStorage.getItem(WORKOUT_HIST_KEY) || '{}');
      cur.workoutFilter = cfg.workoutFilter || '__all__';
      localStorage.setItem(WORKOUT_HIST_KEY, JSON.stringify(cur));
    } catch (_) {}
    return norm;
  }

  function syncWorkoutFilterOptions() {
    const sel = document.getElementById('workoutHistWorkoutFilter');
    if (!sel) return;
    const cfg = getCfg();
    const names = new Set();
    if (Array.isArray(window.__lastWorkoutJournalNames)) {
      window.__lastWorkoutJournalNames.forEach((n) => {
        const t = String(n || '').trim();
        if (t) names.add(t);
      });
    }
    const list = document.querySelector('#journalContainer .journal-sessions-list');
    if (list) {
      Array.from(list.children).forEach((card) => {
        const badge = card.querySelector('.badge, .workout-badge, .session-title');
        const txt = badge ? badge.textContent.trim() : '';
        if (txt) names.add(txt);
      });
    }
    const prev = cfg.workoutFilter || '__all__';
    sel.innerHTML = '<option value="__all__">Все тренировки</option>';
    Array.from(names).sort((a, b) => a.localeCompare(b, 'ru')).forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    sel.value = (prev === '__all__' || names.has(prev)) ? prev : '__all__';
  }

  function openModalBox() {
    const modal = document.getElementById('workoutHistorySettingsModal');
    if (!modal) return;
    const cur = getCfg();
    const fromDt = document.getElementById('workoutHistDateFrom');
    const toDt = document.getElementById('workoutHistDateTo');
    const fromTxt = document.getElementById('workoutHistDateFromText');
    const toTxt = document.getElementById('workoutHistDateToText');
    const toRu = (iso) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
      return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
    };
    if (fromDt) fromDt.value = cur.dateFrom || '';
    if (toDt) toDt.value = cur.dateTo || '';
    if (fromTxt) fromTxt.value = toRu(cur.dateFrom || '');
    if (toTxt) toTxt.value = toRu(cur.dateTo || '');
    syncWorkoutFilterOptions();
    if (typeof openModal === 'function') {
      try { openModal('workoutHistorySettingsModal'); } catch (_) { modal.classList.remove('hidden'); }
    }
    modal.classList.remove('hidden');
  }

  function applyWorkoutJournalFilters() {
    const cfg = getCfg();
    const list = document.querySelector('#journalContainer .journal-sessions-list');
    if (!list) return;
    const cards = Array.from(list.children);
    const filterVal = cfg.workoutFilter || '__all__';
    let visibleCount = 0;

    cards.forEach((card) => {
      const dateEl = card.querySelector('.journal-session-date, .session-date, [data-date]') || card.querySelector('strong, b');
      const rawText = (card.textContent || '');
      const mRu = /(\d{2})\.(\d{2})\.(\d{4})/.exec(dateEl ? dateEl.textContent : rawText);
      let visible = true;
      if (mRu) {
        const iso = `${mRu[3]}-${mRu[2]}-${mRu[1]}`;
        if (cfg.dateFrom && iso < cfg.dateFrom) visible = false;
        if (cfg.dateTo && iso > cfg.dateTo) visible = false;
      }
      if (visible && filterVal !== '__all__') {
        const normTarget = String(filterVal).replace(/\s+/g, ' ').trim().toLowerCase();
        const badge = card.querySelector('.badge, .workout-badge, .session-title, .journal-session-workout');
        const workoutName = (badge ? badge.textContent : '').replace(/\s+/g, ' ').trim().toLowerCase();
        const cardText = (card.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const matched = workoutName ? (workoutName === normTarget) : cardText.includes(normTarget);
        if (!matched) visible = false;
      }
      card.style.display = visible ? '' : 'none';
      if (visible) visibleCount += 1;
    });

    const badgeEl = document.getElementById('journalCountBadge');
    if (badgeEl) {
      badgeEl.textContent = `Тренировок: ${visibleCount}`;
    }
  }

  function bind() {
    const btnOpen = document.getElementById('btnOpenWorkoutHistorySettings');
    if (btnOpen && !btnOpen.dataset.boundHist) {
      btnOpen.dataset.boundHist = '1';
      btnOpen.addEventListener('click', openModalBox);
    }
    const styleMod = window.HistorySettingsStyleModule;
    if (styleMod && typeof styleMod.bindDatePair === 'function') {
      styleMod.bindDatePair('workoutHistDateFromText', 'workoutHistDateFrom', 'btnPickWorkoutHistDateFrom');
      styleMod.bindDatePair('workoutHistDateToText', 'workoutHistDateTo', 'btnPickWorkoutHistDateTo');
    }
    const btnAllTime = document.getElementById('btnWorkoutHistoryAllTime');
    if (btnAllTime && !btnAllTime.dataset.boundHist) {
      btnAllTime.dataset.boundHist = '1';
      btnAllTime.addEventListener('click', () => {
        ['workoutHistDateFrom', 'workoutHistDateTo', 'workoutHistDateFromText', 'workoutHistDateToText'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.value = '';
        });
        const sel = document.getElementById('workoutHistWorkoutFilter');
        if (sel) sel.value = '__all__';
      });
    }
    const btnSave = document.getElementById('btnSaveWorkoutHistorySettings');
    if (btnSave && !btnSave.dataset.boundHist) {
      btnSave.dataset.boundHist = '1';
      btnSave.addEventListener('click', () => {
        const modal = document.getElementById('workoutHistorySettingsModal');
        const fromDt = document.getElementById('workoutHistDateFrom');
        const toDt = document.getElementById('workoutHistDateTo');
        const sel = document.getElementById('workoutHistWorkoutFilter');
        const cur = getCfg();
        saveCfg({
          sort: cur.sort,
          dateFrom: fromDt ? fromDt.value : '',
          dateTo: toDt ? toDt.value : '',
          weekdays: [0, 1, 2, 3, 4, 5, 6],
          workoutFilter: sel ? sel.value : '__all__'
        });
        if (typeof closeModal === 'function') closeModal('workoutHistorySettingsModal');
        if (modal) modal.classList.add('hidden');
        if (typeof renderWorkoutJournal === 'function' && window.__lastWorkoutJournalPayload) {
          try { renderWorkoutJournal(window.__lastWorkoutJournalPayload); } catch (_) {}
        }
        applyWorkoutJournalFilters();
        setTimeout(applyWorkoutJournalFilters, 50);
      });
    }
    document.querySelectorAll('[data-workout-subtab="journal"], #btnRefreshWorkout, #journalSortSelect').forEach((el) => {
      if (!el.dataset.boundHistRefresh) {
        el.dataset.boundHistRefresh = '1';
        el.addEventListener('click', () => setTimeout(() => { syncWorkoutFilterOptions(); applyWorkoutJournalFilters(); }, 120));
        el.addEventListener('change', () => setTimeout(() => { syncWorkoutFilterOptions(); applyWorkoutJournalFilters(); }, 60));
      }
    });
    syncWorkoutFilterOptions();
    applyWorkoutJournalFilters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind, { once: true });
  } else {
    bind();
  }
})();
