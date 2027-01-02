const APP_VERSION = '2.396';

const CONFIG = {
  USERS_SHEET_NAME: 'Пользователи',
  SERVICE_SHEET_NAME: 'Служебный',
  USER_PROFILE_SHEET_NAME: 'Пользователь',
  STRATEGY_SHEET_NAME: 'стратегия',
  WORKOUTS_SHEET_NAME: 'данные тренировок',
  MEASUREMENTS_SHEET_NAME: 'Замеры',
  HEALTH_SHEET_NAME: 'здоровье'
};

const USER_REGISTRY_HEADERS = [
  'Имя пользователя',
  'Пароль',
  'статус',
  'spreadsheet_id',
  'spreadsheet_url',
  'token',
  'created_at',
  'last_seen',
  'notes'
];

function doGet(e) {
  return handleRequest(e, 'GET');
}

function doPost(e) {
  return handleRequest(e, 'POST');
}

function handleRequest(e, method) {
  const params = parseRequestParams(e, method);
  const action = String(params.action || '').trim();
  const READ_ONLY_ACTIONS = new Set([
    'getProfile', 'getWorkout', 'getTodayWorkout', 'getAnalytics',
    'getMeasurements', 'getHealth', 'getDiet', 'getRecipes', 'getStrategy', 'getMeta'
  ]);
  const isReadOnly = READ_ONLY_ACTIONS.has(action);
  const lock = isReadOnly ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(15000);

  try {

    if (!action) {
      return jsonResponse({ ok: false, version: APP_VERSION, error: 'Не указан параметр action' });
    }

    if (action === 'createUser') {
      const result = createUserProfile(params);
      return jsonResponse({ ok: true, version: APP_VERSION, ...result });
    }

    if (action === 'login') {
      const auth = authenticateUser(params, false);
      updateLastSeen(auth.rowIndex);
      const userSpreadsheet = auth.spreadsheetId ? SpreadsheetApp.openById(auth.spreadsheetId) : null;
      const strategy = userSpreadsheet ? readStrategyFromSpreadsheet(userSpreadsheet) : null;
      return jsonResponse({
        ok: true,
        version: APP_VERSION,
        user: {
          username: auth.username,
          token: auth.token,
          spreadsheetId: auth.spreadsheetId,
          spreadsheetUrl: auth.spreadsheetUrl
        },
        strategy
      });
    }

    const auth = authenticateUser(params, true);
    if (!isReadOnly) {
      updateLastSeen(auth.rowIndex);
    }

    if (!auth.spreadsheetId) {
      return jsonResponse({ ok: false, version: APP_VERSION, error: 'У пользователя не привязана таблица' });
    }

    const userSpreadsheet = SpreadsheetApp.openById(auth.spreadsheetId);

    switch (action) {
      case 'getProfile': {
        const profile = readUserProfileSheet(userSpreadsheet);
        const strategy = readStrategyFromSpreadsheet(userSpreadsheet);
        return jsonResponse({ ok: true, version: APP_VERSION, user: auth.username, profile, strategy });
      }
      case 'updateProfile': {
        const profile = updateUserProfileSheet(userSpreadsheet, params.profile || params);
        return jsonResponse({ ok: true, version: APP_VERSION, user: auth.username, profile });
      }
      case 'saveStrategy': {
        const data = handleSaveStrategy(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'nextWorkout': {
        const data = handleNextWorkout(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'analytics': {
        const data = handleAnalytics(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'saveWorkout': {
        const data = handleSaveWorkout(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'getMeasurements': {
        const data = handleGetMeasurements(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'saveMeasurement': {
        const data = handleSaveMeasurement(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'getHealth': {
        const data = handleGetHealth(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'saveHealth': {
        const data = handleSaveHealth(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'getDiet': {
        const data = handleGetDiet(userSpreadsheet, params, auth);
        const knownRev = String(params.knownRevision || '').trim();
        if (knownRev && data && data.revision && String(data.revision) === knownRev) {
          return jsonResponse({ ok: true, version: APP_VERSION, notModified: true, revision: data.revision });
        }
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'getRecipes': {
        const data = handleGetRecipes(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'saveRecipe': {
        const data = handleSaveRecipe(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'deleteRecipe': {
        const data = handleDeleteRecipe(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'saveDiet': {
        const data = handleSaveDiet(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      case 'calculateDietKbju': {
        const data = handleCalculateDietKbju(userSpreadsheet, params, auth);
        return jsonResponse({ ok: true, version: APP_VERSION, ...data });
      }
      default:
        return jsonResponse({ ok: false, version: APP_VERSION, error: 'Неизвестное действие: ' + action });
    }
  } catch (err) {
    return jsonResponse({
      ok: false,
      version: APP_VERSION,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    if (lock) {
      try { lock.releaseLock(); } catch (_) {}
    }
  }
}

function parseRequestParams(e, method) {
  const query = (e && e.parameter) ? e.parameter : {};
  let body = {};

  if (method === 'POST' && e && e.postData && e.postData.contents) {
    const raw = e.postData.contents.trim();
    if (raw.startsWith('{')) {
      body = JSON.parse(raw);
    }
  }

  return Object.assign({}, query, body);
}

function getServiceSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const serviceSheet = ss.getSheetByName(CONFIG.SERVICE_SHEET_NAME);
  if (!serviceSheet) {
    throw new Error('Не найден лист "' + CONFIG.SERVICE_SHEET_NAME + '"');
  }

  const lastRow = serviceSheet.getLastRow();
  if (lastRow < 1) {
    throw new Error('Лист "' + CONFIG.SERVICE_SHEET_NAME + '" пуст');
  }

  const rows = serviceSheet.getRange(1, 1, lastRow, 2).getValues();
  let targetFolderId = '';
  let templateSpreadsheetId = '';

  rows.forEach(r => {
    const key = String(r[0] || '').trim().toLowerCase();
    const val = extractDriveId(String(r[1] || '').trim());
    if (key.includes('папк')) {
      targetFolderId = val;
    } else if (key.includes('шаблон')) {
      templateSpreadsheetId = val;
    }
  });

  if (!templateSpreadsheetId) {
    throw new Error('На листе "Служебный" не указан ID эталонной таблицы');
  }

  return { targetFolderId, templateSpreadsheetId };
}

function extractDriveId(value) {
  if (!value) return '';
  const match = value.match(/[-\w]{25,}/);
  return match ? match[0] : value;
}

function getUsersSheetAndMap() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.USERS_SHEET_NAME) || ss.getSheets()[0];

  const lastCol = Math.max(sheet.getLastColumn(), USER_REGISTRY_HEADERS.length);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());

  const colIndex = {};
  headers.forEach((h, i) => {
    if (h) colIndex[h] = i + 1;
  });

  return { sheet, colIndex };
}

function createUserProfile(params) {
  const username = String(params.username || params.user || '').trim();
  const password = String(params.password || '').trim();
  const notes = String(params.notes || '').trim();

  if (!username) {
    throw new Error('Укажите имя пользователя');
  }

  const { targetFolderId, templateSpreadsheetId } = getServiceSettings();
  const { sheet, colIndex } = getUsersSheetAndMap();
  const lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    const existingNames = sheet
      .getRange(2, colIndex['Имя пользователя'], lastRow - 1, 1)
      .getValues()
      .flat()
      .map(v => String(v || '').trim().toLowerCase());

    if (existingNames.indexOf(username.toLowerCase()) !== -1) {
      throw new Error('Пользователь с таким именем уже существует');
    }
  }

  const templateFile = DriveApp.getFileById(templateSpreadsheetId);
  const newFileName = 'Тренировки — ' + username;
  const copiedFile = templateFile.makeCopy(newFileName);

  if (targetFolderId) {
    const targetFolder = DriveApp.getFolderById(targetFolderId);
    copiedFile.moveTo(targetFolder);
  }

  const newSpreadsheetId = copiedFile.getId();
  const newSpreadsheetUrl = copiedFile.getUrl();
  const token = Utilities.getUuid().replace(/-/g, '');
  const nowIso = new Date().toISOString();

  const userRecord = {
    'Имя пользователя': username,
    'Пароль': password,
    'статус': true,
    'spreadsheet_id': newSpreadsheetId,
    'spreadsheet_url': newSpreadsheetUrl,
    'token': token,
    'created_at': nowIso,
    'last_seen': nowIso,
    'notes': notes
  };

  const newRow = lastRow + 1;
  const rowValues = new Array(sheet.getLastColumn()).fill('');
  Object.keys(userRecord).forEach(key => {
    if (colIndex[key]) {
      rowValues[colIndex[key] - 1] = userRecord[key];
    }
  });
  sheet.getRange(newRow, 1, 1, rowValues.length).setValues([rowValues]);

  const userSpreadsheet = SpreadsheetApp.openById(newSpreadsheetId);
  fillUserSheetInPersonalSpreadsheet(userSpreadsheet, userRecord);
  resetStrategySheetForNewUser(userSpreadsheet);

  SpreadsheetApp.flush();

  return {
    user: {
      username,
      token,
      spreadsheetId: newSpreadsheetId,
      spreadsheetUrl: newSpreadsheetUrl
    },
    strategy: {
      isConfigured: false,
      strategyStartDate: '',
      splitDurationMonths: '',
      splitEndDate: '',
      deloadPeriod: '',
      deloadDepth: '',
      splitSessions: [],
      strategyItems: []
    }
  };
}

function resetStrategySheetForNewUser(userSpreadsheet) {
  const strategySheet = userSpreadsheet.getSheetByName(CONFIG.STRATEGY_SHEET_NAME);
  if (!strategySheet) return;
  const lastRow = strategySheet.getLastRow();
  const lastCol = Math.max(strategySheet.getLastColumn(), 1);
  if (lastRow > 1) {
    strategySheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
  }
}

function parseWeekdayIdsFromCell(val) {
  const raw = String(val || '').trim().toLowerCase();
  if (!raw) return [];
  const tokenToId = {
    'пн': 1, 'понедельник': 1, 'mon': 1, 'monday': 1,
    'вт': 2, 'вторник': 2, 'tue': 2, 'tuesday': 2,
    'ср': 3, 'среда': 3, 'wed': 3, 'wednesday': 3,
    'чт': 4, 'четверг': 4, 'thu': 4, 'thursday': 4,
    'пт': 5, 'пятница': 5, 'fri': 5, 'friday': 5,
    'сб': 6, 'суббота': 6, 'sat': 6, 'saturday': 6,
    'вс': 0, 'воскресенье': 0, 'sun': 0, 'sunday': 0
  };
  const parts = raw.split(/[,;/\s]+/).map(p => p.trim()).filter(Boolean);
  const ids = [];
  parts.forEach(p => {
    if (Object.prototype.hasOwnProperty.call(tokenToId, p)) {
      const id = tokenToId[p];
      if (ids.indexOf(id) === -1) ids.push(id);
    }
  });
  return ids;
}

function stringifyCellValue(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '';
  }
  return String(val).trim();
}

function readStrategyFromSpreadsheet(userSpreadsheet) {
  const strategySheet = userSpreadsheet.getSheetByName(CONFIG.STRATEGY_SHEET_NAME);
  if (!strategySheet || strategySheet.getLastRow() < 2) {
    return {
      isConfigured: false,
      strategyStartDate: '',
      splitDurationMonths: '',
      splitEndDate: '',
      deloadPeriod: '',
      deloadDepth: '',
      splitSessions: [],
      strategyItems: []
    };
  }

  const lastCol = Math.max(strategySheet.getLastColumn(), 1);
  const { map } = buildHeaderIndexMap(strategySheet);
  const rows = strategySheet.getRange(2, 1, strategySheet.getLastRow() - 1, lastCol).getValues();

  const colStartDate = findCol(map, ['дата старта']);
  const colEndDate = findCol(map, ['дата завершения', 'дата окончания', 'окончание', 'дата до']);
  const colWorkout = findCol(map, ['тренировка']);
  const colExercise = findCol(map, ['упражнение']);
  const colStartWeight = findCol(map, ['старт вес', 'вес старт']);
  const colStartSets = findCol(map, ['старт подходов', 'подходы старт']);
  const colStartReps = findCol(map, ['старт повторений', 'повторения старт']);
  const colStartRir = findCol(map, ['старт rir', 'rir старт']);
  const colTargetWeight = findCol(map, ['цель вес', 'вес цель']);
  const colTargetSets = findCol(map, ['цель подходов', 'подходы цель']);
  const colTargetReps = findCol(map, ['цель повторений', 'повторения цель']);
  const colTargetRir = findCol(map, ['цель rir', 'rir цель']);
  const colStepWeight = findCol(map, ['шаг веса', 'шаг']);
  const colDeloadPeriod = findCol(map, ['период разгрузки']);
  const colDeloadDepth = findCol(map, ['глубина разгрузки']);
  const colWeekdays = findCol(map, ['день недели', 'дни недели']);
  const colRestDays = findCol(map, ['дней отдыха', 'дней отдыха после']);
  const colMonths = findCol(map, ['срок (мес.)', 'срок', 'длительность (мес.)', 'месяцев']);

  let strategyStartDate = '';
  let splitDurationMonths = '';
  let splitEndDate = '';
  let deloadPeriod = '';
  let deloadDepth = '';
  const sessionMap = {};
  const strategyItems = [];

  rows.forEach(r => {
    const wTitle = colWorkout ? stringifyCellValue(r[colWorkout - 1]) : '';
    const exName = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';
    const sDate = colStartDate ? formatDateRu(r[colStartDate - 1]) : '';
    if (sDate && !strategyStartDate) strategyStartDate = sDate;

    const monthsNum = colMonths ? parseNumberOrNull(r[colMonths - 1]) : null;
    if (monthsNum !== null && monthsNum > 0 && splitDurationMonths === '') {
      splitDurationMonths = String(monthsNum);
    }

    const eDate = colEndDate ? formatDateRu(r[colEndDate - 1]) : '';
    if (eDate && !splitEndDate) splitEndDate = eDate;

    const dPeriodNum = colDeloadPeriod ? parseNumberOrNull(r[colDeloadPeriod - 1]) : null;
    if (dPeriodNum !== null && deloadPeriod === '') {
      deloadPeriod = String(dPeriodNum);
    }

    if (colDeloadDepth && deloadDepth === '') {
      const rawDepth = r[colDeloadDepth - 1];
      if (rawDepth !== '' && rawDepth !== null && rawDepth !== undefined) {
        if (typeof rawDepth === 'number') {
          const normalizedPct = (rawDepth > 0 && rawDepth < 1) ? Math.round(rawDepth * 100) : rawDepth;
          deloadDepth = String(normalizedPct);
        } else {
          const cleaned = String(rawDepth).replace('%', '').replace(',', '.').trim();
          const parsed = Number(cleaned);
          deloadDepth = !isNaN(parsed) && cleaned !== '' ? String(parsed) : cleaned;
        }
      }
    }

    const restVal = colRestDays ? r[colRestDays - 1] : '';
    const restStr = stringifyCellValue(restVal);
    const daysIds = colWeekdays ? parseWeekdayIdsFromCell(r[colWeekdays - 1]) : [];

    const hasNumericParams = [
      colStartWeight, colStartSets, colStartReps, colStartRir,
      colTargetWeight, colTargetSets, colTargetReps, colTargetRir
    ].some(c => c && parseNumberOrNull(r[c - 1]) !== null);

    if (!wTitle && !exName && !restStr && daysIds.length === 0 && !hasNumericParams && deloadPeriod === '' && deloadDepth === '') return;

    const effectiveWorkout = wTitle || 'Тренировка А';
    if (!sessionMap[effectiveWorkout]) {
      sessionMap[effectiveWorkout] = {
        title: effectiveWorkout,
        days: daysIds,
        restDays: restStr
      };
    } else {
      if (daysIds.length > 0 && sessionMap[effectiveWorkout].days.length === 0) {
        sessionMap[effectiveWorkout].days = daysIds;
      }
      if (restStr !== '' && sessionMap[effectiveWorkout].restDays === '') {
        sessionMap[effectiveWorkout].restDays = restStr;
      }
    }

    if (exName || hasNumericParams) {
      strategyItems.push({
        workout: effectiveWorkout,
        exercise: exName || 'Упражнение',
        startWeight: parseNumberOrNull(colStartWeight ? r[colStartWeight - 1] : null) ?? 0,
        startSets: parseNumberOrNull(colStartSets ? r[colStartSets - 1] : null) ?? 0,
        startReps: parseNumberOrNull(colStartReps ? r[colStartReps - 1] : null) ?? 0,
        startRir: parseNumberOrNull(colStartRir ? r[colStartRir - 1] : null) ?? 0,
        targetWeight: parseNumberOrNull(colTargetWeight ? r[colTargetWeight - 1] : null) ?? 0,
        targetSets: parseNumberOrNull(colTargetSets ? r[colTargetSets - 1] : null) ?? 0,
        targetReps: parseNumberOrNull(colTargetReps ? r[colTargetReps - 1] : null) ?? 0,
        targetRir: parseNumberOrNull(colTargetRir ? r[colTargetRir - 1] : null) ?? 0,
        stepWeight: parseNumberOrNull(colStepWeight ? r[colStepWeight - 1] : null) ?? 2.5
      });
    }
  });

  const splitSessions = Object.keys(sessionMap).map(k => sessionMap[k]);
  const isConfigured =
    splitSessions.length > 0 ||
    strategyItems.length > 0 ||
    Boolean(strategyStartDate) ||
    Boolean(splitDurationMonths) ||
    Boolean(splitEndDate) ||
    deloadPeriod !== '' ||
    deloadDepth !== '';

  return {
    isConfigured,
    strategyStartDate,
    splitDurationMonths,
    splitEndDate,
    deloadPeriod,
    deloadDepth,
    splitSessions,
    strategyItems
  };
}

function fillUserSheetInPersonalSpreadsheet(userSpreadsheet, recordMap) {
  const profileSheet = userSpreadsheet.getSheetByName(CONFIG.USER_PROFILE_SHEET_NAME);
  if (!profileSheet) return;

  const lastRow = Math.max(profileSheet.getLastRow(), 1);
  const keys = profileSheet.getRange(1, 1, lastRow, 1).getValues().flat().map(v => String(v || '').trim());

  keys.forEach((key, idx) => {
    if (Object.prototype.hasOwnProperty.call(recordMap, key)) {
      profileSheet.getRange(idx + 1, 2).setValue(recordMap[key]);
    }
  });
}

function readUserProfileSheet(userSpreadsheet) {
  const profileSheet = userSpreadsheet.getSheetByName(CONFIG.USER_PROFILE_SHEET_NAME);
  if (!profileSheet) return {};

  const lastRow = profileSheet.getLastRow();
  if (lastRow < 1) return {};

  const rows = profileSheet.getRange(1, 1, lastRow, 2).getValues();
  const profile = {};
  rows.forEach(r => {
    const key = String(r[0] || '').trim();
    if (key) profile[key] = r[1];
  });
  return profile;
}

function updateUserProfileSheet(userSpreadsheet, incomingProfile) {
  const profileSheet = userSpreadsheet.getSheetByName(CONFIG.USER_PROFILE_SHEET_NAME);
  if (!profileSheet) {
    throw new Error('Лист "' + CONFIG.USER_PROFILE_SHEET_NAME + '" не найден');
  }

  const protectedKeys = new Set([
    'Имя пользователя',
    'Пароль',
    'статус',
    'spreadsheet_id',
    'spreadsheet_url',
    'token',
    'created_at',
    'last_seen'
  ]);

  const lastRow = Math.max(profileSheet.getLastRow(), 1);
  const existingKeys = profileSheet.getRange(1, 1, lastRow, 1).getValues().flat().map(v => String(v || '').trim());

  Object.keys(incomingProfile || {}).forEach(key => {
    const cleanKey = String(key || '').trim();
    if (!cleanKey || cleanKey === 'action' || cleanKey === 'user' || cleanKey === 'username' || cleanKey === 'token') return;
    if (protectedKeys.has(cleanKey)) return;

    const rowIdx = existingKeys.indexOf(cleanKey);
    if (rowIdx !== -1) {
      profileSheet.getRange(rowIdx + 1, 2).setValue(incomingProfile[key]);
    } else {
      const nextRow = profileSheet.getLastRow() + 1;
      profileSheet.getRange(nextRow, 1, 1, 2).setValues([[cleanKey, incomingProfile[key]]]);
      existingKeys.push(cleanKey);
    }
  });

  SpreadsheetApp.flush();
  return readUserProfileSheet(userSpreadsheet);
}

function syncFactSetColumns(userSpreadsheet, targetSetsCount) {
  const workoutsSheet = userSpreadsheet.getSheetByName(CONFIG.WORKOUTS_SHEET_NAME);
  if (!workoutsSheet) {
    throw new Error('Лист "' + CONFIG.WORKOUTS_SHEET_NAME + '" не найден');
  }

  const neededSets = Math.max(parseInt(targetSetsCount, 10) || 1, 1);
  const lastCol = Math.max(workoutsSheet.getLastColumn(), 1);
  const headers = workoutsSheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());

  let maxExistingSet = 0;
  headers.forEach(h => {
    const m = h.match(/^факт\s+подход\s+(\d+)$/i);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num > maxExistingSet) maxExistingSet = num;
    }
  });

  if (neededSets <= maxExistingSet) {
    return maxExistingSet;
  }

  for (let setNum = maxExistingSet + 1; setNum <= neededSets; setNum++) {
    const newColIndex = workoutsSheet.getLastColumn() + 1;
    if (newColIndex > workoutsSheet.getMaxColumns()) {
      workoutsSheet.insertColumnAfter(workoutsSheet.getMaxColumns());
    }
    workoutsSheet.getRange(1, newColIndex).setValue('факт подход ' + setNum);
  }

  SpreadsheetApp.flush();
  return neededSets;
}

function resolveHeaderValue(item, headerTitle, normHeaderMap) {
  if (Object.prototype.hasOwnProperty.call(item, headerTitle)) return item[headerTitle];
  const normH = normalizeHeader(headerTitle);
  const matchedKey = Object.keys(item).find(k => normalizeHeader(k) === normH);
  if (matchedKey !== undefined) return item[matchedKey];

  if (normH === 'дата завершения' || normH === 'дата окончания' || normH === 'окончание') {
    const aliases = ['дата завершения', 'дата окончания', 'окончание', 'дата до'];
    for (let i = 0; i < aliases.length; i++) {
      const found = Object.keys(item).find(k => normalizeHeader(k) === aliases[i]);
      if (found !== undefined) return item[found];
    }
  }

  if (normH === 'день недели' || normH === 'дни недели') {
    const aliases = ['день недели', 'дни недели'];
    for (let i = 0; i < aliases.length; i++) {
      const found = Object.keys(item).find(k => normalizeHeader(k) === aliases[i]);
      if (found !== undefined) return item[found];
    }
  }

  if (normH === 'дней отдыха' || normH === 'дней отдыха после') {
    const aliases = ['дней отдыха', 'дней отдыха после'];
    for (let i = 0; i < aliases.length; i++) {
      const found = Object.keys(item).find(k => normalizeHeader(k) === aliases[i]);
      if (found !== undefined) return item[found];
    }
  }

  if (normHeaderMap && normHeaderMap[normH]) return item[headerTitle];
  return '';
}

function handleSaveStrategy(userSpreadsheet, params, auth) {
  const strategySheet = userSpreadsheet.getSheetByName(CONFIG.STRATEGY_SHEET_NAME);
  if (!strategySheet) {
    throw new Error('Лист "' + CONFIG.STRATEGY_SHEET_NAME + '" не найден');
  }

  const rows = Array.isArray(params.rows) ? params.rows : [];
  let maxSetsInStrategy = 1;
  const lastCol = Math.max(strategySheet.getLastColumn(), 1);
  const headers = strategySheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const normHeaderMap = {};
  headers.forEach(h => {
    if (h) normHeaderMap[normalizeHeader(h)] = true;
  });

  if (strategySheet.getLastRow() > 1) {
    strategySheet.getRange(2, 1, strategySheet.getLastRow() - 1, lastCol).clearContent();
  }

  if (rows.length > 0) {
    const formattedRows = rows.map(item => {
      const startSets = parseInt(item['Старт подходов'], 10) || 0;
      const targetSets = parseInt(item['Цель подходов'], 10) || 0;
      maxSetsInStrategy = Math.max(maxSetsInStrategy, startSets, targetSets, 1);

      return headers.map(h => {
        if (!h) return '';
        return resolveHeaderValue(item, h, normHeaderMap);
      });
    });

    strategySheet.getRange(2, 1, formattedRows.length, lastCol).setValues(formattedRows);
  }

  const totalFactSetColumns = syncFactSetColumns(userSpreadsheet, maxSetsInStrategy);

  return {
    user: auth.username,
    savedRows: rows.length,
    factSetColumns: totalFactSetColumns
  };
}

function authenticateUser(params, requireToken) {
  const username = String(params.username || params.user || '').trim();
  const password = String(params.password || '').trim();
  const token = String(params.token || '').trim();

  if (!username) {
    throw new Error('Не передан логин пользователя');
  }

  const { sheet, colIndex } = getUsersSheetAndMap();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    throw new Error('Таблица пользователей пуста');
  }

  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowUser = String(row[colIndex['Имя пользователя'] - 1] || '').trim();
    if (rowUser.toLowerCase() !== username.toLowerCase()) continue;

    const statusVal = row[colIndex['статус'] - 1];
    const isActive =
      statusVal === true ||
      String(statusVal).trim().toUpperCase() === 'TRUE' ||
      String(statusVal).trim().toLowerCase() === 'active';

    if (!isActive) {
      throw new Error('Пользователь отключён');
    }

    const rowPass = String(row[colIndex['Пароль'] - 1] || '').trim();
    const rowToken = String(row[colIndex['token'] - 1] || '').trim();

    if (requireToken) {
      const tokenOk = Boolean(token && rowToken && token === rowToken);
      const passOk = !token && password === rowPass;
      if (!tokenOk && !passOk) {
        throw new Error('Ошибка авторизации: неверный токен или пароль');
      }
    } else {
      if (password !== rowPass) {
        throw new Error('Неверный пароль');
      }
    }

    return {
      rowIndex: i + 2,
      username: rowUser,
      token: rowToken,
      spreadsheetId: String(row[colIndex['spreadsheet_id'] - 1] || '').trim(),
      spreadsheetUrl: String(row[colIndex['spreadsheet_url'] - 1] || '').trim()
    };
  }

  throw new Error('Пользователь не найден');
}

function updateLastSeen(rowIndex) {
  const { sheet, colIndex } = getUsersSheetAndMap();
  if (colIndex['last_seen']) {
    sheet.getRange(rowIndex, colIndex['last_seen']).setValue(new Date().toISOString());
  }
}

function normalizeHeader(name) {
  return String(name || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function buildHeaderIndexMap(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const rawHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const map = {};
  rawHeaders.forEach((h, idx) => {
    const norm = normalizeHeader(h);
    if (norm) map[norm] = idx + 1;
  });
  return { rawHeaders, map };
}

function getFactSetColumnsMap(workoutsSheet) {
  const { rawHeaders } = buildHeaderIndexMap(workoutsSheet);
  const result = [];

  rawHeaders.forEach((h, idx) => {
    const clean = String(h || '').replace(/\s+/g, ' ').trim();
    const match = clean.match(/^факт\s+подход\s+(\d+)$/i);
    if (match) {
      result.push({
        setNumber: parseInt(match[1], 10),
        colIndex: idx + 1,
        header: clean
      });
    }
  });

  result.sort((a, b) => a.setNumber - b.setNumber);
  return result;
}

function findCol(map, candidates) {
  for (let i = 0; i < candidates.length; i++) {
    const key = normalizeHeader(candidates[i]);
    if (map[key]) return map[key];
  }
  return null;
}

function formatDateRu(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    const tz = Session.getScriptTimeZone() || 'Europe/Minsk';
    return Utilities.formatDate(val, tz, 'dd.MM.yyyy');
  }
  return String(val).trim();
}

function parseNumberOrNull(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(String(val).replace('%', '').replace(',', '.').trim());
  return isNaN(num) ? null : num;
}

function loadStrategyLookup(userSpreadsheet) {
  const sheet = userSpreadsheet.getSheetByName(CONFIG.STRATEGY_SHEET_NAME);
  const byKey = {};
  const allRows = [];

  if (!sheet || sheet.getLastRow() < 2) {
    return { byKey, allRows, maxSets: 1 };
  }

  const lastCol = sheet.getLastColumn();
  const { map } = buildHeaderIndexMap(sheet);
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();

  const colWorkout = findCol(map, ['тренировка']);
  const colExercise = findCol(map, ['упражнение']);
  const colStartWeight = findCol(map, ['старт вес', 'вес старт']);
  const colStartSets = findCol(map, ['старт подходов', 'подходы старт']);
  const colStartReps = findCol(map, ['старт повторений', 'повторения старт']);
  const colStartRir = findCol(map, ['старт rir', 'rir старт']);
  const colTargetWeight = findCol(map, ['цель вес', 'вес цель']);
  const colTargetSets = findCol(map, ['цель подходов', 'подходы цель']);
  const colTargetReps = findCol(map, ['цель повторений', 'повторения цель']);
  const colTargetRir = findCol(map, ['цель rir', 'rir цель']);
  const colStepWeight = findCol(map, ['шаг веса', 'шаг']);
  const colDeloadPeriod = findCol(map, ['период разгрузки']);
  const colDeloadDepth = findCol(map, ['глубина разгрузки']);

  let maxSets = 1;

  rows.forEach((r, idx) => {
    const workout = colWorkout ? stringifyCellValue(r[colWorkout - 1]) : '';
    const exercise = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';
    if (!exercise) return;

    const startSets = parseNumberOrNull(colStartSets ? r[colStartSets - 1] : null) || 3;
    const targetSets = parseNumberOrNull(colTargetSets ? r[colTargetSets - 1] : null) || startSets;
    maxSets = Math.max(maxSets, startSets, targetSets, 1);

    const entry = {
      rowIndex: idx + 2,
      workout,
      exercise,
      startWeight: parseNumberOrNull(colStartWeight ? r[colStartWeight - 1] : null),
      startSets,
      startReps: parseNumberOrNull(colStartReps ? r[colStartReps - 1] : null),
      startRir: parseNumberOrNull(colStartRir ? r[colStartRir - 1] : null),
      targetWeight: parseNumberOrNull(colTargetWeight ? r[colTargetWeight - 1] : null),
      targetSets,
      targetReps: parseNumberOrNull(colTargetReps ? r[colTargetReps - 1] : null),
      targetRir: parseNumberOrNull(colTargetRir ? r[colTargetRir - 1] : null),
      stepWeight: parseNumberOrNull(colStepWeight ? r[colStepWeight - 1] : null) || 2.5,
      deloadPeriod: parseNumberOrNull(colDeloadPeriod ? r[colDeloadPeriod - 1] : null),
      deloadDepth: parseNumberOrNull(colDeloadDepth ? r[colDeloadDepth - 1] : null)
    };

    allRows.push(entry);
    byKey[(workout.toLowerCase() + '::' + exercise.toLowerCase())] = entry;
    if (!byKey['::' + exercise.toLowerCase()]) {
      byKey['::' + exercise.toLowerCase()] = entry;
    }
  });

  return { byKey, allRows, maxSets };
}

function handleNextWorkout(userSpreadsheet, params, auth) {
  const workoutsSheet = userSpreadsheet.getSheetByName(CONFIG.WORKOUTS_SHEET_NAME);
  if (!workoutsSheet) {
    throw new Error('Лист "' + CONFIG.WORKOUTS_SHEET_NAME + '" не найден');
  }

  const strategy = loadStrategyLookup(userSpreadsheet);
  syncFactSetColumns(userSpreadsheet, strategy.maxSets);
  const factCols = getFactSetColumnsMap(workoutsSheet);

  const lastRow = workoutsSheet.getLastRow();
  const { map } = buildHeaderIndexMap(workoutsSheet);

  const colPlanDate = findCol(map, ['план дата']);
  const colFactDate = findCol(map, ['факт дата']);
  const colWorkout = findCol(map, ['тренировка']);
  const colExercise = findCol(map, ['упражнение']);
  const colPlanWeight = findCol(map, ['план вес']);
  const colPlanSets = findCol(map, ['план подходов']);
  const colPlanReps = findCol(map, ['план повторений']);
  const colPlanRir = findCol(map, ['план rir']);
  const colCorrWeight = findCol(map, ['Задача вес', 'коррект. план вес', 'коррект план вес']);
  const colCorrSets = findCol(map, ['Задача подходов', 'коррект. план подходов', 'коррект план подходов']);
  const colCorrReps = findCol(map, ['Задача повторений', 'коррект. план повторений', 'коррект план повторений']);
  const colCorrRir = findCol(map, ['Задача rir', 'коррект. план rir', 'коррект план rir']);
  const colFactWeight = findCol(map, ['факт вес']);
  const colFactRir = findCol(map, ['факт rir']);

  if (lastRow < 2) {
    return {
      user: auth.username,
      workoutName: null,
      planDate: '',
      exercises: [],
      factColumns: factCols.map(c => c.header)
    };
  }

  const rows = workoutsSheet.getRange(2, 1, lastRow - 1, workoutsSheet.getLastColumn()).getValues();

  const lastDoneByExercise = {};
  rows.forEach(r => {
    const ex = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';
    const fDate = colFactDate ? formatDateRu(r[colFactDate - 1]) : '';
    const setsValues = factCols.map(fc => r[fc.colIndex - 1]);
    const hasSets = setsValues.some(v => v !== '' && v !== null && v !== undefined);
    if (ex && (fDate || hasSets)) {
      lastDoneByExercise[ex.toLowerCase()] = {
        factDate: fDate,
        factWeight: colFactWeight ? r[colFactWeight - 1] : '',
        factRir: colFactRir ? r[colFactRir - 1] : '',
        sets: setsValues.map(v => (v === '' || v === null || v === undefined ? '' : v))
      };
    }
  });

  let targetWorkoutName = '';
  let targetPlanDate = '';

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const ex = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';
    if (!ex) continue;

    const fDate = colFactDate ? formatDateRu(r[colFactDate - 1]) : '';
    const hasFactSets = factCols.some(fc => {
      const val = r[fc.colIndex - 1];
      return val !== '' && val !== null && val !== undefined;
    });

    if (!fDate && !hasFactSets) {
      targetWorkoutName = colWorkout ? stringifyCellValue(r[colWorkout - 1]) : '';
      targetPlanDate = colPlanDate ? formatDateRu(r[colPlanDate - 1]) : '';
      break;
    }
  }

  if (!targetWorkoutName) {
    return {
      user: auth.username,
      workoutName: null,
      planDate: '',
      exercises: [],
      factColumns: factCols.map(c => c.header),
      completedAll: true
    };
  }

  const exercises = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const wName = colWorkout ? stringifyCellValue(r[colWorkout - 1]) : '';
    const pDate = colPlanDate ? formatDateRu(r[colPlanDate - 1]) : '';
    const exName = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';

    if (!exName) continue;
    if (wName === targetWorkoutName && pDate === targetPlanDate) {
      const strat =
        strategy.byKey[wName.toLowerCase() + '::' + exName.toLowerCase()] ||
        strategy.byKey['::' + exName.toLowerCase()] ||
        null;

      const planWeight = parseNumberOrNull(colPlanWeight ? r[colPlanWeight - 1] : null) ?? (strat ? strat.startWeight : null);
      const planSets = parseNumberOrNull(colPlanSets ? r[colPlanSets - 1] : null) ?? (strat ? strat.startSets : 3);
      const planReps = parseNumberOrNull(colPlanReps ? r[colPlanReps - 1] : null) ?? (strat ? strat.startReps : 8);
      const planRir = parseNumberOrNull(colPlanRir ? r[colPlanRir - 1] : null) ?? (strat ? strat.startRir : 2);

      const corrWeight = parseNumberOrNull(colCorrWeight ? r[colCorrWeight - 1] : null) ?? planWeight;
      const corrSets = parseNumberOrNull(colCorrSets ? r[colCorrSets - 1] : null) ?? planSets;
      const corrReps = parseNumberOrNull(colCorrReps ? r[colCorrReps - 1] : null) ?? planReps;
      const corrRir = parseNumberOrNull(colCorrRir ? r[colCorrRir - 1] : null) ?? planRir;

      const factSets = factCols.map(fc => {
        const val = r[fc.colIndex - 1];
        return {
          setNumber: fc.setNumber,
          header: fc.header,
          value: (val === '' || val === null || val === undefined) ? '' : val
        };
      });

      exercises.push({
        rowIndex: i + 2,
        workout: wName,
        exercise: exName,
        planDate: pDate,
        factDate: colFactDate ? formatDateRu(r[colFactDate - 1]) : '',
        plan: {
          weight: planWeight,
          sets: planSets,
          reps: planReps,
          rir: planRir
        },
        correctedPlan: {
          weight: corrWeight,
          sets: corrSets,
          reps: corrReps,
          rir: corrRir
        },
        factSets,
        factWeight: colFactWeight ? r[colFactWeight - 1] : '',
        factRir: colFactRir ? r[colFactRir - 1] : '',
        lastDone: lastDoneByExercise[exName.toLowerCase()] || null,
        stepWeight: strat ? strat.stepWeight : 2.5
      });
    }
  }

  return {
    user: auth.username,
    workoutName: targetWorkoutName,
    planDate: targetPlanDate,
    exercises,
    factColumns: factCols.map(c => c.header)
  };
}

function handleSaveWorkout(userSpreadsheet, params, auth) {
  const workoutsSheet = userSpreadsheet.getSheetByName(CONFIG.WORKOUTS_SHEET_NAME);
  if (!workoutsSheet) {
    throw new Error('Лист "' + CONFIG.WORKOUTS_SHEET_NAME + '" не найден');
  }

  const items = Array.isArray(params.exercises) ? params.exercises : (Array.isArray(params.rows) ? params.rows : []);
  if (items.length === 0) {
    throw new Error('Не переданы данные упражнений для сохранения');
  }

  const strategy = loadStrategyLookup(userSpreadsheet);

  let maxSetsNeeded = strategy.maxSets || 1;
  items.forEach(item => {
    if (Array.isArray(item.factSets)) {
      item.factSets.forEach((fs, idx) => {
        const num = parseInt(fs && (fs.setNumber || fs.set || (idx + 1)), 10) || (idx + 1);
        if (num > maxSetsNeeded) maxSetsNeeded = num;
      });
    } else if (item.sets && typeof item.sets === 'object') {
      Object.keys(item.sets).forEach(k => {
        const num = parseInt(k, 10);
        if (!isNaN(num) && num > maxSetsNeeded) maxSetsNeeded = num;
      });
    }
    const plannedSets = parseNumberOrNull(item.setsCount || item.planSets || item.corrSets);
    if (plannedSets && plannedSets > maxSetsNeeded) {
      maxSetsNeeded = plannedSets;
    }
  });

  syncFactSetColumns(userSpreadsheet, maxSetsNeeded);

  const { map } = buildHeaderIndexMap(workoutsSheet);
  const factCols = getFactSetColumnsMap(workoutsSheet);
  const factColBySetNum = {};
  factCols.forEach(fc => {
    factColBySetNum[fc.setNumber] = fc.colIndex;
  });

  const colFactDate = findCol(map, ['факт дата']);
  const colFactWeight = findCol(map, ['факт вес']);
  const colFactRir = findCol(map, ['факт rir']);

  const defaultFactDate = formatDateRu(params.factDate) || formatDateRu(new Date());
  let updatedCount = 0;

  const lastRowSheet = workoutsSheet.getLastRow();
  const colSplit = findCol(map, ['тренировка', 'сплит']);
  const colExercise = findCol(map, ['упражнение']);
  const colPlanDate = findCol(map, ['план дата']);
  const sheetDataRows = (lastRowSheet >= 2)
    ? workoutsSheet.getRange(2, 1, lastRowSheet - 1, workoutsSheet.getLastColumn()).getValues()
    : [];

  function normalizeWorkoutDateKey(val) {
    if (!val) return '';
    if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
      const tz = Session.getScriptTimeZone() || 'Europe/Minsk';
      return Utilities.formatDate(val, tz, 'dd.MM.yyyy');
    }
    const s = String(val).trim();
    const mIso = s.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
    if (mIso) {
      return mIso[3].padStart(2, '0') + '.' + mIso[2].padStart(2, '0') + '.' + mIso[1];
    }
    const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (mRu) {
      return mRu[1].padStart(2, '0') + '.' + mRu[2].padStart(2, '0') + '.' + mRu[3];
    }
    return formatDateRu(s);
  }

  const usedRowIndices = new Set();

  function findMatchingWorkoutRowIndex(item, itemFactDate) {
    const itemSplit = String(item.split || '').trim().toLowerCase();
    const itemEx = String(item.exercise || '').trim().toLowerCase();
    const itemPlanDate = normalizeWorkoutDateKey(item.planDate || item.originalPlanDate || '');
    const origFact = normalizeWorkoutDateKey(item.originalFactDate || '');
    const targetFact = normalizeWorkoutDateKey(itemFactDate || '');

    const matchCandidate = (predicate) => {
      for (let i = 0; i < sheetDataRows.length; i++) {
        const rowNum = i + 2;
        if (usedRowIndices.has(rowNum)) continue;
        const r = sheetDataRows[i];
        const rFact = colFactDate ? normalizeWorkoutDateKey(r[colFactDate - 1]) : '';
        const rPlan = colPlanDate ? normalizeWorkoutDateKey(r[colPlanDate - 1]) : '';
        const rSplit = colSplit ? String(r[colSplit - 1] || '').trim().toLowerCase() : '';
        const rEx = colExercise ? String(r[colExercise - 1] || '').trim().toLowerCase() : '';
        if (predicate({ rFact, rPlan, rSplit, rEx })) {
          return rowNum;
        }
      }
      return 0;
    };

    let found = 0;
    if (origFact && itemEx) {
      found = matchCandidate(({ rFact, rSplit, rEx }) =>
        rFact === origFact && rEx === itemEx && (!itemSplit || !rSplit || rSplit === itemSplit)
      );
    }
    if (!found && targetFact && itemEx) {
      found = matchCandidate(({ rFact, rSplit, rEx }) =>
        rFact === targetFact && rEx === itemEx && (!itemSplit || !rSplit || rSplit === itemSplit)
      );
    }
    if (!found && itemPlanDate && itemEx) {
      found = matchCandidate(({ rPlan, rSplit, rEx }) =>
        rPlan === itemPlanDate && rEx === itemEx && (!itemSplit || !rSplit || rSplit === itemSplit)
      );
    }
    if (!found) {
      const fallbackRow = parseInt(item.rowIndex, 10);
      if (fallbackRow && fallbackRow >= 2 && fallbackRow <= workoutsSheet.getMaxRows() && !usedRowIndices.has(fallbackRow)) {
        found = fallbackRow;
      }
    }
    if (found) {
      usedRowIndices.add(found);
    }
    return found;
  }

  items.forEach(item => {
    const itemFactDate = formatDateRu(item.factDate) || defaultFactDate;
    const rowIndex = findMatchingWorkoutRowIndex(item, itemFactDate);
    if (!rowIndex || rowIndex < 2 || rowIndex > workoutsSheet.getMaxRows()) return;
    const rawFactWeight = item.factWeight !== undefined ? item.factWeight : (item.weight !== undefined ? item.weight : '');
    let factWeightVal = rawFactWeight !== '' && rawFactWeight !== null ? parseNumberOrNull(rawFactWeight) : null;
    if (factWeightVal === null) {
      const fallbackPlanW = item.corrWeight !== undefined && item.corrWeight !== ''
        ? parseNumberOrNull(item.corrWeight)
        : (item.planWeight !== undefined && item.planWeight !== '' ? parseNumberOrNull(item.planWeight) : null);
      if (fallbackPlanW !== null) {
        factWeightVal = fallbackPlanW;
      } else if (colFactWeight) {
        const sheetHeaders = workoutsSheet.getRange(1, 1, 1, workoutsSheet.getLastColumn()).getValues()[0];
        const colCorrW = findCol(map, ['Задача вес', 'коррект. план вес', 'коррект план вес']);
        const colPlanW = findCol(map, ['план вес', 'вес']);
        const wFromSheet = colCorrW
          ? parseNumberOrNull(workoutsSheet.getRange(rowIndex, colCorrW).getValue())
          : (colPlanW ? parseNumberOrNull(workoutsSheet.getRange(rowIndex, colPlanW).getValue()) : null);
        if (wFromSheet !== null) factWeightVal = wFromSheet;
      }
    }
    const finalFactWeightToWrite = factWeightVal !== null ? factWeightVal : '';
    const factRirVal = item.factRir !== undefined && item.factRir !== '' ? parseNumberOrNull(item.factRir) : '';

    if (colFactDate) {
      workoutsSheet.getRange(rowIndex, colFactDate).setValue(itemFactDate);
      if (rowIndex - 2 >= 0 && rowIndex - 2 < sheetDataRows.length) {
        sheetDataRows[rowIndex - 2][colFactDate - 1] = itemFactDate;
      }
    }
    if (colFactWeight) {
      workoutsSheet.getRange(rowIndex, colFactWeight).setValue(finalFactWeightToWrite);
    }
    if (colFactRir) {
      workoutsSheet.getRange(rowIndex, colFactRir).setValue(factRirVal === '' || factRirVal === null ? '' : factRirVal);
    }

    const setValuesByNum = {};
    if (Array.isArray(item.factSets)) {
      item.factSets.forEach((fs, idx) => {
        const sNum = parseInt(fs && (fs.setNumber || fs.set || (idx + 1)), 10) || (idx + 1);
        const val = (typeof fs === 'object' && fs !== null) ? fs.value : fs;
        setValuesByNum[sNum] = (val === undefined || val === null) ? '' : val;
      });
    } else if (item.sets && typeof item.sets === 'object') {
      Object.keys(item.sets).forEach(k => {
        const sNum = parseInt(k, 10);
        if (!isNaN(sNum)) {
          setValuesByNum[sNum] = item.sets[k];
        }
      });
    }

    Object.keys(setValuesByNum).forEach(numStr => {
      const sNum = parseInt(numStr, 10);
      const targetCol = factColBySetNum[sNum];
      if (targetCol) {
        const val = setValuesByNum[sNum];
        const parsedNum = val === '' ? null : parseNumberOrNull(val);
        workoutsSheet.getRange(rowIndex, targetCol).setValue(val === '' ? '' : (parsedNum !== null ? parsedNum : val));
      }
    });

    updatedCount++;
  });

  SpreadsheetApp.flush();

  return {
    user: auth.username,
    saved: true,
    updatedRows: updatedCount,
    factColumnsCount: factCols.length
  };
}

function handleAnalytics(userSpreadsheet, params, auth) {
  const workoutsSheet = userSpreadsheet.getSheetByName(CONFIG.WORKOUTS_SHEET_NAME);
  if (!workoutsSheet) {
    throw new Error('Лист "' + CONFIG.WORKOUTS_SHEET_NAME + '" не найден');
  }

  const factCols = getFactSetColumnsMap(workoutsSheet);
  const lastRow = workoutsSheet.getLastRow();

  if (lastRow < 2) {
    return {
      user: auth.username,
      summary: { totalSessions: 0, totalEntries: 0, totalVolume: 0 },
      exercises: [],
      byExercise: {},
      sessions: []
    };
  }

  const { map } = buildHeaderIndexMap(workoutsSheet);
  const colPlanDate = findCol(map, ['план дата']);
  const colFactDate = findCol(map, ['факт дата']);
  const colWorkout = findCol(map, ['тренировка']);
  const colExercise = findCol(map, ['упражнение']);
  const colPlanWeight = findCol(map, ['план вес']);
  const colPlanSets = findCol(map, ['план подходов']);
  const colPlanReps = findCol(map, ['план повторений']);
  const colPlanRir = findCol(map, ['план rir']);
  const colCorrWeight = findCol(map, ['Задача вес', 'коррект. план вес', 'коррект план вес']);
  const colCorrSets = findCol(map, ['Задача подходов', 'коррект. план подходов', 'коррект план подходов']);
  const colCorrReps = findCol(map, ['Задача повторений', 'коррект. план повторений', 'коррект план повторений']);
  const colCorrRir = findCol(map, ['Задача rir', 'коррект. план rir', 'коррект план rir']);
  const colFactWeight = findCol(map, ['факт вес']);
  const colFactRir = findCol(map, ['факт rir']);

  const rows = workoutsSheet.getRange(2, 1, lastRow - 1, workoutsSheet.getLastColumn()).getValues();
  const byExercise = {};
  const groupsOrder = [];
  const groupsMap = {};
  const sessionMap = {};
  let totalVolume = 0;
  let totalEntries = 0;

  rows.forEach((r, idx) => {
    const rowIndex = idx + 2;
    const exercise = colExercise ? stringifyCellValue(r[colExercise - 1]) : '';
    const workout = colWorkout ? stringifyCellValue(r[colWorkout - 1]) : '';
    const planDate = colPlanDate ? formatDateRu(r[colPlanDate - 1]) : '';
    const factDate = colFactDate ? formatDateRu(r[colFactDate - 1]) : '';

    if (!exercise) return;
    if (!planDate && !factDate) return;

    const planWeight = parseNumberOrNull(colPlanWeight ? r[colPlanWeight - 1] : null);
    const planSets = parseNumberOrNull(colPlanSets ? r[colPlanSets - 1] : null);
    const planReps = parseNumberOrNull(colPlanReps ? r[colPlanReps - 1] : null);
    const targetRir = parseNumberOrNull(colPlanRir ? r[colPlanRir - 1] : null);

    const corrWeight = parseNumberOrNull(colCorrWeight ? r[colCorrWeight - 1] : null);
    const corrSets = parseNumberOrNull(colCorrSets ? r[colCorrSets - 1] : null);
    const corrReps = parseNumberOrNull(colCorrReps ? r[colCorrReps - 1] : null);
    const corrRir = parseNumberOrNull(colCorrRir ? r[colCorrRir - 1] : null);

    const factWeight = parseNumberOrNull(colFactWeight ? r[colFactWeight - 1] : null);

    const setReps = factCols.map(fc => {
      const n = parseNumberOrNull(r[fc.colIndex - 1]);
      return {
        setNumber: fc.setNumber,
        reps: n
      };
    });

    const factRir = parseNumberOrNull(colFactRir ? r[colFactRir - 1] : null);
    const completedSets = setReps.filter(s => s.reps !== null && s.reps > 0);
    const hasFact = Boolean(factDate) || completedSets.length > 0 || (factRir !== null && factRir > 0) || (factWeight !== null && factWeight > 0);

    const dateLabel = factDate || planDate;
    const activeWeight = factWeight ?? corrWeight ?? planWeight ?? 0;

    if (hasFact) {
      const sumReps = completedSets.reduce((acc, s) => acc + s.reps, 0);
      const volume = Number((activeWeight * sumReps).toFixed(2));
      totalEntries++;
      totalVolume = Number((totalVolume + volume).toFixed(2));

      const sessionKey = dateLabel + '::' + workout;
      if (!sessionMap[sessionKey]) {
        sessionMap[sessionKey] = {
          date: dateLabel,
          workout,
          exercisesCount: 0,
          volume: 0
        };
      }
      sessionMap[sessionKey].exercisesCount++;
      sessionMap[sessionKey].volume = Number((sessionMap[sessionKey].volume + volume).toFixed(2));

      if (!byExercise[exercise]) {
        byExercise[exercise] = [];
      }
      byExercise[exercise].push({
        rowIndex,
        date: dateLabel,
        planDate,
        factDate,
        workout,
        weight: activeWeight,
        factWeight,
        planWeight,
        planSets,
        planReps,
        targetRir,
        corrWeight,
        corrSets,
        corrReps,
        corrRir,
        sets: setReps,
        factSet1: setReps[0] ? setReps[0].reps : null,
        factSet2: setReps[1] ? setReps[1].reps : null,
        factSet3: setReps[2] ? setReps[2].reps : null,
        totalReps: sumReps,
        volume,
        rir: factRir,
        isCompleted: true
      });
    }

    const groupKey = workout + '::' + exercise;
    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        split: workout,
        exercise: exercise,
        points: []
      };
      groupsOrder.push(groupKey);
    }

    groupsMap[groupKey].points.push({
      rowIndex,
      date: dateLabel,
      planDate,
      factDate,
      workout,
      planWeight,
      planSets,
      planReps,
      targetRir,
      corrWeight,
      corrSets,
      corrReps,
      corrRir,
      factWeight,
      factSet1: setReps[0] ? setReps[0].reps : null,
      factSet2: setReps[1] ? setReps[1].reps : null,
      factSet3: setReps[2] ? setReps[2].reps : null,
      sets: setReps,
      rir: factRir,
      isCompleted: hasFact
    });
  });

  const sessions = Object.keys(sessionMap).map(k => sessionMap[k]);
  const exercises = groupsOrder.map(k => groupsMap[k]);

  return {
    user: auth.username,
    factColumns: factCols.map(c => c.header),
    summary: {
      totalSessions: sessions.length,
      totalEntries,
      totalVolume
    },
    exercises,
    byExercise,
    sessions
  };
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}


function getMeasurementsSheetFlexible(userSpreadsheet) {
  return (
    userSpreadsheet.getSheetByName(CONFIG.MEASUREMENTS_SHEET_NAME) ||
    userSpreadsheet.getSheetByName('замеры') ||
    null
  );
}

function isBodyFatHeader(headerName) {
  const norm = normalizeHeader(headerName);
  return norm === 'примерный процент жира' || norm === 'процент жира';
}

function normalizeDateComparable(val) {
  const s = formatDateRu(val).trim();
  if (!s) return '';
  const mRu = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (mRu) {
    return mRu[3] + '-' + ('0' + mRu[2]).slice(-2) + '-' + ('0' + mRu[1]).slice(-2);
  }
  const mIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (mIso) {
    return mIso[1] + '-' + ('0' + mIso[2]).slice(-2) + '-' + ('0' + mIso[3]).slice(-2);
  }
  return s;
}

function findLastFilledMeasurementRowIndex(sheet, headers, bodyFatColIdx) {
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(headers.length, 1);
  if (lastRow < 2) return 1;

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    const row = values[i];
    for (let c = 0; c < row.length; c++) {
      if ((c + 1) === bodyFatColIdx) continue;
      const cell = row[c];
      if (cell !== '' && cell !== null && cell !== undefined && String(cell).trim() !== '') {
        return i + 2;
      }
    }
  }
  return 1;
}

function handleGetMeasurements(userSpreadsheet, params, auth) {
  const sheet = getMeasurementsSheetFlexible(userSpreadsheet);
  if (!sheet) {
    throw new Error('Лист "' + CONFIG.MEASUREMENTS_SHEET_NAME + '" не найден');
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  if (lastRow < 2) {
    return { user: auth.username, rows: [] };
  }
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const rawRows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const rows = [];

  rawRows.forEach(r => {
    const obj = {};
    let hasInputData = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      let val = r[idx];
      if (normalizeHeader(h) === 'дата') {
        val = formatDateRu(val);
      } else if (val !== '' && val !== null && val !== undefined) {
        val = String(val).trim();
      } else {
        val = '';
      }
      if (!isBodyFatHeader(h) && val !== '') {
        hasInputData = true;
      }
      obj[h] = val;
    });
    if (hasInputData) rows.push(obj);
  });

  return { user: auth.username, rows };
}

function handleSaveMeasurement(userSpreadsheet, params, auth) {
  const sheet = getMeasurementsSheetFlexible(userSpreadsheet);
  if (!sheet) {
    throw new Error('Лист "' + CONFIG.MEASUREMENTS_SHEET_NAME + '" не найден');
  }
  const item = (params && params.row && typeof params.row === 'object') ? params.row : params;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const normHeaderMap = {};
  let dateColIdx = -1;
  let bodyFatColIdx = -1;

  headers.forEach((h, idx) => {
    const norm = normalizeHeader(h);
    if (norm) normHeaderMap[norm] = true;
    if (norm === 'дата' && dateColIdx === -1) dateColIdx = idx + 1;
    if (isBodyFatHeader(h) && bodyFatColIdx === -1) bodyFatColIdx = idx + 1;
  });

  const incomingDateRaw = resolveHeaderValue(item, 'дата', normHeaderMap);
  const incomingDateKey = normalizeDateComparable(incomingDateRaw);

  let targetRow = -1;
  const currentLastRow = sheet.getLastRow();
  if (currentLastRow >= 2 && dateColIdx !== -1 && incomingDateKey) {
    const dateVals = sheet.getRange(2, dateColIdx, currentLastRow - 1, 1).getValues();
    for (let i = 0; i < dateVals.length; i++) {
      if (normalizeDateComparable(dateVals[i][0]) === incomingDateKey) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (targetRow === -1) {
    const lastFilledRow = findLastFilledMeasurementRowIndex(sheet, headers, bodyFatColIdx);
    targetRow = Math.max(2, lastFilledRow + 1);
  }

  if (targetRow > sheet.getMaxRows()) {
    sheet.insertRowAfter(sheet.getMaxRows());
  }

  for (let col = 1; col <= headers.length; col++) {
    const h = headers[col - 1];
    if (!h || isBodyFatHeader(h)) continue;
    const val = resolveHeaderValue(item, h, normHeaderMap);
    sheet.getRange(targetRow, col).setValue(val === undefined || val === null ? '' : val);
  }

  SpreadsheetApp.flush();

  return { user: auth.username, saved: true, rowIndex: targetRow };
}

function normalizeDietDateKey(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    const tz = Session.getScriptTimeZone() || 'Europe/Minsk';
    return Utilities.formatDate(val, tz, 'dd.MM.yyyy');
  }
  const s = String(val).trim();
  const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) {
    return m[1].padStart(2, '0') + '.' + m[2].padStart(2, '0') + '.' + m[3];
  }
  return s;
}

function dietCacheKey_(auth, suffix) {
  const u = (auth && auth.username) ? String(auth.username).trim().toLowerCase() : 'anon';
  return 'wm_diet_' + u + '_' + suffix;
}

function readDietCache_(auth, suffix) {
  try {
    const cache = CacheService.getScriptCache();
    const raw = cache.get(dietCacheKey_(auth, suffix));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function writeDietCache_(auth, suffix, obj, ttlSec) {
  try {
    const cache = CacheService.getScriptCache();
    const json = JSON.stringify(obj);
    if (json && json.length <= 95000) {
      cache.put(dietCacheKey_(auth, suffix), json, ttlSec || 45);
    }
  } catch (_) {}
}

function invalidateDietCache_(auth, includeRecipes) {
  try {
    const cache = CacheService.getScriptCache();
    cache.remove(dietCacheKey_(auth, 'diet'));
    if (includeRecipes) {
      cache.remove(dietCacheKey_(auth, 'recipes'));
    }
  } catch (_) {}
}

function handleSaveDiet(userSpreadsheet, params, auth) {
  const sheetName = 'рацион';
  let sheet = userSpreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = userSpreadsheet.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, 6).setValues([['дата', 'кКал', 'Белки', 'Жиры', 'Углеводы', 'Рацион']]);
  }

  
  const lastRowInit = sheet.getLastRow();
  const lastColInit = Math.max(sheet.getLastColumn(), 6);
  const row1Init = lastRowInit >= 1 ? sheet.getRange(1, 1, 1, Math.min(lastColInit, 6)).getValues()[0] : [];
  const hasGoalRow = String(row1Init[0] || '').trim().toLowerCase() === 'цель' || String(row1Init[0] || '').trim().toLowerCase() === 'цели';

  if (params && params.targets && typeof params.targets === 'object') {
    const tObj = params.targets;
    const tVals = [
      'цель',
      parseDietInt_(tObj.kcal),
      parseDietInt_(tObj.protein),
      parseDietInt_(tObj.fat),
      parseDietInt_(tObj.carbs),
      ''
    ];
    if (hasGoalRow) {
      sheet.getRange(1, 1, 1, 6).setValues([tVals]);
      sheet.getRange(1, 2, 1, 4).setNumberFormat('0');
    } else {
      sheet.insertRowBefore(1);
      sheet.getRange(1, 1, 1, 6).setValues([tVals]);
      sheet.getRange(1, 2, 1, 4).setNumberFormat('0');
      sheet.getRange(2, 1, 1, 6).setValues([['дата', 'кКал', 'Белки', 'Жиры', 'Углеводы', 'Рацион']]);
    }
    if (!params.row && !params['дата'] && !params.date) {
      return {
        sheet: sheetName,
        targets: {
          kcal: tVals[1] === '' ? '' : String(tVals[1]),
          protein: tVals[2] === '' ? '' : String(tVals[2]),
          fat: tVals[3] === '' ? '' : String(tVals[3]),
          carbs: tVals[4] === '' ? '' : String(tVals[4])
        },
        user: auth.username
      };
    }
  }

  const rowObj = (params && params.row && typeof params.row === 'object') ? params.row : params;
  const rawDate = String(rowObj['дата'] || rowObj.date || '').trim();
  const dateKey = normalizeDietDateKey(rawDate);
  const dateVal = dateKey || rawDate;
  
  const kcalRaw = rowObj['кКал'] !== undefined ? rowObj['кКал'] : (rowObj.kcal ?? '');
  const proteinRaw = rowObj['Белки'] !== undefined ? rowObj['Белки'] : (rowObj.protein ?? '');
  const fatRaw = rowObj['Жиры'] !== undefined ? rowObj['Жиры'] : (rowObj.fat ?? '');
  const carbsRaw = rowObj['Углеводы'] !== undefined ? rowObj['Углеводы'] : (rowObj.carbs ?? '');

  const kcalVal = parseDietInt_(kcalRaw);
  const proteinVal = parseDietInt_(proteinRaw);
  const fatVal = parseDietInt_(fatRaw);
  const carbsVal = parseDietInt_(carbsRaw);
  const dietVal = rowObj['Рацион'] !== undefined ? rowObj['Рацион'] : (rowObj.text ?? '');

  const rowValues = [dateVal, kcalVal, proteinVal, fatVal, carbsVal, dietVal];
  const lastRow = sheet.getLastRow();
  const activeDataStart = hasGoalRow ? 3 : 2;
  let targetRow = Math.max(lastRow + 1, activeDataStart);
  const matchedRows = [];

  if (lastRow >= activeDataStart && dateKey) {
    const dates = sheet.getRange(activeDataStart, 1, lastRow - activeDataStart + 1, 1).getValues();
    for (let i = 0; i < dates.length; i++) {
      const cellKey = normalizeDietDateKey(dates[i][0]);
      if (cellKey && cellKey === dateKey) {
        matchedRows.push(activeDataStart + i);
      }
    }
  }

  if (matchedRows.length > 0) {
    targetRow = matchedRows[0];
    // Удаляем дубликаты той же даты снизу вверх, чтобы не оставалось повторных строк
    for (let k = matchedRows.length - 1; k >= 1; k--) {
      sheet.deleteRow(matchedRows[k]);
    }
  }

  const targetRange = sheet.getRange(targetRow, 1, 1, 6);
  targetRange.setValues([rowValues]);
  sheet.getRange(targetRow, 2, 1, 4).setNumberFormat('0');
  invalidateDietCache_(auth, false);
  return { sheet: sheetName, row: targetRow, removedDuplicates: Math.max(0, matchedRows.length - 1), user: auth.username };
}

function getGeminiKbjuConfig_() {
  const props = PropertiesService.getScriptProperties();
  const apiKey = String(props.getProperty('GEMINI_API_KEY') || '').trim();
  const model = String(props.getProperty('GEMINI_MODEL') || 'gemini-3.6-flash').trim();
  const fallbackModel = String(props.getProperty('GEMINI_FALLBACK_MODEL') || 'gemini-3.5-flash-lite').trim();
  return { apiKey, model, fallbackModel };
}

function callGeminiKbjuModel_(mealText, apiKey, modelName) {
  const cleanModel = String(modelName || 'gemini-3.6-flash').trim();
  const url =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(cleanModel) +
    ':generateContent?key=' +
    encodeURIComponent(apiKey);

  const promptText =
    'Рассчитай КБЖУ за день по тексту рациона СТРОГО по каждой позиции (items) внутри каждого приёма пищи (meals). ' +
    'Правила:\n' +
    '1. Раздели рацион на приёмы пищи (например: Завтрак, Обед, Ужин, Перекус).\n' +
    '2. Внутри каждого приёма пищи выпиши КАЖДУЮ позицию/строку продукта отдельно в массив items (name, grams, kcal, protein_g, fat_g, carbs_g) по табличным значениям. Не пропускай мелкие позиции (орехи, сухофрукты, соусы, масла, напитки с калориями).\n' +
    '3. Для каждого приёма пищи укажи kcal, protein_g, fat_g, carbs_g как сумму его items.\n' +
    '4. Не подменяй указанную жирность или продукты. Не добавляй скрытое масло для жарки/запекания, если оно не указано в тексте. Если граммовка не указана — сделай реалистичное допущение и кратко укажи его в note.\n' +
    '5. В полях total_kcal, total_protein_g, total_fat_g, total_carbs_g укажи сумму значений по всем приёмам пищи.\n\n' +
    'Рацион:\n' + mealText;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: promptText }]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          meals: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                name: { type: 'STRING' },
                items: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      name: { type: 'STRING' },
                      grams: { type: 'NUMBER' },
                      kcal: { type: 'NUMBER' },
                      protein_g: { type: 'NUMBER' },
                      fat_g: { type: 'NUMBER' },
                      carbs_g: { type: 'NUMBER' }
                    },
                    required: ['name', 'kcal', 'protein_g', 'fat_g', 'carbs_g']
                  }
                },
                kcal: { type: 'NUMBER' },
                protein_g: { type: 'NUMBER' },
                fat_g: { type: 'NUMBER' },
                carbs_g: { type: 'NUMBER' }
              },
              required: ['name', 'items', 'kcal', 'protein_g', 'fat_g', 'carbs_g']
            }
          },
          total_kcal: { type: 'NUMBER' },
          total_protein_g: { type: 'NUMBER' },
          total_fat_g: { type: 'NUMBER' },
          total_carbs_g: { type: 'NUMBER' },
          note: { type: 'STRING' }
        },
        required: ['meals', 'total_kcal', 'total_protein_g', 'total_fat_g', 'total_carbs_g', 'note']
      }
    }
  };

  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const code = response.getResponseCode();
  const bodyText = response.getContentText();
  if (code < 200 || code >= 300) {
    const err = new Error('Gemini API HTTP ' + code + ' (' + cleanModel + '): ' + bodyText.slice(0, 180));
    err.httpCode = code;
    throw err;
  }

  const parsed = JSON.parse(bodyText);
  const jsonText =
    parsed &&
    parsed.candidates &&
    parsed.candidates[0] &&
    parsed.candidates[0].content &&
    parsed.candidates[0].content.parts &&
    parsed.candidates[0].content.parts[0] &&
    parsed.candidates[0].content.parts[0].text;

  if (!jsonText) {
    throw new Error('Пустой ответ модели Gemini (' + cleanModel + ')');
  }

  return JSON.parse(jsonText);
}

