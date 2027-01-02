(function bindDietCalcResultModalDelegation_() {
      if (window.__DIET_CALC_MODAL_DELEGATED__) return;
      window.__DIET_CALC_MODAL_DELEGATED__ = true;

      function forceHideCalcModal_() {
        const m = document.getElementById('dietCalcResultModal');
        if (!m) return;
        m.classList.add('hidden');
        m.style.zIndex = '';
        m.style.display = 'none';
      }

      document.addEventListener('click', function (e) {
        const target = e && e.target ? e.target : null;
        if (!target) return;
        const btn = target.closest('#btnCalcResultClose, #btnCalcResultCancel, #btnCalcResultSave, #btnCalcResultRecalc, [data-close-modal="dietCalcResultModal"]');
        if (!btn) return;

        const id = btn.id || '';
        if (id === 'btnCalcResultClose' || id === 'btnCalcResultCancel' || btn.hasAttribute('data-close-modal')) {
          e.preventDefault();
          e.stopPropagation();
          const snap = window.__DIET_CALC_SNAPSHOT__;
          window.__DIET_CALC_SNAPSHOT__ = null;
          if (snap) {
            const setVal = (elId, v) => {
              const el = document.getElementById(elId);
              if (el && v !== undefined) el.value = v;
            };
            setVal('dietText', snap.text);
            setVal('dietKcal', snap.kcal);
            setVal('dietProtein', snap.protein);
            setVal('dietFat', snap.fat);
            setVal('dietCarbs', snap.carbs);
          }
          forceHideCalcModal_();
          if (typeof logMsg === 'function') {
            logMsg(id === 'btnCalcResultCancel'
              ? 'Результат расчёта отменён, таблица не изменена.'
              : 'Окно расчёта закрыто.');
          }
          return;
        }

        if (id === 'btnCalcResultSave') {
          e.preventDefault();
          e.stopPropagation();
          window.__DIET_CALC_SNAPSHOT__ = null;
          forceHideCalcModal_();
          const mainSaveBtn = document.getElementById('btnSaveDiet');
          if (mainSaveBtn) {
            mainSaveBtn.click();
          } else if (typeof logMsg === 'function') {
            logMsg('Рацион сохранён в кэш.');
          }
          return;
        }

        if (id === 'btnCalcResultRecalc') {
          e.preventDefault();
          e.stopPropagation();
          const mainCalcBtn = document.getElementById('btnCalculateDietKbju');
          if (mainCalcBtn) mainCalcBtn.click();
        }
      }, true);
    })();

