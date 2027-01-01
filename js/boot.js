(function() {
  try {
    var tabKey = 'workout_pwa_active_tab_v2_138';
    var draftKey = 'workout_pwa_universal_draft_v2_140';
    var savedTab = localStorage.getItem(tabKey);
    if (!savedTab) {
      var rawDraft = localStorage.getItem(draftKey);
      if (rawDraft) {
        var d = JSON.parse(rawDraft);
        if (d && d.subtabs && d.subtabs.mainTab) savedTab = d.subtabs.mainTab;
      }
    }
    var valid = { profile: 1, measurements: 1, workout: 1, analytics: 1 };
    if (savedTab && valid[savedTab]) {
      window.__EARLY_SAVED_TAB__ = savedTab;
      var style = document.createElement('style');
      style.id = 'earlyTabLockStyle';
      style.textContent =
        '#tab-profile,#tab-measurements,#tab-workout,#tab-analytics{display:none!important;}' +
        '#tab-' + savedTab + '{display:block!important;}' +
        '.tab-btn{background:transparent!important;color:inherit!important;border-color:transparent!important;}' +
        '.tab-btn[data-tab="' + savedTab + '"]{background:var(--accent)!important;color:#061322!important;border-color:var(--accent)!important;}';
      (document.head || document.documentElement).appendChild(style);
    }
  } catch (_) {}
})();