function normalizeAndVerifyKbju_(rawResult) {
  const meals = Array.isArray(rawResult && rawResult.meals) ? rawResult.meals : [];
  const round1 = n => Math.round(n * 10) / 10;
  let sumKcal = 0;
  let sumProtein = 0;
  let sumFat = 0;
  let sumCarbs = 0;
  const mealSummaries = [];
  const auditWarnings = [];

  const normalizedMeals = meals.map((rawMeal, i) => {
    const m = rawMeal || {};
    const items = Array.isArray(m.items) ? m.items : [];
    const label = String(m.name || ('Приём ' + (i + 1))).trim();

    let itemKcal = 0, itemP = 0, itemF = 0, itemC = 0;
    const normalizedItems = items.map(it => {
      const item = it || {};
      const ik = isFinite(Number(item.kcal)) ? Number(item.kcal) : 0;
      const ip = isFinite(Number(item.protein_g)) ? Number(item.protein_g) : 0;
      const ifat = isFinite(Number(item.fat_g)) ? Number(item.fat_g) : 0;
      const ic = isFinite(Number(item.carbs_g)) ? Number(item.carbs_g) : 0;
      itemKcal += ik;
      itemP += ip;
      itemF += ifat;
      itemC += ic;
      return {
        name: String(item.name || '').trim(),
        grams: isFinite(Number(item.grams)) ? Number(item.grams) : null,
        kcal: round1(ik),
        protein_g: round1(ip),
        fat_g: round1(ifat),
        carbs_g: round1(ic)
      };
    });

    let mealKcal, mealP, mealF, mealC;
    if (normalizedItems.length > 0) {
      mealKcal = itemKcal;
      mealP = itemP;
      mealF = itemF;
      mealC = itemC;
      const reportedMealKcal = Number(m.kcal);
      if (isFinite(reportedMealKcal) && Math.abs(reportedMealKcal - itemKcal) > 25) {
        auditWarnings.push(label + ': сумма позиций ' + Math.round(itemKcal) + ' ккал вместо ' + Math.round(reportedMealKcal));
      }
    } else {
      mealKcal = isFinite(Number(m.kcal)) ? Number(m.kcal) : 0;
      mealP = isFinite(Number(m.protein_g)) ? Number(m.protein_g) : 0;
      mealF = isFinite(Number(m.fat_g)) ? Number(m.fat_g) : 0;
      mealC = isFinite(Number(m.carbs_g)) ? Number(m.carbs_g) : 0;
    }

    sumKcal += mealKcal;
    sumProtein += mealP;
    sumFat += mealF;
    sumCarbs += mealC;
    mealSummaries.push(label + ': ' + Math.round(mealKcal) + ' ккал');

    return {
      name: label,
      items: normalizedItems,
      kcal: round1(mealKcal),
      protein_g: round1(mealP),
      fat_g: round1(mealF),
      carbs_g: round1(mealC)
    };
  });

  let kcal = normalizedMeals.length > 0 ? round1(sumKcal) : Number(rawResult && rawResult.total_kcal);
  let protein = normalizedMeals.length > 0 ? round1(sumProtein) : Number(rawResult && rawResult.total_protein_g);
  let fat = normalizedMeals.length > 0 ? round1(sumFat) : Number(rawResult && rawResult.total_fat_g);
  let carbs = normalizedMeals.length > 0 ? round1(sumCarbs) : Number(rawResult && rawResult.total_carbs_g);

  const reportedTotalKcal = Number(rawResult && rawResult.total_kcal);
  if (normalizedMeals.length > 0 && isFinite(reportedTotalKcal) && Math.abs(reportedTotalKcal - sumKcal) > 30) {
    auditWarnings.push('итог проверен по позициям: ' + Math.round(sumKcal) + ' ккал (модель указывала ' + Math.round(reportedTotalKcal) + ')');
  }

  const noteParts = [];
  if (mealSummaries.length > 0) {
    noteParts.push(mealSummaries.join(', '));
  }
  const baseNote = String((rawResult && rawResult.note) || '').trim();
  if (baseNote) {
    noteParts.push(baseNote);
  }
  if (auditWarnings.length > 0) {
    noteParts.push('Проверка суммы: ' + auditWarnings.join('; '));
  }

  return {
    kcal: isFinite(kcal) ? kcal : '',
    protein_g: isFinite(protein) ? protein : '',
    fat_g: isFinite(fat) ? fat : '',
    carbs_g: isFinite(carbs) ? carbs : '',
    meals: normalizedMeals,
    note: noteParts.join(' | ')
  };
}