(function initRecipesModule_() {
      const STORAGE_KEY = 'workout_pwa_recipes_v1';
      let editingRecipeId = null;

      function loadRecipes_() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
          return [];
        }
      }

      function saveRecipes_(list) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (_) {}
      }

      function esc_(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function fmtNum_(v) {
        const n = Number(String(v ?? '').replace(',', '.'));
        if (!Number.isFinite(n)) return '0';
        return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
      }

      function openRecipeModal_(recipe) {
        editingRecipeId = recipe ? recipe.id : null;
        const modal = document.getElementById('recipeEditorModal');
        const titleEl = document.getElementById('recipeEditorModalTitle');
        const errEl = document.getElementById('recipeEditorError');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.add('hidden');
        }
        if (titleEl) titleEl.textContent = recipe ? 'Изменить рецепт' : 'Новый рецепт';
        document.getElementById('recipeTitleInput').value = recipe ? recipe.title : '';
        document.getElementById('recipeDescInput').value = recipe ? recipe.description : '';
        document.getElementById('recipeKcalInput').value = recipe ? fmtNum_(recipe.kcal) : '';
        document.getElementById('recipeProteinInput').value = recipe ? fmtNum_(recipe.protein) : '';
        document.getElementById('recipeFatInput').value = recipe ? fmtNum_(recipe.fat) : '';
        document.getElementById('recipeCarbsInput').value = recipe ? fmtNum_(recipe.carbs) : '';
        if (modal) {
          modal.style.display = '';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('recipeEditorModal');
      }

      function closeRecipeModal_() {
        editingRecipeId = null;
        const modal = document.getElementById('recipeEditorModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.zIndex = '';
          modal.style.display = 'none';
        }
      }

      window.renderRecipesList_ = function renderRecipesList_() {
        const area = document.getElementById('recipesListArea');
        if (!area) return;
        const list = loadRecipes_();
        if (!list.length) {
          area.innerHTML = '<div class="sub-card" style="padding: 18px 14px; text-align: center;"><div class="meta-line">Рецептов пока нет. Нажмите «добавить новый рецепт».</div></div>';
          return;
        }
        area.innerHTML = list.map((r) => {
          const kbjuLine = `на 100 г: ${fmtNum_(r.kcal)} ккал · Б ${fmtNum_(r.protein)} · Ж ${fmtNum_(r.fat)} · У ${fmtNum_(r.carbs)}`;
          return (
            '<details class="recipe-card">' +
              '<summary class="recipe-card-summary">' +
                '<div class="recipe-card-header-top">' +
                  `<span class="recipe-card-title">${esc_(r.title)}</span>` +
                  '<span class="recipe-chevron" style="color:var(--accent,#38bdf8);font-size:12px;line-height:1;white-space:nowrap;flex-shrink:0;">▼</span>' +
                '</div>' +
                `<div class="recipe-card-kbju">${esc_(kbjuLine)}</div>` +
              '</summary>' +
              '<div class="recipe-card-body">' +
                `<div class="recipe-card-desc">${esc_(r.description || 'Описание не указано.')}</div>` +
                '<div class="row" style="justify-content: space-between; align-items: center; gap: 8px;">' +
                  `<button type="button" class="danger small" data-delete-recipe-id="${esc_(r.id)}">удалить</button>` +
                  `<button type="button" class="secondary small" data-edit-recipe-id="${esc_(r.id)}">изменить</button>` +
                '</div>' +
              '</div>' +
            '</details>'
          );
        }).join('');
      };

      document.addEventListener('click', (e) => {
        const target = e && e.target ? e.target : null;
        if (!target) return;

        if (target.closest('#btnOpenRecipeModal')) {
          e.preventDefault();
          openRecipeModal_(null);
          return;
        }

        if (target.closest('#btnCloseRecipeModal') || target.closest('[data-close-modal="recipeEditorModal"]')) {
          e.preventDefault();
          closeRecipeModal_();
          return;
        }

        const editBtn = target.closest('[data-edit-recipe-id]');
        if (editBtn) {
          e.preventDefault();
          const id = editBtn.getAttribute('data-edit-recipe-id');
          const found = loadRecipes_().find((item) => String(item.id) === String(id));
          if (found) openRecipeModal_(found);
          return;
        }

        if (target.closest('#btnSaveRecipeModal')) {
          e.preventDefault();
          const title = String(document.getElementById('recipeTitleInput').value || '').trim();
          const description = String(document.getElementById('recipeDescInput').value || '').trim();
          const kcal = document.getElementById('recipeKcalInput').value;
          const protein = document.getElementById('recipeProteinInput').value;
          const fat = document.getElementById('recipeFatInput').value;
          const carbs = document.getElementById('recipeCarbsInput').value;
          const errEl = document.getElementById('recipeEditorError');

          if (!title) {
            if (errEl) {
              errEl.textContent = 'Укажите название рецепта.';
              errEl.classList.remove('hidden');
            }
            return;
          }

          const list = loadRecipes_();
          const prevItem = editingRecipeId ? list.find((item) => String(item.id) === String(editingRecipeId)) : null;
          const record = {
            id: editingRecipeId || ('rec_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
            originalTitle: prevItem ? prevItem.title : '',
            title,
            description,
            kcal: kcal === '' ? 0 : Number(String(kcal).replace(',', '.')),
            protein: protein === '' ? 0 : Number(String(protein).replace(',', '.')),
            fat: fat === '' ? 0 : Number(String(fat).replace(',', '.')),
            carbs: carbs === '' ? 0 : Number(String(carbs).replace(',', '.'))
          };

          const idx = list.findIndex((item) => String(item.id) === String(record.id));
          if (idx >= 0) {
            list[idx] = record;
          } else {
            list.unshift(record);
          }
          saveRecipes_(list);
          closeRecipeModal_();
          window.renderRecipesList_();

          if (typeof isLoggedIn === 'function' && isLoggedIn() && typeof callApi === 'function') {
            callApi('saveRecipe', { recipe: record }).then((res) => {
              if (res && res.recipe) {
                const synced = loadRecipes_();
                const sIdx = synced.findIndex((item) => String(item.id) === String(record.id) || item.title === res.recipe.title);
                if (sIdx >= 0) {
                  synced[sIdx] = Object.assign({}, synced[sIdx], res.recipe);
                  saveRecipes_(synced);
                  window.renderRecipesList_();
                }
              }
              if (typeof logMsg === 'function') {
                logMsg(`Рецепт «${title}» сохранён на лист «Рецепты».`);
              }
            }).catch((err) => {
              if (typeof logMsg === 'function') {
                logMsg(`Рецепт «${title}» сохранён локально, ошибка записи в таблицу: ${err && err.message ? err.message : err}`);
              }
            });
          } else if (typeof logMsg === 'function') {
            logMsg(`Рецепт «${title}» сохранён локально.`);
          }
        }
      });

      const modalEl = document.getElementById('recipeEditorModal');
      if (modalEl) {
        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl) closeRecipeModal_();
        });
      }

      window.syncRecipesFromSheet_ = async function syncRecipesFromSheet_(opts) {
        const silent = Boolean(opts && opts.silent);
        if (typeof isLoggedIn !== 'function' || !isLoggedIn() || typeof callApi !== 'function') return;
        try {
          const res = await callApi('getRecipes', {});
          if (res && Array.isArray(res.recipes)) {
            const normalized = res.recipes.map((r, i) => ({
              id: r.id || r.row || ('sheet_' + i),
              row: r.row,
              title: String(r.title || '').trim(),
              description: String(r.description || '').trim(),
              kcal: Number(r.kcal) || 0,
              protein: Number(r.protein) || 0,
              fat: Number(r.fat) || 0,
              carbs: Number(r.carbs) || 0
            })).filter(r => r.title);
            saveRecipes_(normalized);
            if (typeof window.renderRecipesList_ === 'function') {
              window.renderRecipesList_();
            }
            if (!silent && typeof logMsg === 'function') {
              logMsg(`Синхронизировано рецептов из таблицы: ${normalized.length}.`);
            }
          }
        } catch (err) {
          if (!silent && typeof logMsg === 'function') {
            logMsg('Не удалось загрузить рецепты из таблицы: ' + (err && err.message ? err.message : err));
          }
        }
      };

      let pendingDeleteRecipe = null;
      let deleteHoldRafId = null;
      let deleteHoldStartTime = 0;
      let deleteHoldCompleted = false;
      const DELETE_HOLD_MS = 3000;

      function resetDeleteHoldUi_() {
        deleteHoldCompleted = false;
        deleteHoldStartTime = 0;
        if (deleteHoldRafId) {
          cancelAnimationFrame(deleteHoldRafId);
          deleteHoldRafId = null;
        }
        const prog = document.getElementById('deleteRecipeHoldProgress');
        const lbl = document.getElementById('deleteRecipeHoldLabel');
        if (prog) prog.style.width = '0%';
        if (lbl) lbl.textContent = 'ОК (удерживайте 3 сек)';
      }

      function openDeleteRecipeModal_(recipe) {
        pendingDeleteRecipe = recipe;
        resetDeleteHoldUi_();
        const titleEl = document.getElementById('deleteRecipeTitleLabel');
        if (titleEl) titleEl.textContent = `«${recipe.title}»`;
        const modal = document.getElementById('deleteRecipeModal');
        if (modal) {
          modal.style.display = '';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('deleteRecipeModal');
      }

      function closeDeleteRecipeModal_() {
        resetDeleteHoldUi_();
        pendingDeleteRecipe = null;
        const modal = document.getElementById('deleteRecipeModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.zIndex = '';
          modal.style.display = 'none';
        }
      }

      async function executeDeleteRecipe_(recipe) {
        if (!recipe) return;
        const list = loadRecipes_().filter((item) => {
          if (recipe.id && String(item.id) === String(recipe.id)) return false;
          if (recipe.title && String(item.title || '').trim().toLowerCase() === String(recipe.title || '').trim().toLowerCase()) return false;
          return true;
        });
        saveRecipes_(list);
        closeDeleteRecipeModal_();
        window.renderRecipesList_();

        if (typeof isLoggedIn === 'function' && isLoggedIn() && typeof callApi === 'function') {
          try {
            await callApi('deleteRecipe', { recipe: { title: recipe.title, row: recipe.row } });
            if (typeof logMsg === 'function') {
              logMsg(`Рецепт «${recipe.title}» удалён из таблицы и кэша.`);
            }
          } catch (err) {
            if (typeof logMsg === 'function') {
              logMsg(`Рецепт «${recipe.title}» удалён из кэша, ошибка удаления из таблицы: ${err && err.message ? err.message : err}`);
            }
          }
        } else if (typeof logMsg === 'function') {
          logMsg(`Рецепт «${recipe.title}» удалён из кэша.`);
        }
      }

      function stepDeleteHold_(now) {
        if (!deleteHoldStartTime || deleteHoldCompleted) return;
        const elapsed = now - deleteHoldStartTime;
        const ratio = Math.min(1, Math.max(0, elapsed / DELETE_HOLD_MS));
        const remainingSec = Math.max(1, Math.ceil((DELETE_HOLD_MS - elapsed) / 1000));
        const prog = document.getElementById('deleteRecipeHoldProgress');
        const lbl = document.getElementById('deleteRecipeHoldLabel');
        if (prog) prog.style.width = `${(ratio * 100).toFixed(1)}%`;
        if (lbl) {
          lbl.textContent = ratio >= 1 ? 'Удаление...' : `Удерживайте: ${remainingSec} сек`;
        }
        if (ratio >= 1) {
          deleteHoldCompleted = true;
          const targetRecipe = pendingDeleteRecipe;
          resetDeleteHoldUi_();
          executeDeleteRecipe_(targetRecipe);
          return;
        }
        deleteHoldRafId = requestAnimationFrame(stepDeleteHold_);
      }

      const holdBtn = document.getElementById('btnConfirmDeleteRecipeHold');
      if (holdBtn) {
        const startHold = (e) => {
          if (!pendingDeleteRecipe) return;
          e.preventDefault();
          if (deleteHoldRafId) cancelAnimationFrame(deleteHoldRafId);
          deleteHoldCompleted = false;
          deleteHoldStartTime = performance.now();
          stepDeleteHold_(deleteHoldStartTime);
        };
        const cancelHold = () => {
          if (!deleteHoldCompleted) resetDeleteHoldUi_();
        };
        holdBtn.addEventListener('pointerdown', startHold);
        holdBtn.addEventListener('pointerup', cancelHold);
        holdBtn.addEventListener('pointerleave', cancelHold);
        holdBtn.addEventListener('pointercancel', cancelHold);
      }

      document.addEventListener('click', (e) => {
        const target = e && e.target ? e.target : null;
        if (!target) return;
        const delBtn = target.closest('[data-delete-recipe-id]');
        if (delBtn) {
          e.preventDefault();
          const id = delBtn.getAttribute('data-delete-recipe-id');
          const found = loadRecipes_().find((item) => String(item.id) === String(id));
          if (found) openDeleteRecipeModal_(found);
          return;
        }
        if (
          target.closest('#btnCancelDeleteRecipeModal') ||
          target.closest('#btnCloseDeleteRecipeModal') ||
          target.closest('[data-close-modal="deleteRecipeModal"]')
        ) {
          e.preventDefault();
          closeDeleteRecipeModal_();
        }
      });

      const delModalEl = document.getElementById('deleteRecipeModal');
      if (delModalEl) {
        delModalEl.addEventListener('click', (e) => {
          if (e.target === delModalEl) closeDeleteRecipeModal_();
        });
      }

      let dietCursorStart = null;
      let dietCursorEnd = null;
      let selectedInsertRecipeId = null;

      function captureDietCursor_() {
        const ta = document.getElementById('dietText');
        if (!ta) return;
        dietCursorStart = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
        dietCursorEnd = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
      }

      const multiInsertRecipesState_ = new Map();

      function fmtCommaMulti_(n) {
        const v = Math.round((Number(n) || 0) * 10) / 10;
        return (Number.isInteger(v) ? String(v) : String(v)).replace('.', ',');
      }

      function formatRecipeLiveKbju_(r, grams) {
        if (!r || !Number.isFinite(grams) || grams <= 0) return '';
        const f = grams / 100;
        return `${fmtCommaMulti_((Number(r.kcal) || 0) * f)} кКал / Б ${fmtCommaMulti_((Number(r.protein) || 0) * f)} / Ж ${fmtCommaMulti_((Number(r.fat) || 0) * f)} / У ${fmtCommaMulti_((Number(r.carbs) || 0) * f)}`;
      }

      function renderInsertRecipeList_() {
        const listEl = document.getElementById('insertRecipeList');
        if (!listEl) return;
        const recipes = loadRecipes_();
        if (!recipes.length) {
          selectedInsertRecipeId = null;
          multiInsertRecipesState_.clear();
          listEl.innerHTML = '<div class="meta-line" style="padding: 10px; text-align: center;">Список рецептов пуст. Сначала добавьте рецепт на вкладке «Рецепты».</div>';
          return;
        }
        recipes.forEach((r) => {
          const key = String(r.id);
          if (!multiInsertRecipesState_.has(key)) {
            multiInsertRecipesState_.set(key, { selected: false, grams: '' });
          }
        });
        listEl.innerHTML = recipes.map((r) => {
          const key = String(r.id);
          const st = multiInsertRecipesState_.get(key) || { selected: false, grams: '' };
          const meta = `на 100 г: ${fmtNum_(r.kcal)} ккал · Б ${fmtNum_(r.protein)} · Ж ${fmtNum_(r.fat)} · У ${fmtNum_(r.carbs)}`;
          const gVal = String(st.grams ?? '').trim();
          const gNum = gVal === '' ? NaN : Number(gVal.replace(',', '.'));
          const live = formatRecipeLiveKbju_(r, gNum);
          return (
            `<div class="pick-recipe-card" data-recipe-card-id="${esc_(key)}" style="display:flex;flex-direction:column;gap:6px;">` +
              `<button type="button" class="pick-recipe-item${st.selected ? ' is-selected' : ''}" data-pick-recipe-id="${esc_(key)}">` +
                `<span style="font-weight: 700; font-size: 0.92rem;">${esc_(r.title)}</span>` +
                `<span class="meta-line" style="font-size: 0.78rem;">${esc_(meta)}</span>` +
              `</button>` +
              `<div class="insert-recipe-grams-row">` +
                `<input type="number" min="1" step="1" inputmode="numeric" data-recipe-grams-id="${esc_(key)}" value="${esc_(gVal)}" placeholder="г" style="width:84px;min-width:64px;background:transparent;border:none;color:var(--text);font-weight:700;font-size:0.92rem;outline:none;" />` +
                `<span class="insert-recipe-live-kbju" data-recipe-live-id="${esc_(key)}">${esc_(live)}</span>` +
              `</div>` +
            `</div>`
          );
        }).join('');
      }

      function openInsertRecipeModal_() {
        const ta = document.getElementById('dietText');
        if (!ta || ta.readOnly || ta.disabled) {
          if (typeof logMsg === 'function') {
            logMsg('Поле рациона заблокировано. Нажмите «Изменить», чтобы добавить блюдо из рецептов.');
          }
          return;
        }
        captureDietCursor_();
        const errEl = document.getElementById('insertRecipeError');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.add('hidden');
        }
        const gramsEl = document.getElementById('insertRecipeGramsInput');
        if (gramsEl && !gramsEl.value) gramsEl.value = '100';
        selectedInsertRecipeId = null;
        multiInsertRecipesState_.clear();
        renderInsertRecipeList_();
        const modal = document.getElementById('insertRecipeModal');
        if (modal) {
          modal.style.display = '';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('insertRecipeModal');
      }

      document.addEventListener('input', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t || !t.matches('input[data-recipe-grams-id]')) return;
        const key = String(t.getAttribute('data-recipe-grams-id') || '');
        const raw = String(t.value || '').replace(',', '.').trim();
        const grams = raw === '' ? NaN : Number(raw);
        const hasValidGrams = Number.isFinite(grams) && grams > 0;
        const st = multiInsertRecipesState_.get(key) || { selected: false, grams: '' };
        st.grams = raw;
        st.selected = hasValidGrams;
        multiInsertRecipesState_.set(key, st);
        const btn = document.querySelector(`#insertRecipeList .pick-recipe-item[data-pick-recipe-id="${key}"]`);
        if (btn) btn.classList.toggle('is-selected', hasValidGrams);
        const liveEl = document.querySelector(`#insertRecipeList [data-recipe-live-id="${key}"]`);
        if (liveEl) {
          const r = loadRecipes_().find((x) => String(x.id) === key);
          liveEl.textContent = formatRecipeLiveKbju_(r, grams);
        }
      });

            function closeInsertRecipeModal_() {
        const modal = document.getElementById('insertRecipeModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.zIndex = '';
          modal.style.display = 'none';
        }
      }

      document.addEventListener('click', (e) => {
        const target = e && e.target ? e.target : null;
        if (!target) return;

        if (target.closest('#btnInsertFromRecipes')) {
          e.preventDefault();
          openInsertRecipeModal_();
          return;
        }

        const pickBtn = target.closest('[data-pick-recipe-id]');
        if (pickBtn) {
          e.preventDefault();
          const key = String(pickBtn.getAttribute('data-pick-recipe-id') || '');
          const st = multiInsertRecipesState_.get(key) || { selected: false, grams: '' };
          const gRaw = String(st.grams ?? '').replace(',', '.').trim();
          const grams = gRaw === '' ? NaN : Number(gRaw);
          const hasValidGrams = Number.isFinite(grams) && grams > 0;
          if (!hasValidGrams) {
            st.selected = false;
            multiInsertRecipesState_.set(key, st);
            pickBtn.classList.remove('is-selected');
            const gramsInp = document.querySelector(`#insertRecipeList input[data-recipe-grams-id="${key}"]`);
            if (gramsInp) gramsInp.focus();
            return;
          }
          st.selected = !st.selected;
          multiInsertRecipesState_.set(key, st);
          selectedInsertRecipeId = st.selected ? key : selectedInsertRecipeId;
          pickBtn.classList.toggle('is-selected', st.selected);
          return;
        }

        if (target.closest('#btnCancelInsertRecipeModal') || target.closest('[data-close-modal="insertRecipeModal"]')) {
          e.preventDefault();
          closeInsertRecipeModal_();
          return;
        }

        if (target.closest('#btnConfirmInsertRecipeModal')) {
          e.preventDefault();
          const errEl = document.getElementById('insertRecipeError');
          const recipes = loadRecipes_();
          const selectedItems = [];
          recipes.forEach((r) => {
            const key = String(r.id);
            const st = multiInsertRecipesState_.get(key);
            if (!st || !st.selected) return;
            const gRaw = String(st.grams || '').replace(',', '.').trim();
            const grams = Number(gRaw);
            selectedItems.push({ recipe: r, grams });
          });

          if (!selectedItems.length) {
            if (errEl) {
              errEl.textContent = 'Выберите хотя бы один рецепт из списка.';
              errEl.classList.remove('hidden');
            }
            return;
          }
          const badItem = selectedItems.find((it) => !Number.isFinite(it.grams) || it.grams <= 0);
          if (badItem) {
            if (errEl) {
              errEl.textContent = `Укажите корректное количество граммов для «${badItem.recipe.title}».`;
              errEl.classList.remove('hidden');
            }
            return;
          }

          const fmtComma_ = (n) => {
            const v = Math.round(n * 10) / 10;
            return (Number.isInteger(v) ? String(v) : String(v)).replace('.', ',');
          };
          const insertText = selectedItems.map(({ recipe, grams }) => {
            const factor = grams / 100;
            const kVal = fmtComma_((Number(recipe.kcal) || 0) * factor);
            const pVal = fmtComma_((Number(recipe.protein) || 0) * factor);
            const fVal = fmtComma_((Number(recipe.fat) || 0) * factor);
            const cVal = fmtComma_((Number(recipe.carbs) || 0) * factor);
            return `${recipe.title} — ${fmtNum_(grams)} г (КБЖУ ${kVal}/${pVal}/${fVal}/${cVal})`;
          }).join('\n');
          const ta = document.getElementById('dietText');
          if (!ta || ta.readOnly || ta.disabled) {
            if (errEl) {
              errEl.textContent = 'Поле рациона заблокировано для редактирования.';
              errEl.classList.remove('hidden');
            }
            return;
          }
          if (ta) {
            const val = ta.value || '';
            const start = (typeof dietCursorStart === 'number') ? Math.max(0, Math.min(val.length, dietCursorStart)) : val.length;
            const end = (typeof dietCursorEnd === 'number') ? Math.max(start, Math.min(val.length, dietCursorEnd)) : val.length;
            ta.value = val.slice(0, start) + insertText + val.slice(end);
            const nextPos = start + insertText.length;
            ta.focus();
            if (typeof ta.setSelectionRange === 'function') {
              ta.setSelectionRange(nextPos, nextPos);
            }
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (typeof saveDietTextForDate === 'function') {
            saveDietTextForDate();
          }
          closeInsertRecipeModal_();
          if (typeof logMsg === 'function') {
            logMsg(`Добавлено из рецептов: ${insertText}.`);
          }
        }
      });

      const insertModalEl = document.getElementById('insertRecipeModal');
      if (insertModalEl) {
        insertModalEl.addEventListener('click', (e) => {
          if (e.target === insertModalEl) closeInsertRecipeModal_();
        });
      }

      window.renderRecipesList_();
    })();

