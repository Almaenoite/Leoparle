(function () {
  const { config, auth, data, speech, storage } = window.Leoparle;

  const SPEAKER_SVG = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
  const ARROW_RIGHT_SVG = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;
  const USER_SVG = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

  // ===== État applicatif =====
  let appState = storage.loadState();
  let authState = auth.getState();
  let currentView = 'home';
  let deferredInstallPrompt = null;
  let authBusy = false;

  const session = {
    levelId: 'mots',
    items: [],
    index: 0,
    phase: 'idle', // 'idle' | 'ready' | 'running' | 'finished'
    startTime: 0,
    elapsedMs: 0,
    timerId: null,
    lastAdvanceAt: 0,
    hesitatedItems: [],
    listenedItems: [],
    isReviewOnly: false
  };

  // ===== Sélecteurs DOM =====
  const views = {
    home: document.getElementById('view-home'),
    practice: document.getElementById('view-practice'),
    results: document.getElementById('view-results'),
    progress: document.getElementById('view-progress')
  };

  const dom = {
    btnBrandHome: document.getElementById('btn-brand-home'),
    btnComfortToggle: document.getElementById('btn-comfort-toggle'),
    btnSoundToggle: document.getElementById('btn-sound-toggle'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    btnOpenProgress: document.getElementById('btn-open-progress'),
    btnAccount: document.getElementById('btn-account'),
    accountAvatar: document.getElementById('account-avatar'),
    accountBtnLabel: document.getElementById('account-btn-label'),
    accountProPill: document.getElementById('account-pro-pill'),
    toastBanner: document.getElementById('toast-banner'),
    toastBannerText: document.getElementById('toast-banner-text'),
    btnToastClose: document.getElementById('btn-toast-close'),
    installBanner: document.getElementById('install-banner'),
    btnInstallApp: document.getElementById('btn-install-app'),

    // Accueil
    homeGreeting: document.getElementById('home-greeting'),
    levelsGrid: document.getElementById('levels-grid'),
    countButtons: Array.from(document.querySelectorAll('.seg-btn[data-count]')),
    btnCompanionToggle: document.getElementById('btn-companion-toggle'),
    btnHideTimerToggle: document.getElementById('btn-hide-timer-toggle'),

    // Entraînement
    btnQuitPractice: document.getElementById('btn-quit-practice'),
    practiceLevelBadge: document.getElementById('practice-level-badge'),
    practiceTimer: document.getElementById('practice-timer'),
    practiceCounter: document.getElementById('practice-counter'),
    practiceModeLabel: document.getElementById('practice-mode-label'),
    practiceProgressTrack: document.getElementById('practice-progress-track'),
    practiceProgressFill: document.getElementById('practice-progress-fill'),
    readingCard: document.getElementById('reading-card'),
    cardTools: document.getElementById('card-tools'),
    btnSpeakItem: document.getElementById('btn-speak-item'),
    readingCardContent: document.getElementById('reading-card-content'),
    btnNextItem: document.getElementById('btn-next-item'),
    btnHesitation: document.getElementById('btn-hesitation'),
    hintCompanionKey: document.getElementById('hint-companion-key'),

    // Résultats
    resTierEmblem: document.getElementById('res-tier-emblem'),
    resGradePill: document.getElementById('res-grade-pill'),
    resTierTitle: document.getElementById('res-tier-title'),
    resTierMessage: document.getElementById('res-tier-message'),
    resTime: document.getElementById('res-time'),
    resWpm: document.getElementById('res-wpm'),
    resCards: document.getElementById('res-cards'),
    resCardsLabel: document.getElementById('res-cards-label'),
    resAnimalTrack: document.getElementById('res-animal-track'),
    resDeltaBanner: document.getElementById('res-delta-banner'),
    resNewBadges: document.getElementById('res-new-badges'),
    resNewBadgesList: document.getElementById('res-new-badges-list'),
    resReviewBox: document.getElementById('res-review-box'),
    resReviewChips: document.getElementById('res-review-chips'),
    btnReplayReview: document.getElementById('btn-replay-review'),
    btnReplayLevel: document.getElementById('btn-replay-level'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnResultsHome: document.getElementById('btn-results-home'),

    // Progrès
    btnProgressBack: document.getElementById('btn-progress-back'),
    btnPrintReport: document.getElementById('btn-print-report'),
    printOnlyHeader: document.getElementById('print-only-header'),
    inputChildName: document.getElementById('input-child-name'),
    btnSaveName: document.getElementById('btn-save-name'),
    badgesCountLabel: document.getElementById('badges-count-label'),
    badgesGrid: document.getElementById('badges-grid'),
    historyList: document.getElementById('history-list'),
    btnResetHistory: document.getElementById('btn-reset-history'),

    // Modale Compte & Pass Éducatif Pro
    accountModal: document.getElementById('account-modal'),
    btnCloseAccountModal: document.getElementById('btn-close-account-modal'),
    upgradeContextMsg: document.getElementById('upgrade-context-msg'),
    demoBanner: document.getElementById('demo-banner'),
    btnToggleDemoPro: document.getElementById('btn-toggle-demo-pro'),
    authFeedback: document.getElementById('auth-feedback'),
    authSignedOutView: document.getElementById('auth-signed-out-view'),
    btnGoogleSignin: document.getElementById('btn-google-signin'),
    magicLinkForm: document.getElementById('magic-link-form'),
    magicLinkEmail: document.getElementById('magic-link-email'),
    btnMagicLinkSubmit: document.getElementById('btn-magic-link-submit'),
    authSignedInView: document.getElementById('auth-signed-in-view'),
    modalUserAvatar: document.getElementById('modal-user-avatar'),
    modalUserName: document.getElementById('modal-user-name'),
    modalUserBadge: document.getElementById('modal-user-badge'),
    modalUserEmail: document.getElementById('modal-user-email'),
    btnRefreshSub: document.getElementById('btn-refresh-sub'),
    btnSignout: document.getElementById('btn-signout'),
    activeSubBox: document.getElementById('active-sub-box'),
    activeSubPlan: document.getElementById('active-sub-plan'),
    activeSubRenewal: document.getElementById('active-sub-renewal'),
    btnManageBilling: document.getElementById('btn-manage-billing'),
    pricingSection: document.getElementById('pricing-section'),
    modalPriceMonthly: document.getElementById('modal-price-monthly'),
    ctaMonthlyPrice: document.getElementById('cta-monthly-price'),
    ctaYearlyPrice: document.getElementById('cta-yearly-price'),
    ctaYearlySavings: document.getElementById('cta-yearly-savings'),
    proCtaRow: document.getElementById('pro-cta-row'),
    btnCheckoutMonthly: document.getElementById('btn-checkout-monthly'),
    btnCheckoutYearly: document.getElementById('btn-checkout-yearly')
  };

  // ===== Droits Pass Éducatif Pro =====
  function isPro() {
    return Boolean(authState && authState.subscription && authState.subscription.isPro);
  }

  function isLevelProOnly(_levelId) {
    return false;
  }

  function isCountProOnly(count) {
    return Number(count) >= 100;
  }

  function getEffectiveSeriesCount() {
    const saved = Number(appState.prefs.seriesCount) || 20;
    if (!isPro() && isCountProOnly(saved)) return 20;
    return saved;
  }

  function isCompanionActive() {
    return Boolean(appState.prefs.companionMode) && isPro();
  }

  // ===== Formatage =====
  function formatClock(ms) {
    const totalSec = Math.floor(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function formatReadableDuration(ms) {
    const sec = ms / 1000;
    if (sec < 60) {
      return sec.toFixed(1).replace('.', ',') + ' s';
    }
    const mins = Math.floor(sec / 60);
    const remSec = Math.round(sec % 60);
    return mins + ' min ' + String(remSec).padStart(2, '0') + ' s';
  }

  function formatDateFr(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_err) {
      return '';
    }
  }

  function formatShortDayFr(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (_err) {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(text, neutral) {
    dom.toastBannerText.textContent = text;
    dom.toastBanner.classList.toggle('is-neutral', Boolean(neutral));
    dom.toastBanner.hidden = false;
  }

  // ===== Modale Compte & Pass Éducatif Pro =====
  function setAuthFeedback(message, isError) {
    if (!message) {
      dom.authFeedback.hidden = true;
      dom.authFeedback.textContent = '';
      return;
    }
    dom.authFeedback.textContent = message;
    dom.authFeedback.classList.toggle('is-error', Boolean(isError));
    dom.authFeedback.hidden = false;
  }

  function openAccountModal(lockedFeatureName) {
    setAuthFeedback('', false);
    if (lockedFeatureName) {
      dom.upgradeContextMsg.textContent =
        '« ' + lockedFeatureName + ' » fait partie du ' + config.SUITE_NAME + ' (partagé avec CaméléMots et Calculosore).';
      dom.upgradeContextMsg.hidden = false;
    } else {
      dom.upgradeContextMsg.hidden = true;
    }
    renderAuthUI();
    dom.accountModal.hidden = false;
  }

  function closeAccountModal() {
    dom.accountModal.hidden = true;
  }

  function renderAuthUI() {
    const pro = isPro();
    const user = authState.user;
    const sub = authState.subscription;

    document.body.classList.toggle('is-pro', pro);

    // Bouton en-tête
    dom.btnAccount.classList.toggle('is-signed-in', Boolean(user));
    dom.btnAccount.classList.toggle('is-pro-active', pro);

    if (user) {
      if (user.avatarUrl) {
        dom.accountAvatar.innerHTML = `<img src="${escapeHtml(user.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`;
      } else {
        dom.accountAvatar.textContent = user.initials || 'U';
      }
      dom.accountBtnLabel.textContent = user.name || 'Mon compte';
    } else {
      dom.accountAvatar.innerHTML = USER_SVG;
      dom.accountBtnLabel.textContent = 'Connexion';
    }
    dom.accountProPill.hidden = !pro;

    // Tarifs depuis config.js
    dom.modalPriceMonthly.textContent = config.PRICING.monthlyLabel;
    dom.ctaMonthlyPrice.textContent = config.PRICING.monthlyLabel;
    dom.ctaYearlyPrice.textContent = config.PRICING.yearlyLabel;
    dom.ctaYearlySavings.textContent = config.PRICING.yearlySavings;

    // Mode aperçu local (seulement si non configuré)
    dom.demoBanner.hidden = !authState.demoMode;
    dom.btnToggleDemoPro.textContent = pro ? 'Simuler Gratuit' : 'Simuler Pro';

    // Bloc connecté / déconnecté
    dom.authSignedOutView.hidden = Boolean(user);
    dom.authSignedInView.hidden = !user;

    if (user) {
      if (user.avatarUrl) {
        dom.modalUserAvatar.innerHTML = `<img src="${escapeHtml(user.avatarUrl)}" alt="" referrerpolicy="no-referrer" />`;
      } else {
        dom.modalUserAvatar.textContent = user.initials || 'U';
      }
      dom.modalUserName.textContent = user.name || 'Utilisateur';
      dom.modalUserEmail.textContent = user.email || '';
      dom.modalUserBadge.textContent = pro ? 'Pro' : 'Gratuit';
      dom.modalUserBadge.classList.toggle('is-pro', pro);

      dom.activeSubBox.hidden = !pro;
      if (pro) {
        const planText =
          sub.plan === 'pro_yearly'
            ? 'Annuel (' + config.PRICING.yearlyLabel + ')'
            : sub.plan === 'pro_monthly'
              ? 'Mensuel (' + config.PRICING.monthlyLabel + ')'
              : 'Actif';
        dom.activeSubPlan.textContent = config.SUITE_NAME + ' — ' + planText;

        let renewal = 'Abonnement actif sur toute la suite';
        if (sub.currentPeriodEnd) {
          const day = formatShortDayFr(sub.currentPeriodEnd);
          renewal = sub.cancelAtPeriodEnd
            ? 'Actif jusqu’au ' + day
            : 'Renouvellement le ' + day;
        }
        if (sub.fromOfflineCache) {
          renewal += ' (mode hors-ligne)';
        }
        dom.activeSubRenewal.textContent = renewal;
      }
    }

    // Boutons d'abonnement masqués si déjà Pro
    dom.proCtaRow.style.display = pro ? 'none' : 'grid';

    // Mettre à jour l'état des boutons selon authBusy
    [
      dom.btnGoogleSignin,
      dom.btnMagicLinkSubmit,
      dom.btnCheckoutMonthly,
      dom.btnCheckoutYearly,
      dom.btnManageBilling,
      dom.btnRefreshSub
    ].forEach((b) => {
      if (b) b.disabled = authBusy;
    });
  }

  // ===== Navigation =====
  function showView(name) {
    stopTimer();
    speech.stopSpeaking();
    currentView = name;

    Object.keys(views).forEach((key) => {
      views[key].classList.toggle('active', key === name);
    });

    if (name === 'home') {
      session.phase = 'idle';
      renderHome();
    } else if (name === 'progress') {
      session.phase = 'idle';
      renderProgress();
    }

    window.scrollTo(0, 0);
  }

  // ===== Préférences =====
  function applyPrefsToUI() {
    const p = appState.prefs;
    const effectiveCount = getEffectiveSeriesCount();
    const companionOn = isCompanionActive();

    document.body.classList.toggle('comfort-font', Boolean(p.comfortFont));

    dom.btnComfortToggle.classList.toggle('active', Boolean(p.comfortFont));
    dom.btnComfortToggle.setAttribute('aria-pressed', String(Boolean(p.comfortFont)));

    dom.iconSoundOn.style.display = p.soundEffects ? 'inline-block' : 'none';
    dom.iconSoundOff.style.display = p.soundEffects ? 'none' : 'inline-block';
    dom.btnSoundToggle.classList.toggle('active', Boolean(p.soundEffects));
    dom.btnSoundToggle.setAttribute('aria-pressed', String(Boolean(p.soundEffects)));

    dom.btnCompanionToggle.classList.toggle('active', companionOn);
    dom.btnCompanionToggle.setAttribute('aria-pressed', String(companionOn));

    dom.btnHideTimerToggle.classList.toggle('active', Boolean(p.hideLiveTimer));
    dom.btnHideTimerToggle.setAttribute('aria-pressed', String(Boolean(p.hideLiveTimer)));

    dom.countButtons.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.count) === effectiveCount);
    });

    const trimmedName = (p.childName || '').trim();
    if (trimmedName) {
      dom.homeGreeting.innerHTML =
        'Bonjour <span>' + escapeHtml(trimmedName) + '</span>, prêt à lire avec <span>Léoparle</span> ?';
    } else {
      dom.homeGreeting.innerHTML = 'Prêt à t\'entraîner avec <span>Léoparle</span> ?';
    }

    if (dom.inputChildName) {
      dom.inputChildName.value = trimmedName;
    }
  }

  // ===== Vue 1 : Accueil =====
  function renderHome() {
    renderAuthUI();
    applyPrefsToUI();
    const count = getEffectiveSeriesCount();
    const pro = isPro();

    dom.levelsGrid.innerHTML = data.LEVELS.map((lvl) => {
      const stats = storage.getLevelStats(appState, lvl.id);
      const examples = lvl.items.slice(0, 3);
      const locked = isLevelProOnly(lvl.id) && !pro;

      let recordHtml = 'Aucune série encore';
      if (stats.bestWpm !== null) {
        const tier = data.getTierForScore(lvl.id, stats.bestWpm);
        recordHtml = 'Record : <strong>' + stats.bestWpm + ' mots/min</strong> · ' + escapeHtml(tier.shortName);
      }

      return `
        <button type="button" class="level-card" data-level-id="${lvl.id}">
          <div>
            <div class="level-head">
              <span class="level-num">Niveau ${lvl.code}</span>
              <span class="level-count-tag">
                ${locked ? '<span class="pro-tag">PRO</span>' : count + ' cartes'}
              </span>
            </div>
            <h3 class="level-title">${escapeHtml(lvl.title)}</h3>
            <p class="level-subtitle">${escapeHtml(lvl.subtitle)}</p>
            <div class="level-examples">
              ${examples.map((ex) => `<span class="example-tag">${escapeHtml(ex)}</span>`).join('')}
            </div>
          </div>
          <div class="level-footer">
            <span class="level-record">${recordHtml}</span>
            <span class="level-cta">${locked ? 'Débloquer' : 'Commencer'} ${ARROW_RIGHT_SVG}</span>
          </div>
        </button>
      `;
    }).join('');
  }

  // ===== Vue 2 : Entraînement =====
  function openPractice(levelId, customItems) {
    if (isLevelProOnly(levelId) && !isPro()) {
      openAccountModal('Niveau 3 · Petites phrases entières');
      return;
    }

    const level = data.getLevelById(levelId);
    const isReview = Array.isArray(customItems) && customItems.length > 0;
    const count = isReview ? customItems.length : getEffectiveSeriesCount();
    const companionOn = isCompanionActive();

    session.levelId = level.id;
    session.items = isReview ? customItems.slice() : data.pickSeries(level.id, count);
    session.index = 0;
    session.phase = 'ready';
    session.startTime = 0;
    session.elapsedMs = 0;
    session.lastAdvanceAt = 0;
    session.hesitatedItems = [];
    session.listenedItems = [];
    session.isReviewOnly = isReview;

    showView('practice');

    dom.practiceLevelBadge.textContent = isReview
      ? 'Révision · ' + level.title
      : level.shortTitle;

    dom.practiceModeLabel.textContent = companionOn
      ? 'Mode accompagnateur'
      : 'Lecture à voix haute';

    dom.hintCompanionKey.style.display = companionOn ? 'inline-flex' : 'none';

    updateTimerDisplay(0);
    renderPracticeCard();
  }

  function updateTimerDisplay(ms) {
    if (appState.prefs.hideLiveTimer) {
      dom.practiceTimer.classList.add('hidden-timer');
      dom.practiceTimer.textContent = session.phase === 'running' ? 'Chrono actif' : 'Prêt';
    } else {
      dom.practiceTimer.classList.remove('hidden-timer');
      dom.practiceTimer.textContent = formatClock(ms);
    }
  }

  function startTimer() {
    stopTimer();
    session.startTime = performance.now();
    session.elapsedMs = 0;
    session.timerId = window.setInterval(() => {
      if (session.phase !== 'running') return;
      session.elapsedMs = performance.now() - session.startTime;
      updateTimerDisplay(session.elapsedMs);
    }, 100);
  }

  function stopTimer() {
    if (session.timerId !== null) {
      window.clearInterval(session.timerId);
      session.timerId = null;
    }
  }

  function renderPracticeCard() {
    const total = session.items.length;
    const level = data.getLevelById(session.levelId);
    const companionOn = isCompanionActive();

    if (session.phase === 'ready') {
      dom.practiceCounter.textContent = 'Série de ' + total + ' cartes';
      dom.practiceProgressTrack.setAttribute('aria-valuemax', String(total));
      dom.practiceProgressTrack.setAttribute('aria-valuenow', '0');
      dom.practiceProgressFill.style.width = '0%';

      dom.readingCard.classList.add('is-ready');
      dom.cardTools.style.display = 'none';
      dom.btnHesitation.style.display = 'none';

      dom.btnNextItem.className = 'btn-primary accent is-wide';
      dom.btnNextItem.textContent = 'Commencer (Espace)';

      const companionMsg = companionOn
        ? '<br/>Mode accompagnateur : <kbd>Espace</kbd> si lu avec aisance, <kbd>⌫ Effacer</kbd> si hésité ou raté.'
        : '';

      dom.readingCardContent.innerHTML = `
        <div class="ready-prompt">
          <span class="ready-kicker">${escapeHtml(level.shortTitle)} · ${total} cartes</span>
          <h2 class="ready-title">Prêt à démarrer ?</h2>
          <p class="ready-sub">
            Lis chaque carte à voix haute, puis appuie sur <kbd>Espace</kbd>
            (ou touche la carte) pour passer à la suivante.${companionMsg}
          </p>
        </div>
      `;
      return;
    }

    if (session.phase === 'running') {
      const currentNum = session.index + 1;
      const pct = Math.round((session.index / total) * 100);
      const currentItem = session.items[session.index];

      dom.practiceCounter.textContent = 'Carte ' + currentNum + ' / ' + total;
      dom.practiceProgressTrack.setAttribute('aria-valuenow', String(session.index));
      dom.practiceProgressFill.style.width = pct + '%';

      dom.readingCard.classList.remove('is-ready');
      dom.readingCard.classList.remove('pulse-next');
      void dom.readingCard.offsetWidth;
      dom.readingCard.classList.add('pulse-next');

      dom.cardTools.style.display = speech.isSpeechSupported() ? 'block' : 'none';
      dom.btnHesitation.style.display = companionOn ? 'inline-flex' : 'none';

      const isLast = currentNum === total;
      if (companionOn) {
        dom.btnNextItem.className = 'btn-primary confirm is-wide';
        dom.btnNextItem.textContent = isLast ? 'Lu · Terminer (Espace)' : 'Lu · Suivant (Espace)';
      } else {
        dom.btnNextItem.className = 'btn-primary is-wide';
        if (isLast) {
          dom.btnNextItem.textContent = 'Terminer la série (Espace)';
        } else if (level.id === 'mots') {
          dom.btnNextItem.textContent = 'Mot suivant (Espace)';
        } else if (level.id === 'groupes') {
          dom.btnNextItem.textContent = 'Groupe suivant (Espace)';
        } else {
          dom.btnNextItem.textContent = 'Phrase suivante (Espace)';
        }
      }

      dom.readingCardContent.innerHTML = `
        <div class="reading-text level-${level.id}">${escapeHtml(currentItem)}</div>
      `;
    }
  }

  function startSession() {
    if (session.phase !== 'ready') return;
    session.phase = 'running';
    session.index = 0;
    session.lastAdvanceAt = performance.now();
    speech.playStartSound(appState.prefs.soundEffects);
    startTimer();
    renderPracticeCard();
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  }

  function advanceCard(markedHesitation) {
    if (session.phase !== 'running') return;
    const now = performance.now();
    if (now - session.lastAdvanceAt < 110) return;
    session.lastAdvanceAt = now;

    speech.stopSpeaking();

    const currentItem = session.items[session.index];
    if (markedHesitation) {
      if (!session.hesitatedItems.includes(currentItem)) {
        session.hesitatedItems.push(currentItem);
      }
      speech.playReviewSound(appState.prefs.soundEffects);
    } else {
      speech.playStepSound(appState.prefs.soundEffects);
    }

    session.index += 1;

    if (session.index >= session.items.length) {
      finishSession();
    } else {
      renderPracticeCard();
    }
  }

  function speakCurrentCard() {
    if (session.phase !== 'running') return;
    const currentItem = session.items[session.index];
    if (!currentItem) return;
    speech.speak(currentItem, appState.prefs.comfortFont);
    if (!session.listenedItems.includes(currentItem)) {
      session.listenedItems.push(currentItem);
    }
  }

  function finishSession() {
    stopTimer();
    session.elapsedMs = Math.max(500, performance.now() - session.startTime);
    session.phase = 'finished';
    dom.practiceProgressFill.style.width = '100%';

    speech.playFanfare(appState.prefs.soundEffects);

    let totalWords = 0;
    let smoothWords = 0;
    for (const item of session.items) {
      const w = data.countWords(item);
      totalWords += w;
      if (!session.hesitatedItems.includes(item)) {
        smoothWords += w;
      }
    }

    const companionOn = isCompanionActive();
    const elapsedMinutes = session.elapsedMs / 60000;
    const wordsForRate = companionOn ? smoothWords : totalWords;
    const wpm = Math.max(0, Math.round(wordsForRate / elapsedMinutes));
    const tier = data.getTierForScore(session.levelId, wpm);

    const recordResult = storage.recordSession({
      levelId: session.levelId,
      count: session.items.length,
      totalWords,
      smoothWords,
      hesitationCount: session.hesitatedItems.length,
      elapsedMs: Math.round(session.elapsedMs),
      wpm,
      tierId: tier.id,
      isReviewOnly: session.isReviewOnly
    });

    appState = recordResult.state;
    renderResults(recordResult, tier);
    showView('results');
  }

  // ===== Vue 3 : Résultats =====
  function renderResults(result, tier) {
    const entry = result.entry;
    const level = data.getLevelById(entry.levelId);
    const childName = (appState.prefs.childName || '').trim();
    const bravoPrefix = childName ? 'Bravo ' + childName : 'Bravo';

    dom.resTierEmblem.innerHTML = tier.svg;
    dom.resGradePill.textContent = tier.gradeLabel;
    dom.resTierTitle.textContent = bravoPrefix + ' · Rythme ' + tier.name;
    dom.resTierMessage.textContent = tier.gradeInfo + ' ' + tier.encouragement;

    dom.resTime.textContent = formatReadableDuration(entry.elapsedMs);
    dom.resWpm.textContent = String(entry.wpm);

    if (isCompanionActive()) {
      const smoothCards = entry.count - entry.hesitationCount;
      dom.resCards.textContent = smoothCards + ' / ' + entry.count;
      dom.resCardsLabel.textContent = 'Cartes lues avec aisance';
    } else {
      dom.resCards.textContent = entry.count + ' / ' + entry.count;
      dom.resCardsLabel.textContent = 'Cartes terminées';
    }

    const currentIdx = data.ANIMAL_TIERS.findIndex((t) => t.id === tier.id);
    dom.resAnimalTrack.innerHTML = data.ANIMAL_TIERS.map((t, idx) => {
      const isCurrent = idx === currentIdx;
      const isReached = idx <= currentIdx;
      return `
        <div class="animal-step ${isReached ? 'reached' : ''} ${isCurrent ? 'current' : ''}">
          ${isCurrent ? '<span class="you-tag">Toi ici</span>' : ''}
          <span class="animal-step-svg" aria-hidden="true">${t.svg}</span>
          <span class="animal-step-name">${escapeHtml(t.shortName)}</span>
          <span class="animal-step-grade">${escapeHtml(t.gradeShort)}</span>
        </div>
      `;
    }).join('');

    const nextTier = data.getNextTierInfo(entry.levelId, tier.id);
    let deltaHtml = '';
    let isNeutral = false;

    if (entry.isReviewOnly) {
      isNeutral = true;
      deltaHtml = 'Belle séance de révision : revoir les cartes hésitées aide à les reconnaître aussitôt la prochaine fois.';
    } else if (result.isPersonalBest) {
      deltaHtml =
        'Nouveau record personnel sur <strong>' +
        escapeHtml(level.title) +
        '</strong> : de ' +
        result.previousBestWpm +
        ' à <strong>' +
        entry.wpm +
        ' mots/min</strong>.';
    } else if (result.previousSession) {
      const diffWpm = entry.wpm - result.previousSession.wpm;
      if (diffWpm > 0) {
        deltaHtml =
          'Progression de <strong>+' +
          diffWpm +
          ' mots/min</strong> par rapport à ta séance précédente sur ce niveau.';
      } else {
        isNeutral = true;
        deltaHtml =
          'Belle régularité : chaque série consolide ta lecture.' +
          (nextTier
            ? ' Prochain palier : <strong>' + escapeHtml(nextTier.tier.shortName) + '</strong> (à partir de ' + nextTier.minWpm + ' mots/min).'
            : '');
      }
    } else {
      isNeutral = true;
      deltaHtml =
        'Première série enregistrée sur <strong>' +
        escapeHtml(level.title) +
        '</strong>. Rejoue bientôt pour observer ta progression.' +
        (nextTier
          ? ' Prochain palier : <strong>' + escapeHtml(nextTier.tier.shortName) + '</strong>.'
          : '');
    }

    dom.resDeltaBanner.className = 'delta-banner' + (isNeutral ? ' neutral' : '');
    dom.resDeltaBanner.innerHTML = deltaHtml;

    if (result.newlyUnlocked.length > 0) {
      dom.resNewBadges.style.display = 'block';
      dom.resNewBadgesList.innerHTML = result.newlyUnlocked
        .map((id) => data.BADGES.find((b) => b.id === id))
        .filter(Boolean)
        .map((b) => `<span class="badge-pill">${b.svg}<span>${escapeHtml(b.title)}</span></span>`)
        .join('');
    } else {
      dom.resNewBadges.style.display = 'none';
    }

    const reviewItems = Array.from(
      new Set(session.hesitatedItems.concat(session.listenedItems))
    );
    if (reviewItems.length > 0) {
      dom.resReviewBox.style.display = 'block';
      dom.resReviewChips.innerHTML = reviewItems
        .map(
          (item) => `
            <button type="button" class="review-word-btn" data-speak="${escapeHtml(item)}">
              ${SPEAKER_SVG}<span>${escapeHtml(item)}</span>
            </button>
          `
        )
        .join('');
      dom.btnReplayReview.dataset.items = JSON.stringify(reviewItems);
    } else {
      dom.resReviewBox.style.display = 'none';
    }

    const lvlIndex = data.LEVELS.findIndex((l) => l.id === level.id);
    if (lvlIndex >= 0 && lvlIndex < data.LEVELS.length - 1) {
      const nextLvl = data.LEVELS[lvlIndex + 1];
      const nextLocked = isLevelProOnly(nextLvl.id) && !isPro();
      dom.btnNextLevel.style.display = 'inline-flex';
      dom.btnNextLevel.innerHTML =
        'Niveau ' + nextLvl.number + ' · ' + escapeHtml(nextLvl.title) +
        (nextLocked ? ' <span class="pro-tag">PRO</span>' : '');
      dom.btnNextLevel.dataset.nextLevelId = nextLvl.id;
    } else {
      dom.btnNextLevel.style.display = 'none';
    }
  }

  // ===== Vue 4 : Progrès & Trophées =====
  function renderProgress() {
    renderAuthUI();
    applyPrefsToUI();

    const childName = (appState.prefs.childName || '').trim();
    const todayStr = new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    dom.printOnlyHeader.innerHTML = `
      <strong style="font-size: 1.25rem;">Bilan de fluence de lecture — Léoparle</strong>
      <div style="font-size: 0.9rem; color: #57524C; margin-top: 4px;">
        ${childName ? 'Lecteur : ' + escapeHtml(childName) + ' · ' : ''}Édité le ${escapeHtml(todayStr)}
      </div>
    `;

    const unlocked = appState.unlockedBadges || [];
    dom.badgesCountLabel.textContent = unlocked.length + ' / ' + data.BADGES.length;

    dom.badgesGrid.innerHTML = data.BADGES.map((badge) => {
      const isUnlocked = unlocked.includes(badge.id);
      return `
        <div class="badge-card ${isUnlocked ? 'unlocked' : ''}">
          <span class="badge-icon-box" aria-hidden="true">${badge.svg}</span>
          <span class="badge-name">${escapeHtml(badge.title)}</span>
          <span class="badge-desc">${escapeHtml(badge.description)}</span>
        </div>
      `;
    }).join('');

    const history = appState.history || [];
    if (!history.length) {
      dom.historyList.innerHTML =
        '<div class="empty-state">Aucune série enregistrée pour le moment. Lance une première lecture depuis l\'accueil.</div>';
      return;
    }

    dom.historyList.innerHTML = history.slice(0, 30).map((item) => {
      const lvl = data.getLevelById(item.levelId);
      const tier = data.ANIMAL_TIERS.find((t) => t.id === item.tierId) || data.ANIMAL_TIERS[0];
      return `
        <div class="history-item">
          <div class="history-left">
            <span class="history-animal" aria-hidden="true">${tier.svg}</span>
            <div>
              <div class="history-level">
                ${escapeHtml(lvl.title)} ${item.isReviewOnly ? '(Révision)' : '· ' + item.count + ' cartes'}
              </div>
              <div class="history-date">${formatDateFr(item.date)} · ${escapeHtml(tier.name)}</div>
            </div>
          </div>
          <div class="history-stats">
            <span class="stat-chip">${formatReadableDuration(item.elapsedMs)}</span>
            <span class="stat-chip">${item.wpm} mots/min</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // ===== Événements principaux =====
  dom.btnBrandHome.addEventListener('click', () => showView('home'));
  dom.btnOpenProgress.addEventListener('click', () => showView('progress'));
  dom.btnProgressBack.addEventListener('click', () => showView('home'));
  dom.btnQuitPractice.addEventListener('click', () => showView('home'));
  dom.btnResultsHome.addEventListener('click', () => showView('home'));
  dom.btnToastClose.addEventListener('click', () => {
    dom.toastBanner.hidden = true;
  });

  dom.btnAccount.addEventListener('click', () => openAccountModal(null));
  dom.btnCloseAccountModal.addEventListener('click', closeAccountModal);
  dom.accountModal.addEventListener('click', (e) => {
    if (e.target === dom.accountModal) closeAccountModal();
  });

  // Actions Authentification & Stripe
  dom.btnGoogleSignin.addEventListener('click', async () => {
    authBusy = true;
    setAuthFeedback('', false);
    renderAuthUI();
    const res = await auth.signInWithGoogle();
    authBusy = false;
    if (!res.ok) setAuthFeedback(res.error, true);
    else if (res.message) setAuthFeedback(res.message, false);
    renderAuthUI();
  });

  dom.magicLinkForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authBusy = true;
    setAuthFeedback('', false);
    renderAuthUI();
    const res = await auth.signInWithMagicLink(dom.magicLinkEmail.value);
    authBusy = false;
    if (!res.ok) setAuthFeedback(res.error, true);
    else setAuthFeedback(res.message, false);
    renderAuthUI();
  });

  dom.btnRefreshSub.addEventListener('click', async () => {
    authBusy = true;
    setAuthFeedback('', false);
    renderAuthUI();
    await auth.refreshSubscription();
    authBusy = false;
    setAuthFeedback('Statut de l’abonnement actualisé.', false);
    renderAuthUI();
  });

  dom.btnSignout.addEventListener('click', async () => {
    authBusy = true;
    renderAuthUI();
    await auth.signOut();
    authBusy = false;
    setAuthFeedback('Vous êtes déconnecté.', false);
    renderAuthUI();
  });

  async function handleCheckoutClick(period) {
    if (!authState.user && !authState.demoMode) {
      setAuthFeedback(
        'Connectez-vous d’abord avec Google ou par e-mail pour lier l’abonnement à votre compte.',
        true
      );
      return;
    }
    authBusy = true;
    setAuthFeedback('', false);
    renderAuthUI();
    const res = await auth.startCheckout(period);
    authBusy = false;
    if (!res.ok) setAuthFeedback(res.error, true);
    else if (res.message) setAuthFeedback(res.message, false);
    renderAuthUI();
  }

  dom.btnCheckoutMonthly.addEventListener('click', () => handleCheckoutClick('monthly'));
  dom.btnCheckoutYearly.addEventListener('click', () => handleCheckoutClick('yearly'));

  dom.btnManageBilling.addEventListener('click', async () => {
    authBusy = true;
    setAuthFeedback('', false);
    renderAuthUI();
    const res = await auth.openBillingPortal();
    authBusy = false;
    if (!res.ok) setAuthFeedback(res.error, true);
    renderAuthUI();
  });

  dom.btnToggleDemoPro.addEventListener('click', () => {
    auth.toggleDemoPro();
  });

  // Réglages accueil
  dom.btnComfortToggle.addEventListener('click', () => {
    appState = storage.updatePrefs({ comfortFont: !appState.prefs.comfortFont });
    applyPrefsToUI();
  });

  dom.btnSoundToggle.addEventListener('click', () => {
    appState = storage.updatePrefs({ soundEffects: !appState.prefs.soundEffects });
    applyPrefsToUI();
    if (appState.prefs.soundEffects) speech.playStepSound(true);
  });

  dom.btnCompanionToggle.addEventListener('click', () => {
    if (!isPro()) {
      openAccountModal('Mode accompagnateur (raccourci Effacer & révision)');
      return;
    }
    appState = storage.updatePrefs({ companionMode: !appState.prefs.companionMode });
    applyPrefsToUI();
  });

  dom.btnHideTimerToggle.addEventListener('click', () => {
    appState = storage.updatePrefs({ hideLiveTimer: !appState.prefs.hideLiveTimer });
    applyPrefsToUI();
  });

  dom.countButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const count = Number(btn.dataset.count);
      if (isCountProOnly(count) && !isPro()) {
        openAccountModal('Séries de ' + count + ' cartes');
        return;
      }
      appState = storage.updatePrefs({ seriesCount: count });
      renderHome();
    });
  });

  dom.levelsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.level-card');
    if (!card) return;
    openPractice(card.dataset.levelId);
  });

  // Bilan PDF (Pro)
  dom.btnPrintReport.addEventListener('click', () => {
    if (!isPro()) {
      openAccountModal('Bilan imprimable / PDF des progrès');
      return;
    }
    window.print();
  });

  // Interactions pendant la séance
  dom.readingCard.addEventListener('click', (e) => {
    if (e.target.closest('#btn-speak-item')) return;
    if (session.phase === 'ready') {
      startSession();
    } else if (session.phase === 'running') {
      advanceCard(false);
    }
  });

  dom.btnSpeakItem.addEventListener('click', (e) => {
    e.stopPropagation();
    speakCurrentCard();
  });

  dom.btnNextItem.addEventListener('click', () => {
    if (session.phase === 'ready') {
      startSession();
    } else if (session.phase === 'running') {
      advanceCard(false);
    }
  });

  dom.btnHesitation.addEventListener('click', () => {
    advanceCard(true);
  });

  // Raccourcis clavier
  window.addEventListener('keydown', (e) => {
    if (!dom.accountModal.hidden) {
      if (e.code === 'Escape') {
        e.preventDefault();
        closeAccountModal();
      }
      return;
    }

    if (currentView !== 'practice') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (session.phase === 'ready') {
        startSession();
      } else if (session.phase === 'running') {
        advanceCard(false);
      }
      return;
    }

    if (session.phase === 'running') {
      if (e.code === 'KeyA' || e.code === 'ArrowUp') {
        e.preventDefault();
        speakCurrentCard();
        return;
      }

      const isBackspace =
        e.code === 'Backspace' ||
        e.key === 'Backspace' ||
        e.code === 'Delete' ||
        e.key === 'Delete';

      if (
        isCompanionActive() &&
        (isBackspace || e.code === 'KeyH' || e.code === 'KeyX')
      ) {
        e.preventDefault();
        if (e.repeat) return;
        advanceCard(true);
        return;
      }
    }

    if (e.code === 'Escape') {
      e.preventDefault();
      showView('home');
    }
  });

  // Résultats
  dom.resReviewChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.review-word-btn');
    if (!btn) return;
    speech.speak(btn.dataset.speak, true);
  });

  dom.btnReplayReview.addEventListener('click', () => {
    try {
      const items = JSON.parse(dom.btnReplayReview.dataset.items || '[]');
      if (items.length) openPractice(session.levelId, items);
    } catch (_err) {
      openPractice(session.levelId);
    }
  });

  dom.btnReplayLevel.addEventListener('click', () => {
    openPractice(session.levelId);
  });

  dom.btnNextLevel.addEventListener('click', () => {
    const nextId = dom.btnNextLevel.dataset.nextLevelId;
    if (nextId) openPractice(nextId);
  });

  // Progrès : prénom et réinitialisation
  dom.btnSaveName.addEventListener('click', () => {
    const name = dom.inputChildName.value.trim();
    appState = storage.updatePrefs({ childName: name });
    applyPrefsToUI();
    dom.btnSaveName.textContent = 'Enregistré';
    window.setTimeout(() => {
      dom.btnSaveName.textContent = 'Enregistrer';
    }, 1400);
  });

  dom.btnResetHistory.addEventListener('click', () => {
    if (!appState.history.length && !appState.unlockedBadges.length) return;
    const confirmed = window.confirm(
      'Voulez-vous vraiment effacer l\'historique et les trophées enregistrés sur cet appareil ?'
    );
    if (!confirmed) return;
    appState = storage.resetHistory();
    renderProgress();
  });

  // ===== Retour Stripe Checkout (?checkout=success|cancel) =====
  function handleCheckoutQueryParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const status = params.get('checkout');
      if (!status) return;

      if (status === 'success') {
        showToast('Merci ! Votre Pass Éducatif Pro est en cours d’activation sur Léoparle, CaméléMots et Calculosore.', false);
        window.setTimeout(() => auth.refreshSubscription(), 1500);
      } else if (status === 'cancel') {
        showToast('Paiement annulé. Vous pouvez continuer gratuitement ou réessayer quand vous voulez.', true);
      }

      params.delete('checkout');
      const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    } catch (_err) {
      // ignore
    }
  }

  // ===== PWA =====
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    dom.installBanner.classList.add('visible');
  });

  dom.btnInstallApp.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } catch (_err) {
      // ignore
    }
    deferredInstallPrompt = null;
    dom.installBanner.classList.remove('visible');
  });

  window.addEventListener('appinstalled', () => {
    dom.installBanner.classList.remove('visible');
  });

  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // ===== Abonnement aux changements Auth / Pro & démarrage =====
  auth.subscribe((nextState) => {
    authState = nextState;
    renderAuthUI();
    if (currentView === 'home') {
      renderHome();
    } else if (currentView === 'progress') {
      renderProgress();
    }
  });

  renderHome();
  handleCheckoutQueryParam();
  auth.init();
})();