function isRetryableGeminiError_(err) {
  if (!err) return false;
  const code = Number(err.httpCode || 0);
  if (code === 429 || code === 500 || code === 503 || code === 504) return true;
  if (!code) {
    const msg = String(err.message || '').toLowerCase();
    return msg.includes('503') || msg.includes('429') || msg.includes('504') || msg.includes('unavailable') || msg.includes('high demand') || msg.includes('timed out');
  }
  return false;
}

function callGeminiKbjuModelWithRetry_(mealText, apiKey, modelName, maxAttempts) {
  const attempts = Math.max(1, Number(maxAttempts || 3));
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return callGeminiKbjuModel_(mealText, apiKey, modelName);
    } catch (err) {
      lastErr = err;
      if (i >= attempts - 1 || !isRetryableGeminiError_(err)) {
        throw err;
      }
      const baseMs = 900 * Math.pow(2, i);
      const jitterMs = Math.floor(Math.random() * 400);
      Utilities.sleep(Math.min(4500, baseMs + jitterMs));
    }
  }
  throw lastErr;
}

function estimateDietKbju_(mealText, apiKey, model, fallbackModel) {
  const primary = String(model || 'gemini-3.6-flash').trim();
  const fallback = String(fallbackModel || 'gemini-3.5-flash-lite').trim();

  try {
    const raw = callGeminiKbjuModelWithRetry_(mealText, apiKey, primary, 2);
    const verified = normalizeAndVerifyKbju_(raw);
    verified.usedModel = primary;
    return verified;
  } catch (primaryErr) {
    const canFallback = fallback && fallback !== primary && isRetryableGeminiError_(primaryErr);
    if (!canFallback) {
      throw primaryErr;
    }

    const rawFallback = callGeminiKbjuModelWithRetry_(mealText, apiKey, fallback, 3);
    const verifiedFallback = normalizeAndVerifyKbju_(rawFallback);
    verifiedFallback.usedModel = fallback;
    verifiedFallback.note =
      '[Фолбэк на ' + fallback + ' после сбоя ' + primary + '] ' + verifiedFallback.note;
    return verifiedFallback;
  }
}