(function syncRecipesBtnWithDietLock_() {
      function updateBtn_() {
        const ta = document.getElementById('dietText');
        if (!ta) return;
        const locked = Boolean(ta.readOnly || ta.disabled);
        const btn = document.getElementById('btnInsertFromRecipes');
        if (btn) {
          btn.classList.toggle('hidden', locked);
          btn.disabled = locked;
        }
        const calcBtn = document.getElementById('btnCalculateDietKbju');
        if (calcBtn) {
          calcBtn.classList.toggle('hidden', locked);
          calcBtn.disabled = locked;
        }
      }
      updateBtn_();
      document.addEventListener('click', (e) => {
        if (e && e.target && e.target.closest('#btnEditDiet, #btnCancelEditDiet, #btnSaveDiet, [data-diet-subtab]')) {
          setTimeout(updateBtn_, 0);
        }
      });
    })();

(function initRecipeLiveKbjuAndHighlight_() {
      const STORAGE_KEYS = ['workout_pwa_recipes_v1', 'workout_pwa_recipes', 'recipes_v1'];

      function parseNum_(v) {
        if (v === null || v === undefined) return 0;
        const n = Number(String(v).replace(/\s+/g, '').replace(',', '.'));
        return Number.isFinite(n) ? n : 0;
      }

      function loadRecipesAny_() {
        for (const k of STORAGE_KEYS) {
          try {
            const raw = localStorage.getItem(k);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.recipes) ? parsed.recipes : null);
            if (arr && arr.length) {
              return arr.map((r, i) => ({
                id: r.id || r.row || ('rec_' + i),
                title: String(r.title || r.name || '').trim(),
                kcal: parseNum_(r.kcal !== undefined ? r.kcal : r['кКал']),
                protein: parseNum_(r.protein !== undefined ? r.protein : r['Белки']),
                fat: parseNum_(r.fat !== undefined ? r.fat : r['Жиры']),
                carbs: parseNum_(r.carbs !== undefined ? r.carbs : r['Углеводы'])
              }));
            }
          } catch (_) {}
        }
        // Fallback: parse from #insertRecipeList DOM items if present
        const items = Array.from(document.querySelectorAll('#insertRecipeList [data-pick-recipe-id]'));
        if (items.length) {
          return items.map((el) => {
            const id = el.getAttribute('data-pick-recipe-id');
            const txt = el.textContent || '';
            const title = (el.querySelector('span')?.textContent || '').trim();
            const m = txt.match(/([\d.,]+)\s*ккал.*?Б\s*([\d.,]+).*?Ж\s*([\d.,]+).*?У\s*([\d.,]+)/i);
            return {
              id,
              title,
              kcal: m ? parseNum_(m[1]) : 0,
              protein: m ? parseNum_(m[2]) : 0,
              fat: m ? parseNum_(m[3]) : 0,
              carbs: m ? parseNum_(m[4]) : 0
            };
          });
        }
        return [];
      }

      function fmtComma_(n) {
        const v = Math.round((Number(n) || 0) * 10) / 10;
        return String(v).replace('.', ',');
      }

      function escHtml_(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }

      function getSelectedRecipe_() {
        const recipes = loadRecipesAny_();
        if (!recipes.length) return null;
        const selectedBtn = document.querySelector('#insertRecipeList .pick-recipe-item.is-selected')
          || document.querySelector('#insertRecipeList [data-pick-recipe-id].active')
          || document.querySelector('#insertRecipeList [data-pick-recipe-id]');
        const recId = selectedBtn ? selectedBtn.getAttribute('data-pick-recipe-id') : null;
        if (recId) {
          const found = recipes.find(r => String(r.id) === String(recId));
          if (found) return found;
        }
        if (selectedBtn) {
          const title = (selectedBtn.querySelector('span')?.textContent || '').trim().toLowerCase();
          const byTitle = recipes.find(r => r.title.toLowerCase() === title);
          if (byTitle) return byTitle;
        }
        return recipes[0];
      }

      function updateLiveKbju_() {
        const out = document.getElementById('insertRecipeLiveKbju');
        const gramsEl = document.getElementById('insertRecipeGramsInput');
        if (!out || !gramsEl) return;
        const chosen = getSelectedRecipe_();
        const grams = parseNum_(gramsEl.value);
        if (!chosen || !Number.isFinite(grams) || grams <= 0) {
          out.textContent = '';
          return;
        }
        const f = grams / 100;
        out.textContent = `${fmtComma_(chosen.kcal * f)} кКал / Б ${fmtComma_(chosen.protein * f)} / Ж ${fmtComma_(chosen.fat * f)} / У ${fmtComma_(chosen.carbs * f)}`;
      }

      let _dietHlRafId = 0;
      function syncDietHighlight_() {
        if (_dietHlRafId) return;
        _dietHlRafId = requestAnimationFrame(() => {
          _dietHlRafId = 0;
          syncDietHighlightNow_();
        });
      }
      function syncDietHighlightNow_() {
        const ta = document.getElementById('dietText');
        const hl = document.getElementById('dietTextHighlight');
        if (!ta || !hl) return;

        const cs = window.getComputedStyle(ta);
        hl.style.fontFamily = cs.fontFamily;
        hl.style.fontSize = cs.fontSize;
        hl.style.fontWeight = cs.fontWeight;
        hl.style.lineHeight = cs.lineHeight;
        hl.style.letterSpacing = cs.letterSpacing;
        hl.style.paddingTop = cs.paddingTop;
        hl.style.paddingRight = cs.paddingRight;
        hl.style.paddingBottom = cs.paddingBottom;
        hl.style.paddingLeft = cs.paddingLeft;
        hl.style.borderRadius = cs.borderRadius;
        hl.style.width = ta.clientWidth + 'px';
        hl.style.height = ta.clientHeight + 'px';
        hl.style.backgroundColor = cs.backgroundColor;

        const text = ta.value || '';
        const tagRegex = /(\(КБЖУ\s+[\d.,]+\s*\/\s*[\d.,]+\s*\/\s*[\d.,]+\s*\/\s*[\d.,]+\))/gi;
        if (!tagRegex.test(text)) {
          ta.classList.remove('has-recipe-hl');
          hl.style.display = 'none';
          hl.innerHTML = '';
          return;
        }
        ta.classList.add('has-recipe-hl');
        hl.style.display = 'block';
        const highlighted = escHtml_(text).replace(
          /^([^\n]*?)(\s*\(КБЖУ\s+[\d.,]+\s*\/\s*[\d.,]+\s*\/\s*[\d.,]+\s*\/\s*[\d.,]+\))/gim,
          (match, head, tag) => {
            const m = head.match(/^(.*?)(—\s*[\d.,]+\s*г\s*)$/i);
            if (m) {
              return `<span class="diet-recipe-title-hl">${m[1]}</span>${m[2]}<span class="diet-recipe-kbju-hl">${tag}</span>`;
            }
            const escHl_ = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            return `<span class="diet-recipe-title-hl">${escHl_(head)}</span><span class="diet-recipe-kbju-hl">${escHl_(tag)}</span>`;
          }
        );
        hl.innerHTML = highlighted + (text.endsWith('\n') ? ' ' : '');
        hl.scrollTop = ta.scrollTop;
        hl.scrollLeft = ta.scrollLeft;
      }

      document.addEventListener('input', (e) => {
        if (!e || !e.target) return;
        if (e.target.id === 'insertRecipeGramsInput') updateLiveKbju_();
        if (e.target.id === 'dietText') syncDietHighlight_();
      });

      document.addEventListener('change', (e) => {
        if (!e || !e.target) return;
        if (e.target.id === 'insertRecipeGramsInput') updateLiveKbju_();
        if (e.target.id === 'dietText') syncDietHighlight_();
      });

      document.addEventListener('click', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.closest('#btnInsertFromRecipes') || t.closest('[data-pick-recipe-id]')) {
          updateLiveKbju_();
          setTimeout(updateLiveKbju_, 0);
          setTimeout(updateLiveKbju_, 60);
        }
        if (t.closest('#btnConfirmInsertRecipeModal') || t.closest('[data-diet-subtab]') || t.closest('#btnEditDiet') || t.closest('#btnCancelEditDiet') || t.closest('#btnSaveDiet') || t.closest('#btnReloadDiet')) {
          setTimeout(syncDietHighlight_, 30);
          setTimeout(syncDietHighlight_, 250);
        }
      });

      const listEl = document.getElementById('insertRecipeList');
      if (listEl && typeof MutationObserver === 'function') {
        new MutationObserver(() => {
          updateLiveKbju_();
        }).observe(listEl, { childList: true, subtree: false });
      }

      const ta = document.getElementById('dietText');
      if (ta) {
        ta.addEventListener('scroll', () => {
          const hl = document.getElementById('dietTextHighlight');
          if (hl) {
            hl.scrollTop = ta.scrollTop;
            hl.scrollLeft = ta.scrollLeft;
          }
        });
        if (typeof ResizeObserver === 'function') {
          new ResizeObserver(syncDietHighlight_).observe(ta);
        }
      }

      updateLiveKbju_();
      syncDietHighlight_();
      let dietHlTimer = null;
      const scheduleDietHighlight_ = () => {
        if (dietHlTimer) clearTimeout(dietHlTimer);
        dietHlTimer = setTimeout(syncDietHighlight_, 180);
      };
      if (ta) {
        ta.addEventListener('input', scheduleDietHighlight_);
        ta.addEventListener('change', scheduleDietHighlight_);
      }
    })();

