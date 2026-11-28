(function () {
  window.Leoparle = window.Leoparle || {};

  const STORAGE_KEY = 'leoparle_state_v1';

  const DEFAULT_STATE = {
    prefs: {
      comfortFont: false,
      companionMode: false,
      soundEffects: true,
      hideLiveTimer: false,
      seriesCount: 20,
      childName: ''
    },
    history: [],
    unlockedBadges: []
  };

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        prefs: Object.assign({}, DEFAULT_STATE.prefs, parsed.prefs || {}),
        history: Array.isArray(parsed.history) ? parsed.history : [],
        unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : []
      };
    } catch (_err) {
      return cloneDefault();
    }
  }

  function cloneDefault() {
    return {
      prefs: Object.assign({}, DEFAULT_STATE.prefs),
      history: [],
      unlockedBadges: []
    };
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  function updatePrefs(partial) {
    const state = loadState();
    state.prefs = Object.assign({}, state.prefs, partial);
    saveState(state);
    return state;
  }

  function getLevelStats(state, levelId) {
    const sessions = state.history.filter((s) => s.levelId === levelId && !s.isReviewOnly);
    if (!sessions.length) {
      return {
        sessionsCount: 0,
        bestWpm: null,
        bestTimeMs: null,
        lastSession: null
      };
    }
    let bestWpm = 0;
    let bestTimeMs = Infinity;
    for (const s of sessions) {
      if (s.wpm > bestWpm) bestWpm = s.wpm;
      if (s.elapsedMs < bestTimeMs) bestTimeMs = s.elapsedMs;
    }
    return {
      sessionsCount: sessions.length,
      bestWpm,
      bestTimeMs: Number.isFinite(bestTimeMs) ? bestTimeMs : null,
      lastSession: sessions[0] // history is stored newest-first
    };
  }

  function recordSession(sessionData) {
    const state = loadState();
    const prevStats = getLevelStats(state, sessionData.levelId);
    const prevBestWpm = prevStats.bestWpm;
    const prevLast = prevStats.lastSession;

    const isPersonalBest =
      !sessionData.isReviewOnly &&
      prevBestWpm !== null &&
      sessionData.wpm > prevBestWpm;

    const entry = Object.assign(
      {
        id: 's_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        date: new Date().toISOString()
      },
      sessionData
    );

    state.history.unshift(entry);
    if (state.history.length > 120) {
      state.history = state.history.slice(0, 120);
    }

    // Évaluation des nouveaux trophées bienveillants
    const newlyUnlocked = [];
    const unlock = (badgeId) => {
      if (!state.unlockedBadges.includes(badgeId)) {
        state.unlockedBadges.push(badgeId);
        newlyUnlocked.push(badgeId);
      }
    };

    const regularSessions = state.history.filter((s) => !s.isReviewOnly);
    const totalCards = state.history.reduce((sum, s) => sum + (s.count || 0), 0);
    const levelsPlayed = new Set(regularSessions.map((s) => s.levelId));

    if (regularSessions.length >= 1) unlock('first_session');
    if (regularSessions.length >= 5) unlock('five_sessions');
    if (regularSessions.length >= 10) unlock('ten_sessions');
    if (levelsPlayed.size >= 3) unlock('all_levels');
    if (isPersonalBest) unlock('personal_best');
    if (totalCards >= 100) unlock('hundred_items');

    if (['renard', 'leopard', 'guepard'].includes(entry.tierId)) unlock('tier_renard');
    if (['leopard', 'guepard'].includes(entry.tierId)) unlock('tier_leopard');
    if (entry.tierId === 'guepard') unlock('tier_guepard');

    saveState(state);

    return {
      state,
      entry,
      isPersonalBest,
      previousSession: prevLast,
      previousBestWpm: prevBestWpm,
      newlyUnlocked
    };
  }

  function resetHistory() {
    const state = loadState();
    state.history = [];
    state.unlockedBadges = [];
    saveState(state);
    return state;
  }

  window.Leoparle.storage = {
    loadState,
    saveState,
    updatePrefs,
    getLevelStats,
    recordSession,
    resetHistory
  };
})();