function handleCalculateDietKbju(userSpreadsheet, params, auth) {
  const cfg = getGeminiKbjuConfig_();
  if (!cfg.apiKey) {
    throw new Error('Не задан GEMINI_API_KEY в Script Properties');
  }

  const sheetName = 'рацион';
  const sheet = userSpreadsheet.getSheetByName(sheetName);
  const rawDate = String((params && (params.date || (params.row && params.row['дата']))) || '').trim();
  const targetKey = normalizeDietDateKey(rawDate);
  const providedText = String((params && (params.text || (params.row && params.row['Рацион']))) || '').trim();

  const saveToSheet = !(params && (params.previewOnly === true || params.saveToSheet === false));

  let targetRow = -1;
  let colKcal = 2, colProtein = 3, colFat = 4, colCarbs = 5, colDiet = 6;
  let sheetText = '';

  if (sheet) {
    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(sheet.getLastColumn(), 6);
    if (lastRow >= 1) {
      const row1 = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
      const row1First = String(row1[0] || '').trim().toLowerCase();
      const hasGoalRow = (row1First === 'цель' || row1First === 'цели');
      const headerRowIdx = hasGoalRow ? 2 : 1;
      const dataStartRow = headerRowIdx + 1;

      if (lastRow >= headerRowIdx) {
        const headers = sheet.getRange(headerRowIdx, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim().toLowerCase());
        const colDate = headers.indexOf('дата') + 1 || 1;
        colKcal = headers.indexOf('ккал') + 1 || 2;
        colProtein = headers.indexOf('белки') + 1 || 3;
        colFat = headers.indexOf('жиры') + 1 || 4;
        colCarbs = headers.indexOf('углеводы') + 1 || 5;
        colDiet = headers.indexOf('рацион') + 1 || 6;

        if (lastRow >= dataStartRow && targetKey) {
          const dates = sheet.getRange(dataStartRow, colDate, lastRow - dataStartRow + 1, 1).getValues();
          for (let i = 0; i < dates.length; i++) {
            const cellKey = normalizeDietDateKey(dates[i][0]);
            if (cellKey && cellKey === targetKey) {
              targetRow = dataStartRow + i;
              break;
            }
          }
        }
      }
    }
    if (targetRow !== -1) {
      sheetText = String(sheet.getRange(targetRow, colDiet).getValue() || '').trim();
    }
  }

  const mealText = providedText || sheetText;
  if (!mealText) {
    throw new Error('Текст рациона за выбранную дату пуст');
  }

  if (targetRow === -1 && saveToSheet) {
    throw new Error('Запись за дату ' + (targetKey || rawDate) + ' не найдена на листе "' + sheetName + '"');
  }

  const kbju = estimateDietKbju_(mealText, cfg.apiKey, cfg.model, cfg.fallbackModel);
  const kcal = Number(kbju.kcal);
  const protein = Number(kbju.protein_g);
  const fat = Number(kbju.fat_g);
  const carbs = Number(kbju.carbs_g);

  if (saveToSheet && sheet && targetRow !== -1) {
    const vKcal = isFinite(kcal) ? Math.round(kcal) : '';
    const vProt = isFinite(protein) ? Math.round(protein) : '';
    const vFat = isFinite(fat) ? Math.round(fat) : '';
    const vCarbs = isFinite(carbs) ? Math.round(carbs) : '';
    const cols = [colKcal, colProtein, colFat, colCarbs];
    const minCol = Math.min.apply(null, cols);
    const maxCol = Math.max.apply(null, cols);
    if (maxCol - minCol === 3 && cols.indexOf(minCol) !== -1) {
      const batchRow = new Array(4).fill('');
      batchRow[colKcal - minCol] = vKcal;
      batchRow[colProtein - minCol] = vProt;
      batchRow[colFat - minCol] = vFat;
      batchRow[colCarbs - minCol] = vCarbs;
      sheet.getRange(targetRow, minCol, 1, 4).setValues([batchRow]);
    } else {
      sheet.getRange(targetRow, colKcal).setValue(vKcal);
      sheet.getRange(targetRow, colProtein).setValue(vProt);
      sheet.getRange(targetRow, colFat).setValue(vFat);
      sheet.getRange(targetRow, colCarbs).setValue(vCarbs);
    }
    invalidateDietCache_(auth, false);
  }

  return {
    user: auth.username,
    date: targetKey || rawDate,
    row: targetRow,
    model: kbju.usedModel || cfg.model,
    kcal: isFinite(kcal) ? Math.round(kcal) : '',
    protein: isFinite(protein) ? Math.round(protein) : '',
    fat: isFinite(fat) ? Math.round(fat) : '',
    carbs: isFinite(carbs) ? Math.round(carbs) : '',
    meals: kbju.meals || [],
    note: String(kbju.note || '').trim()
  };
}