(function initHybridDietKbju_() {
      const TAG_RE = /^([^\n]*?)\s*\(КБЖУ\s+([\d.,]+)\s*\/\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*\/\s*([\d.,]+)\)\s*$/i;

      function parseNum_(v) {
        if (v === null || v === undefined) return 0;
        const n = Number(String(v).replace(/\s+/g, '').replace(',', '.'));
        return Number.isFinite(n) ? n : 0;
      }

      window.splitDietTextForHybridCalc_ = function splitDietTextForHybridCalc_(rawText) {
        const text = String(rawText || '');
        const lines = text.split(/\r?\n/);
        const recipesTotal = { kcal: 0, protein: 0, fat: 0, carbs: 0, count: 0, items: [] };
        const freeLines = [];

        for (const line of lines) {
          const m = line.match(TAG_RE);
          if (m) {
            const label = String(m[1] || '').trim();
            const kcal = parseNum_(m[2]);
            const protein = parseNum_(m[3]);
            const fat = parseNum_(m[4]);
            const carbs = parseNum_(m[5]);
            recipesTotal.kcal += kcal;
            recipesTotal.protein += protein;
            recipesTotal.fat += fat;
            recipesTotal.carbs += carbs;
            recipesTotal.count += 1;
            recipesTotal.items.push({ label, kcal, protein, fat, carbs });
          } else {
            freeLines.push(line);
          }
        }

        const freeText = freeLines
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        return {
          recipesTotal,
          freeText,
          hasFreeText: freeText.length > 0
        };
      };
    })();