function parseDietInt_(v) {
  if (v === '' || v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return '';
  const s = String(v).replace(/\s+/g, '').replace(',', '.').trim();
  if (!s) return '';
  const n = Number(s);
  return isFinite(n) ? Math.round(n) : '';
}

function parseDietTargetNum_(val) {
  if (val === '' || val === null || val === undefined) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') return '';
  const s = String(val).replace(/\s+/g, '').replace(',', '.').trim();
  if (!s) return '';
  const n = Number(s);
  return isFinite(n) ? String(Math.round(n)) : '';
}

function handleGetDiet(userSpreadsheet, params, auth) {
  const forceRefresh = Boolean(params && (params.force || params.forceRefresh || params.noCache));
  if (!forceRefresh) {
    const cached = readDietCache_(auth, 'diet');
    if (cached && Array.isArray(cached.rows)) {
      return cached;
    }
  }
  const sheet = userSpreadsheet.getSheetByName('рацион');
  if (!sheet) {
    return { user: auth.username, rows: [], targets: null };
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  if (lastRow < 2) {
    return { user: auth.username, rows: [], targets: null };
  }

  const row1 = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const row1First = String(row1[0] || '').trim().toLowerCase();
  const hasGoalRow = (row1First === 'цель' || row1First === 'цели');

  let targets = null;
  let headerRowIdx = 1;
  if (hasGoalRow) {
    targets = {
      kcal: parseDietTargetNum_(row1[1]),
      protein: parseDietTargetNum_(row1[2]),
      fat: parseDietTargetNum_(row1[3]),
      carbs: parseDietTargetNum_(row1[4])
    };
    headerRowIdx = 2;
  }

  const dataStartRow = headerRowIdx + 1;
  if (lastRow < dataStartRow) {
    return { user: auth.username, rows: [], targets };
  }

  const headers = sheet.getRange(headerRowIdx, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const rawRows = sheet.getRange(dataStartRow, 1, lastRow - dataStartRow + 1, lastCol).getValues();
  const rows = [];

  rawRows.forEach(r => {
    const obj = {};
    let hasData = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      let val = r[idx];
      if (String(h).trim().toLowerCase() === 'дата') {
        val = (typeof formatDateRu === 'function') ? formatDateRu(val) : String(val || '').trim();
      } else if (Object.prototype.toString.call(val) === '[object Date]') {
        val = '';
      } else if (val !== '' && val !== null && val !== undefined) {
        val = String(val).trim();
      } else {
        val = '';
      }
      if (String(h).trim().toLowerCase() !== 'дата' && val !== '') {
        hasData = true;
      }
      obj[h] = val;
    });
    if (hasData) rows.push(obj);
  });

  const revParts = [
    targets ? [targets.kcal, targets.protein, targets.fat, targets.carbs].join('|') : '',
    String(lastRow),
    rows.map(r => [r['дата'] || r['date'] || '', r['кКал'] || r['ккал'] || '', r['Белки'] || r['белки'] || '', r['Жиры'] || r['жиры'] || '', r['Углеводы'] || r['углеводы'] || ''].join(':')).join(';')
  ];
  const revision = revParts.join('#');
  const out = { user: auth.username, rows, targets, revision };
  writeDietCache_(auth, 'diet', out, 45);
  return out;
}


function getOrCreateRecipesSheet_(userSpreadsheet) {
  const sheetName = 'Рецепты';
  let sheet = userSpreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = userSpreadsheet.insertSheet(sheetName);
  }
  const headers = ['Название', 'Описание', 'кКал', 'Белки', 'Жиры', 'Углеводы'];
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    const hasHeaders = firstRow.some(v => String(v || '').trim() !== '');
    if (!hasHeaders) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }
  return sheet;
}

function handleGetRecipes(userSpreadsheet, params, auth) {
  const forceRefresh = Boolean(params && (params.force || params.forceRefresh || params.noCache));
  if (!forceRefresh) {
    const cached = readDietCache_(auth, 'recipes');
    if (cached && Array.isArray(cached.recipes)) {
      return cached;
    }
  }
  const sheet = userSpreadsheet.getSheetByName('Рецепты');
  if (!sheet) {
    return { user: auth.username, recipes: [] };
  }
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { user: auth.username, recipes: [] };
  }
  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  const recipes = [];
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const title = String(row[0] || '').trim();
    const description = String(row[1] || '').trim();
    const kcal = row[2] === '' ? 0 : Number(row[2]) || 0;
    const protein = row[3] === '' ? 0 : Number(row[3]) || 0;
    const fat = row[4] === '' ? 0 : Number(row[4]) || 0;
    const carbs = row[5] === '' ? 0 : Number(row[5]) || 0;
    if (!title && !description && !kcal && !protein && !fat && !carbs) continue;
    recipes.push({
      id: 'row_' + (i + 2),
      row: i + 2,
      title,
      description,
      kcal,
      protein,
      fat,
      carbs
    });
  }
  const out = { user: auth.username, recipes };
  writeDietCache_(auth, 'recipes', out, 60);
  return out;
}