(function initMeasurementAutoFallback_() {
      const MAP = [
        { id: 'measHeight', key: 'Рост' },
        { id: 'measWeight', key: 'вес' },
        { id: 'measWaist', key: 'обхват талии по пупку' },
        { id: 'measChest', key: 'обхват груди' },
        { id: 'measThigh', key: 'обхват бедра' },
        { id: 'measHips', key: 'обхват таза' },
        { id: 'measNeck', key: 'обхват шеи' },
        { id: 'measBicep', key: 'обхват плеча (бицепс)' },
        { id: 'measFoldAbdomen', key: 'складка на животе' },
        { id: 'measFoldSuprailiac', key: 'складка на подвздошной' },
        { id: 'measFoldChest', key: 'складка на груди' },
        { id: 'measFoldThigh', key: 'складка на бедре' },
        { id: 'measFoldTricep', key: 'складка на трицепсе' }
      ];

      function fillEmptyFromLast_() {
        if (typeof getLastMeasuredValuesMap_ !== 'function') return;
        const lastMap = getLastMeasuredValuesMap_();
        let changed = false;
        for (const item of MAP) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          if (String(el.value || '').trim() !== '') continue;
          const v = lastMap[item.key];
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            el.value = String(v);
            if (typeof setMeasurementAutoStyle === 'function') setMeasurementAutoStyle(el, true);
            changed = true;
          }
        }
        if (changed && typeof updateEstimatedBodyFatDisplay === 'function') {
          updateEstimatedBodyFatDisplay();
        }
      }

      document.addEventListener('click', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.closest('[data-tab="measurements"], [data-meas-subtab="new"], #btnReloadMeasurements')) {
          setTimeout(fillEmptyFromLast_, 120);
          setTimeout(fillEmptyFromLast_, 600);
          setTimeout(() => {
            if (typeof getSheetBodyFatForSelectedDate === 'function') {
              const p = getSheetBodyFatForSelectedDate();
              if (p !== null && Number.isFinite(p)) sheetBodyFatPercentValue = p;
            }
            if (typeof updateEstimatedBodyFatDisplay === 'function') {
              updateEstimatedBodyFatDisplay();
            }
          }, 160);
        }
        if (t.closest('#btnConfirmSaveMeasurementModal')) {
          e.preventDefault();
          if (typeof resolveSaveMeasurementConfirm_ === 'function') resolveSaveMeasurementConfirm_(true);
        }
        if (t.closest('#btnCancelSaveMeasurementModal, [data-close-modal="saveMeasurementConfirmModal"]')) {
          e.preventDefault();
          if (typeof resolveSaveMeasurementConfirm_ === 'function') resolveSaveMeasurementConfirm_(false);
        }
      });

      const modalEl = document.getElementById('saveMeasurementConfirmModal');
      if (modalEl) {
        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl && typeof resolveSaveMeasurementConfirm_ === 'function') {
            resolveSaveMeasurementConfirm_(false);
          }
        });
      }

      function normNumStr_(v) {
        if (v === undefined || v === null) return '';
        return String(v).trim().replace(',', '.');
      }

      function markMissingComparedToRow_(row) {
        if (!row || typeof row !== 'object') return;
        for (const item of MAP) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          const rawRowVal = normNumStr_(row[item.key]);
          const curVal = normNumStr_(el.value);
          if (rawRowVal === '' && curVal !== '') {
            if (typeof setMeasurementAutoStyle === 'function') setMeasurementAutoStyle(el, true);
          } else if (rawRowVal !== '' && curVal === rawRowVal) {
            if (typeof setMeasurementAutoStyle === 'function') setMeasurementAutoStyle(el, false);
          }
        }
      }

      function syncAutoStylesForCurrentDate_() {
        const dateEl = document.getElementById('measDate');
        const rows = (() => {
          if (Array.isArray(window.measurementsHistoryRows)) return window.measurementsHistoryRows;
          try {
            if (typeof measurementsHistoryRows !== 'undefined' && Array.isArray(measurementsHistoryRows)) return measurementsHistoryRows;
          } catch (_) {}
          return [];
        })();
        if (!dateEl || !Array.isArray(rows) || !rows.length) return;
        const dStr = String(dateEl.value || '').trim();
        const found = rows.find(r => String((r && (r['дата'] || r.date)) || '').trim() === dStr);
        if (found) {
          markMissingComparedToRow_(found);
        }
      }

      document.addEventListener('click', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.closest('#btnEditCompletedMeasurement, #btnCancelEditCompletedMeasurement, #btnSaveMeasurement')) {
          setTimeout(syncAutoStylesForCurrentDate_, 120);
          setTimeout(syncAutoStylesForCurrentDate_, 550);
        }
      });

      document.addEventListener('input', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t || !t.id) return;
        if (MAP.some(m => m.id === t.id)) {
          if (typeof setMeasurementAutoStyle === 'function') setMeasurementAutoStyle(t, false);
        }
      });

      setTimeout(fillEmptyFromLast_, 350);
      setTimeout(syncAutoStylesForCurrentDate_, 500);
    })();

(function initMeasFieldScheduleModal_() {
      const SCHED_STORAGE_KEY = 'workout_pwa_meas_field_schedules_v1';
      let currentKey = null;
      let selectedDays = new Set([1, 2, 3, 4, 5, 6, 0]);

      function loadSchedules_() {
        try {
          const raw = localStorage.getItem(SCHED_STORAGE_KEY);
          const parsed = raw ? JSON.parse(raw) : {};
          return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (_) {
          return {};
        }
      }

      function saveSchedules_(map) {
        try {
          localStorage.setItem(SCHED_STORAGE_KEY, JSON.stringify(map || {}));
        } catch (_) {}
      }

      function syncDayButtonsUi_() {
        document.querySelectorAll('#measSchedDaysRow [data-sched-day]').forEach(btn => {
          const d = Number(btn.getAttribute('data-sched-day'));
          const active = selectedDays.has(d);
          btn.classList.toggle('primary', active);
          btn.classList.toggle('secondary', !active);
        });
      }

      function closeScheduleModal_() {
        const modal = document.getElementById('measFieldScheduleModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.zIndex = '';
          modal.style.display = 'none';
        }
        currentKey = null;
      }

      function parseMonthDaysList_(raw) {
        const parts = String(raw || '').split(/[,;\s]+/);
        const seen = new Set();
        parts.forEach((p) => {
          const n = parseInt(p, 10);
          if (Number.isFinite(n) && n >= 1 && n <= 31) seen.add(n);
        });
        return Array.from(seen).sort((a, b) => a - b);
      }

      function syncMeasSchedWhenUi_() {
        const modeEl = document.getElementById('measSchedWhenMode');
        const mode = modeEl ? modeEl.value : 'every_day';
        const periodWrap = document.getElementById('measSchedPeriodWrap');
        const monthDayWrap = document.getElementById('measSchedMonthDayWrap');
        const lastDayNote = document.getElementById('measSchedLastDayNote');
        const weekdaysWrap = document.getElementById('measSchedWeekdaysWrap');
        const everyDayNote = document.getElementById('measSchedEveryDayNote');
        if (periodWrap) periodWrap.classList.toggle('hidden', mode !== 'period_days');
        if (monthDayWrap) monthDayWrap.classList.toggle('hidden', mode !== 'month_day');
        if (lastDayNote) lastDayNote.classList.toggle('hidden', mode !== 'last_day_of_month');
        if (weekdaysWrap) weekdaysWrap.classList.toggle('hidden', mode !== 'weekdays');
        if (everyDayNote) everyDayNote.classList.toggle('hidden', mode !== 'every_day');
      }

      function openMeasFieldScheduleModal_(fieldKey, fieldLabel) {
        currentKey = String(fieldKey || '');
        const all = loadSchedules_();
        const cfg = all[currentKey] || {};
        const titleEl = document.getElementById('measFieldScheduleTitle');
        if (titleEl) titleEl.textContent = `Настройка замера: ${fieldLabel || currentKey}`;

        const daysArr = Array.isArray(cfg.daysOfWeek) ? cfg.daysOfWeek.map(Number) : [1, 2, 3, 4, 5, 6, 0];
        selectedDays = new Set(daysArr);
        syncDayButtonsUi_();

        const periodEl = document.getElementById('measSchedPeriodDays');
        const periodVal = Math.max(1, Number(cfg.periodDays) || 1);
        if (periodEl) periodEl.value = String(periodVal);

        const monthDayEl = document.getElementById('measSchedMonthDay');
        const monthDaysArr = Array.isArray(cfg.monthDays) && cfg.monthDays.length
          ? parseMonthDaysList_(cfg.monthDays.join(','))
          : parseMonthDaysList_(cfg.monthDay || '1');
        const finalMonthDays = monthDaysArr.length ? monthDaysArr : [1];
        if (monthDayEl) monthDayEl.value = finalMonthDays.join(', ');

        const whenEl = document.getElementById('measSchedWhenMode');
        let whenMode = cfg.whenMode;
        if (!whenMode) {
          if (periodVal > 1) whenMode = 'period_days';
          else if (selectedDays.size > 0 && selectedDays.size < 7) whenMode = 'weekdays';
          else whenMode = 'every_day';
        }
        if (whenEl) whenEl.value = whenMode;
        syncMeasSchedWhenUi_();

        const missingEl = document.getElementById('measSchedMissingMode');
        let missingMode = cfg.missingMode;
        if (!missingMode) {
          if (cfg.followTrend) missingMode = 'trend';
          else if (cfg.fillPrev === false) missingMode = 'empty';
          else missingMode = 'prev';
        }
        if (missingEl) missingEl.value = missingMode;

        const modal = document.getElementById('measFieldScheduleModal');
        if (modal) {
          modal.style.zIndex = '2500';
          modal.style.display = 'flex';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('measFieldScheduleModal');
        if (modal) {
          modal.style.zIndex = '2500';
          modal.style.display = 'flex';
          modal.classList.remove('hidden');
        }
      };
      window.openMeasFieldScheduleModal_ = openMeasFieldScheduleModal_;

      document.addEventListener('change', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.id === 'measSchedWhenMode') {
          syncMeasSchedWhenUi_();
        } else if (t.id === 'measDate' || t.id === 'measDatePicker') {
          if (typeof applyMeasurementVisibleFields === 'function') applyMeasurementVisibleFields();
        }
      });
      document.addEventListener('input', (e) => {
        const t = e && e.target ? e.target : null;
        if (t && t.id === 'measDate') {
          if (typeof applyMeasurementVisibleFields === 'function') applyMeasurementVisibleFields();
        }
      });

      document.addEventListener('click', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;

        const dayBtn = t.closest('#measSchedDaysRow [data-sched-day]');
        if (dayBtn) {
          e.preventDefault();
          const d = Number(dayBtn.getAttribute('data-sched-day'));
          if (selectedDays.has(d)) selectedDays.delete(d);
          else selectedDays.add(d);
          syncDayButtonsUi_();
          return;
        }

        if (t.closest('#btnCancelMeasFieldSchedule')) {
          e.preventDefault();
          closeScheduleModal_();
          return;
        }

        if (t.closest('#btnSaveMeasFieldSchedule')) {
          e.preventDefault();
          if (!currentKey) return;
          const whenEl = document.getElementById('measSchedWhenMode');
          const periodEl = document.getElementById('measSchedPeriodDays');
          const monthDayEl = document.getElementById('measSchedMonthDay');
          const missingEl = document.getElementById('measSchedMissingMode');

          const whenMode = whenEl ? whenEl.value : 'every_day';
          const missingMode = missingEl ? missingEl.value : 'prev';
          const periodDays = Math.max(1, parseInt(periodEl && periodEl.value ? periodEl.value : '1', 10) || 1);
          const parsedMonthDays = parseMonthDaysList_(monthDayEl ? monthDayEl.value : '1');
          const monthDays = parsedMonthDays.length ? parsedMonthDays : [1];
          const monthDay = monthDays[0];

          const all = loadSchedules_();
          all[currentKey] = {
            whenMode,
            periodDays: whenMode === 'period_days' ? periodDays : 1,
            monthDay,
            monthDays,
            lastDayOfMonth: whenMode === 'last_day_of_month',
            daysOfWeek: Array.from(selectedDays),
            missingMode,
            fillPrev: missingMode === 'prev',
            followTrend: missingMode === 'trend'
          };
          saveSchedules_(all);
          if (typeof applyMeasurementVisibleFields === 'function') {
            applyMeasurementVisibleFields();
          }
          if (typeof logMsg === 'function') {
            logMsg(`Сохранены настройки расписания для «${currentKey}».`);
          }
          closeScheduleModal_();
        }
      });

      const modalEl = document.getElementById('measFieldScheduleModal');
      if (modalEl) {
        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl) closeScheduleModal_();
        });
      }

      let bulkSelectedDays = new Set([1, 2, 3, 4, 5, 6, 0]);

      function syncBulkDaysUi_() {
        document.querySelectorAll('#measBulkDaysRow [data-bulk-day]').forEach((btn) => {
          const d = Number(btn.getAttribute('data-bulk-day'));
          const active = bulkSelectedDays.has(d);
          btn.classList.toggle('primary', active);
          btn.classList.toggle('secondary', !active);
        });
      }

      function syncBulkWhenUi_() {
        const modeEl = document.getElementById('measBulkWhenMode');
        const mode = modeEl ? modeEl.value : 'every_day';
        const periodWrap = document.getElementById('measBulkPeriodWrap');
        const monthDayWrap = document.getElementById('measBulkMonthDayWrap');
        const lastDayNote = document.getElementById('measBulkLastDayNote');
        const weekdaysWrap = document.getElementById('measBulkWeekdaysWrap');
        const everyDayNote = document.getElementById('measBulkEveryDayNote');
        if (periodWrap) periodWrap.classList.toggle('hidden', mode !== 'period_days');
        if (monthDayWrap) monthDayWrap.classList.toggle('hidden', mode !== 'month_day');
        if (lastDayNote) lastDayNote.classList.toggle('hidden', mode !== 'last_day_of_month');
        if (weekdaysWrap) weekdaysWrap.classList.toggle('hidden', mode !== 'weekdays');
        if (everyDayNote) everyDayNote.classList.toggle('hidden', mode !== 'every_day');
      }

      function renderBulkFieldsChecklist_() {
        const wrap = document.getElementById('measBulkFieldsChecklist');
        if (!wrap) return;
        let fields = [];
        try {
          if (typeof MEAS_FIELDS_CONFIG !== 'undefined' && Array.isArray(MEAS_FIELDS_CONFIG)) {
            fields = MEAS_FIELDS_CONFIG;
          }
        } catch (_) {}
        if (!fields.length && Array.isArray(window.MEAS_FIELDS_CONFIG)) {
          fields = window.MEAS_FIELDS_CONFIG;
        }
        if (!fields.length) {
          fields = [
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
            { key: 'foldTricep', label: 'Складка на трицепсе (мм)' }
          ];
        }
        wrap.innerHTML = '';
        fields.forEach((item) => {
          const row = document.createElement('label');
          row.className = 'user-data-row';
          row.style.cursor = 'pointer';
          row.style.padding = '4px 6px';

          const nameSpan = document.createElement('span');
          nameSpan.className = 'profile-age-value';
          nameSpan.style.height = '34px';
          nameSpan.style.minHeight = '34px';
          nameSpan.style.justifyContent = 'flex-start';
          nameSpan.style.fontSize = '0.88rem';
          nameSpan.textContent = item.label || item.key;

          const cbWrap = document.createElement('span');
          cbWrap.className = 'user-data-toggle';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.setAttribute('data-bulk-field-key', item.key);
          cb.checked = true;
          cbWrap.appendChild(cb);

          row.appendChild(nameSpan);
          row.appendChild(cbWrap);
          wrap.appendChild(row);
        });
      }

      function closeBulkScheduleModal_() {
        const modal = document.getElementById('measBulkScheduleModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.style.zIndex = '';
          modal.style.display = 'none';
        }
      }

      function openBulkScheduleModal_() {
        renderBulkFieldsChecklist_();
        bulkSelectedDays = new Set([1, 2, 3, 4, 5, 6, 0]);
        syncBulkDaysUi_();
        const whenEl = document.getElementById('measBulkWhenMode');
        if (whenEl) whenEl.value = 'every_day';
        const periodEl = document.getElementById('measBulkPeriodDays');
        if (periodEl) periodEl.value = '1';
        const monthDayEl = document.getElementById('measBulkMonthDay');
        if (monthDayEl) monthDayEl.value = '1';
        const missingEl = document.getElementById('measBulkMissingMode');
        if (missingEl) missingEl.value = 'prev';
        syncBulkWhenUi_();

        const modal = document.getElementById('measBulkScheduleModal');
        if (modal) {
          modal.style.zIndex = '2600';
          modal.style.display = 'flex';
          modal.classList.remove('hidden');
        }
        if (typeof openModal === 'function') openModal('measBulkScheduleModal');
        if (modal) {
          modal.style.zIndex = '2600';
          modal.style.display = 'flex';
          modal.classList.remove('hidden');
        }
      }

      document.addEventListener('change', (e) => {
        const t = e && e.target ? e.target : null;
        if (t && t.id === 'measBulkWhenMode') {
          syncBulkWhenUi_();
        }
      });

      document.addEventListener('click', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;

        if (t.closest('#btnBulkMeasSchedule')) {
          e.preventDefault();
          openBulkScheduleModal_();
          return;
        }

        if (t.closest('#btnBulkMeasSelectAll')) {
          e.preventDefault();
          document.querySelectorAll('#measBulkFieldsChecklist input[data-bulk-field-key]').forEach((cb) => {
            cb.checked = true;
          });
          return;
        }

        if (t.closest('#btnBulkMeasClearAll')) {
          e.preventDefault();
          document.querySelectorAll('#measBulkFieldsChecklist input[data-bulk-field-key]').forEach((cb) => {
            cb.checked = false;
          });
          return;
        }

        const bulkDayBtn = t.closest('#measBulkDaysRow [data-bulk-day]');
        if (bulkDayBtn) {
          e.preventDefault();
          const d = Number(bulkDayBtn.getAttribute('data-bulk-day'));
          if (bulkSelectedDays.has(d)) bulkSelectedDays.delete(d);
          else bulkSelectedDays.add(d);
          syncBulkDaysUi_();
          return;
        }

        if (t.closest('#btnCancelMeasBulkSchedule') || t.closest('#btnCloseMeasBulkSchedule')) {
          e.preventDefault();
          closeBulkScheduleModal_();
          return;
        }

        if (t.closest('#btnSaveMeasBulkSchedule')) {
          e.preventDefault();
          const checkedKeys = Array.from(document.querySelectorAll('#measBulkFieldsChecklist input[data-bulk-field-key]:checked'))
            .map((cb) => cb.getAttribute('data-bulk-field-key'))
            .filter(Boolean);
          if (!checkedKeys.length) {
            if (typeof logMsg === 'function') logMsg('Выберите хотя бы один параметр для массовой настройки.');
            return;
          }

          const whenEl = document.getElementById('measBulkWhenMode');
          const periodEl = document.getElementById('measBulkPeriodDays');
          const monthDayEl = document.getElementById('measBulkMonthDay');
          const missingEl = document.getElementById('measBulkMissingMode');

          const whenMode = whenEl ? whenEl.value : 'every_day';
          const missingMode = missingEl ? missingEl.value : 'prev';
          const periodDays = Math.max(1, parseInt(periodEl && periodEl.value ? periodEl.value : '1', 10) || 1);
          const parsedMonthDays = parseMonthDaysList_(monthDayEl ? monthDayEl.value : '1');
          const monthDays = parsedMonthDays.length ? parsedMonthDays : [1];
          const monthDay = monthDays[0];

          const all = loadSchedules_();
          const cfgObj = {
            whenMode,
            periodDays: whenMode === 'period_days' ? periodDays : 1,
            monthDay,
            monthDays,
            lastDayOfMonth: whenMode === 'last_day_of_month',
            daysOfWeek: Array.from(bulkSelectedDays),
            missingMode,
            fillPrev: missingMode === 'prev',
            followTrend: missingMode === 'trend'
          };
          checkedKeys.forEach((k) => {
            all[k] = Object.assign({}, cfgObj);
          });
          saveSchedules_(all);
          if (typeof applyMeasurementVisibleFields === 'function') {
            applyMeasurementVisibleFields();
          }
          if (typeof logMsg === 'function') {
            logMsg(`Применены настройки расписания для выбранных параметров (${checkedKeys.length}).`);
          }
          closeBulkScheduleModal_();
        }
      });

      const bulkModalEl = document.getElementById('measBulkScheduleModal');
      if (bulkModalEl) {
        bulkModalEl.addEventListener('click', (e) => {
          if (e.target === bulkModalEl) closeBulkScheduleModal_();
        });
      }
    })();