function handleSaveRecipe(userSpreadsheet, params, auth) {
  const recipe = (params && params.recipe) ? params.recipe : (params || {});
  const title = String(recipe.title || '').trim();
  if (!title) {
    throw new Error('Укажите название рецепта');
  }
  const description = String(recipe.description || '').trim();
  const parseNum_ = (v) => {
    if (v === '' || v === null || v === undefined) return 0;
    const n = Number(String(v).replace(/\s+/g, '').replace(',', '.'));
    return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
  };
  const kcal = parseNum_(recipe.kcal);
  const protein = parseNum_(recipe.protein);
  const fat = parseNum_(recipe.fat);
  const carbs = parseNum_(recipe.carbs);

  const sheet = getOrCreateRecipesSheet_(userSpreadsheet);
  const lastRow = sheet.getLastRow();
  let targetRow = -1;
  const originalTitle = String(recipe.originalTitle || '').trim().toLowerCase();
  const targetTitleLower = title.toLowerCase();

  if (lastRow >= 2) {
    const names = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < names.length; i++) {
      const cellLower = String(names[i][0] || '').trim().toLowerCase();
      if (!cellLower) continue;
      if ((originalTitle && cellLower === originalTitle) || cellLower === targetTitleLower) {
        targetRow = i + 2;
        break;
      }
    }
  }

  const rowValues = [title, description, kcal, protein, fat, carbs];
  if (targetRow > 0) {
    sheet.getRange(targetRow, 1, 1, 6).setValues([rowValues]);
  } else {
    targetRow = Math.max(2, lastRow + 1);
    sheet.getRange(targetRow, 1, 1, 6).setValues([rowValues]);
  }

  invalidateDietCache_(auth, true);
  return {
    user: auth.username,
    saved: true,
    row: targetRow,
    recipe: {
      id: 'row_' + targetRow,
      row: targetRow,
      title,
      description,
      kcal,
      protein,
      fat,
      carbs
    }
  };
}