(function initUnifiedAppDateSession_() {
      const USER_PICKED_ATTR = 'data-user-picked-date';
      const SESSION_DATE_PREFIX = 'workout_pwa_session_date_v2_371_';
      const PAIRS = [
        { key: 'diet', textId: 'dietDate', pickerId: 'dietDatePicker' },
        { key: 'meas', textId: 'measDate', pickerId: 'measDatePicker' },
        { key: 'workout', textId: 'factDateInput', pickerId: 'factDatePicker' },
        { key: 'dayReport', textId: 'dayReportDate', pickerId: 'dayReportDatePicker' }
      ];

      function getTodayRu_() {
        const d = new Date();
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = String(d.getFullYear());
        return `${dd}.${mm}.${yyyy}`;
      }

      function ruToIso_(ru) {
        const m = String(ru || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (!m) return '';
        return `${m[3]}-${m[2]}-${m[1]}`;
      }

      function isoToRu_(iso) {
        const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return '';
        return `${m[3]}.${m[2]}.${m[1]}`;
      }

      function getSessionDate_(textId) {
        try {
          const val = sessionStorage.getItem(SESSION_DATE_PREFIX + textId);
          if (val && /^\d{2}\.\d{2}\.\d{4}$/.test(val.trim())) return val.trim();
        } catch (_) {}
        return '';
      }

      function setSessionDate_(textId, ru) {
        const s = String(ru || '').trim();
        if (!/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return;
        try { sessionStorage.setItem(SESSION_DATE_PREFIX + textId, s); } catch (_) {}
      }

      function clearAllSessionDates_() {
        for (const pair of PAIRS) {
          try { sessionStorage.removeItem(SESSION_DATE_PREFIX + pair.textId); } catch (_) {}
        }
      }

      function applyDateToPair_(pair, ruDate, userPicked) {
        const inp = document.getElementById(pair.textId);
        const picker = document.getElementById(pair.pickerId);
        const iso = ruToIso_(ruDate);
        if (!inp || !iso) return false;
        const changed = String(inp.value || '').trim() !== ruDate;
        inp.value = ruDate;
        if (picker && picker.value !== iso) picker.value = iso;
        if (userPicked) {
          inp.setAttribute(USER_PICKED_ATTR, '1');
        } else {
          inp.removeAttribute(USER_PICKED_ATTR);
        }
        return changed;
      }

      function persistFromElement_(el) {
        if (!el || !el.id) return;
        const pair = PAIRS.find(p => p.textId === el.id || p.pickerId === el.id);
        if (!pair) return;
        const inp = document.getElementById(pair.textId);
        const picker = document.getElementById(pair.pickerId);
        let ru = '';
        if (el.id === pair.pickerId && el.value) {
          ru = isoToRu_(el.value);
        } else if (inp && /^\d{2}\.\d{2}\.\d{4}$/.test(String(inp.value || '').trim())) {
          ru = String(inp.value || '').trim();
        }
        if (ru) {
          if (inp) inp.setAttribute(USER_PICKED_ATTR, '1');
          setSessionDate_(pair.textId, ru);
          if (pair.key === 'diet' && typeof window.saveLastDietDate_ === 'function') {
            window.saveLastDietDate_(ru);
          }
        }
      }

      document.addEventListener('input', (e) => persistFromElement_(e && e.target), true);
      document.addEventListener('change', (e) => persistFromElement_(e && e.target), true);

      let syncDatesDoneOnce_ = false;
      function syncDatesToToday_(forceColdReset) {
        const todayRu = getTodayRu_();
        const isColdStart = Boolean(window.__coldStartClearedDietDraft);
        if (isColdStart && forceColdReset) {
          clearAllSessionDates_();
        }
        let anyChanged = false;
        for (const pair of PAIRS) {
          const sessionRu = isColdStart ? '' : getSessionDate_(pair.textId);
          const targetRu = sessionRu || todayRu;
          if (applyDateToPair_(pair, targetRu, Boolean(sessionRu))) {
            anyChanged = true;
          }
          if (pair.key === 'diet' && !sessionRu && typeof window.saveLastDietDate_ === 'function') {
            window.saveLastDietDate_(targetRu);
          }
        }
        if ((anyChanged || isColdStart) && !syncDatesDoneOnce_) {
          syncDatesDoneOnce_ = true;
          if (typeof applyMeasurementDateState === 'function') {
            try { applyMeasurementDateState({ populate: false }); } catch (_) {}
          }
          if (typeof updateWorkoutFactLockBanner === 'function') {
            try { updateWorkoutFactLockBanner(); } catch (_) {}
          }
        }
      }

      window.AppDateSession_ = {
        PAIRS,
        getTodayRu: getTodayRu_,
        ruToIso: ruToIso_,
        isoToRu: isoToRu_,
        getSessionDate: getSessionDate_,
        setSessionDate: setSessionDate_,
        clearAllSessionDates: clearAllSessionDates_,
        syncAll: syncDatesToToday_
      };
      window.syncDatesToToday_ = syncDatesToToday_;

      window.addEventListener('DOMContentLoaded', () => {
        syncDatesToToday_(true);
      }, { once: true });
    })();

(function initDietDateImmediateSwitch_() {
      function isoToRu_(iso) {
        const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
      }
      function ruToIso_(ru) {
        const m = String(ru || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
      }
      function syncDietPickerAndText_(sourceEl) {
        const inp = document.getElementById('dietDate');
        const picker = document.getElementById('dietDatePicker');
        if (!inp) return;

        if (sourceEl && sourceEl.id === 'dietDatePicker') {
          const iso = String(picker && picker.value ? picker.value : '').trim();
          const ru = isoToRu_(iso);
          if (ru && inp.value !== ru) {
            inp.value = ru;
          }
          if (ru) inp.setAttribute('data-user-picked-date', '1');
        } else {
          const ru = String(inp.value || '').trim();
          const iso = ruToIso_(ru);
          if (picker && iso && picker.value !== iso) {
            picker.value = iso;
          }
          if (ru) inp.setAttribute('data-user-picked-date', '1');
        }

        const activeRu = String(inp.value || '').trim();
        if (!/^\d{2}\.\d{2}\.\d{4}$/.test(activeRu)) return;
        window.__activeDietDateKey_ = activeRu;
        _dietDateSrc_ = (sourceEl && sourceEl.id === 'dietDatePicker') ? 'picker' : 'input';
        if (typeof window.saveLastDietDate_ === 'function') {
          window.saveLastDietDate_(activeRu);
        } else {
          try {
            sessionStorage.setItem('workout_pwa_diet_last_date_v2_369', activeRu);
          } catch (_) {}
        }

        if (typeof window.__dietSyncDateFromCache_ === 'function') {
          window.__dietSyncDateFromCache_();
        }
        if (typeof refreshDietChartNow_ === 'function') {
          try { refreshDietChartNow_(); } catch (_) {}
        }
        if (typeof syncDietHighlight_ === 'function') {
          try { syncDietHighlight_(); } catch (_) {}
        }
        if (typeof window.__forceDietDomSync_ === 'function') {
          try { window.__forceDietDomSync_(); } catch (_) {}
        }
        if (typeof window.forceDietTextareaRepaint_ === 'function') {
          try { window.forceDietTextareaRepaint_(); } catch (_) {}
        }
      }

      document.addEventListener('change', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.id === 'dietDatePicker' || t.id === 'dietDate') {
          syncDietPickerAndText_(t);
        }
      }, true);

      document.addEventListener('input', (e) => {
        const t = e && e.target ? e.target : null;
        if (!t) return;
        if (t.id === 'dietDate' || t.id === 'dietDatePicker') {
          const val = String(t.value || '').trim();
          if (t.id === 'dietDate' && !/^\d{2}\.\d{2}\.\d{4}$/.test(val)) return;
          if (t.id === 'dietDatePicker' && !/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
          syncDietPickerAndText_(t);
        }
      }, true);
    })();

    (function initCopyLogButton() {
      const btn = document.getElementById('btnCopyLog');
      const box = document.getElementById('logBox');
      if (!btn || !box) return;
      let resetTimer = null;

      async function copyTextFallback(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (_) {
          ok = false;
        }
        document.body.removeChild(ta);
        return ok;
      }

      btn.addEventListener('click', async () => {
        const text = String(box.textContent || '');
        if (!text.trim()) return;
        let copied = false;
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch (_) {
          copied = false;
        }
        if (!copied) {
          copied = await copyTextFallback(text);
        }
        if (resetTimer) clearTimeout(resetTimer);
        if (copied) {
          btn.textContent = 'скопировано';
          logMsg('Журнал событий скопирован в буфер обмена.');
        } else {
          btn.textContent = 'ошибка';
          logMsg('Не удалось скопировать журнал событий.');
        }
        resetTimer = setTimeout(() => {
          btn.textContent = 'скопировать';
        }, 1600);
      });
    })();

    (function initHealthSubtabs() {
      const buttons = document.querySelectorAll('[data-health-subtab]');
      if (!buttons.length) return;
      const panels = {
        today: document.getElementById('healthSubtabToday'),
        history: document.getElementById('healthSubtabHistory'),
        charts: document.getElementById('healthSubtabCharts')
      };
      function setHealthSubtab(subtab) {
        const key = panels[subtab] ? subtab : 'today';
        buttons.forEach((btn) => {
          const active = btn.getAttribute('data-health-subtab') === key;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        Object.keys(panels).forEach((k) => {
          if (panels[k]) panels[k].classList.toggle('hidden', k !== key);
        });
      }
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          setHealthSubtab(btn.getAttribute('data-health-subtab'));
        });
      });
    })();