function handleDeleteRecipe(userSpreadsheet, params, auth) {
  const recipe = (params && params.recipe) ? params.recipe : (params || {});
  const title = String(recipe.title || '').trim();
  const rowNum = Number(recipe.row || 0);
  if (!title && !(rowNum >= 2)) {
    throw new Error('Не указан рецепт для удаления');
  }

  const sheet = userSpreadsheet.getSheetByName('Рецепты');
  if (!sheet) {
    return { user: auth.username, deleted: false, reason: 'sheet_not_found' };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { user: auth.username, deleted: false, reason: 'empty' };
  }

  let targetRow = -1;
  const titleLower = title.toLowerCase();
  if (titleLower) {
    const names = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < names.length; i++) {
      const cellLower = String(names[i][0] || '').trim().toLowerCase();
      if (cellLower && cellLower === titleLower) {
        targetRow = i + 2;
        break;
      }
    }
  }
  if (targetRow === -1 && rowNum >= 2 && rowNum <= lastRow) {
    const rowTitle = String(sheet.getRange(rowNum, 1).getValue() || '').trim().toLowerCase();
    if (!titleLower || rowTitle === titleLower) {
      targetRow = rowNum;
    }
  }

  if (targetRow === -1) {
    return { user: auth.username, deleted: false, reason: 'not_found' };
  }

  sheet.deleteRow(targetRow);
  invalidateDietCache_(auth, true);
  return { user: auth.username, deleted: true, row: targetRow, title };
}


function getHealthSheetFlexible(userSpreadsheet) {
  return (
    userSpreadsheet.getSheetByName(CONFIG.HEALTH_SHEET_NAME) ||
    userSpreadsheet.getSheetByName('Здоровье') ||
    userSpreadsheet.getSheetByName('здоровье') ||
    null
  );
}

function formatHealthCellValue_(headerName, val) {
  const norm = normalizeHeader(headerName);
  if (val === '' || val === null || val === undefined) return '';
  if (norm === 'дата') {
    return formatDateRu(val);
  }
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    const h = val.getHours();
    const m = val.getMinutes();
    return h + ':' + ('0' + m).slice(-2);
  }
  return String(val).trim();
}

function resolveHealthHeaderValue_(item, headerName) {
  if (!item || typeof item !== 'object') return '';
  const norm = normalizeHeader(headerName);
  if (Object.prototype.hasOwnProperty.call(item, headerName)) return item[headerName];
  const aliases = {
    'урорвень дневной активности': ['уровень дневной активности', 'урорвень дневной активности', 'активность'],
    'уровень дневной активности': ['уровень дневной активности', 'урорвень дневной активности', 'активность'],
    'доп активность кол-во': ['доп. активность кол-во', 'доп активность кол-во', 'доп активность длительность'],
    'доп. активность': ['доп. активность', 'доп активность']
  };
  const list = aliases[norm] || [];
  for (let i = 0; i < list.length; i++) {
    const key = list[i];
    if (Object.prototype.hasOwnProperty.call(item, key)) return item[key];
  }
  const keys = Object.keys(item);
  for (let i = 0; i < keys.length; i++) {
    if (normalizeHeader(keys[i]) === norm) return item[keys[i]];
  }
  return '';
}

function handleGetHealth(userSpreadsheet, params, auth) {
  const sheet = getHealthSheetFlexible(userSpreadsheet);
  if (!sheet) {
    throw new Error('Лист "' + CONFIG.HEALTH_SHEET_NAME + '" не найден');
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  if (lastRow < 2) {
    return { user: auth.username, rows: [] };
  }
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const rawRows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const rows = [];

  rawRows.forEach(r => {
    const obj = {};
    let hasData = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      const val = formatHealthCellValue_(h, r[idx]);
      if (val !== '') hasData = true;
      obj[h] = val;
    });
    if (hasData) rows.push(obj);
  });

  return { user: auth.username, rows };
}

function handleSaveHealth(userSpreadsheet, params, auth) {
  const sheet = getHealthSheetFlexible(userSpreadsheet);
  if (!sheet) {
    throw new Error('Лист "' + CONFIG.HEALTH_SHEET_NAME + '" не найден');
  }
  const item = (params && params.row && typeof params.row === 'object') ? params.row : params;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  let dateColIdx = -1;
  headers.forEach((h, idx) => {
    if (normalizeHeader(h) === 'дата' && dateColIdx === -1) dateColIdx = idx + 1;
  });

  const incomingDateRaw = resolveHealthHeaderValue_(item, 'дата');
  const incomingDateKey = normalizeDateComparable(incomingDateRaw);

  let targetRow = -1;
  const currentLastRow = sheet.getLastRow();
  if (currentLastRow >= 2 && dateColIdx !== -1 && incomingDateKey) {
    const dateVals = sheet.getRange(2, dateColIdx, currentLastRow - 1, 1).getValues();
    for (let i = 0; i < dateVals.length; i++) {
      if (normalizeDateComparable(dateVals[i][0]) === incomingDateKey) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (targetRow === -1) {
    const lastFilledRow = findLastFilledMeasurementRowIndex(sheet, headers, -1);
    targetRow = Math.max(2, lastFilledRow + 1);
  }

  if (targetRow > sheet.getMaxRows()) {
    sheet.insertRowAfter(sheet.getMaxRows());
  }

  for (let col = 1; col <= headers.length; col++) {
    const h = headers[col - 1];
    if (!h) continue;
    const val = resolveHealthHeaderValue_(item, h);
    sheet.getRange(targetRow, col).setValue(val === undefined || val === null ? '' : val);
  }

  SpreadsheetApp.flush();
  return { user: auth.username, saved: true, rowIndex: targetRow };
}
