// auth.js — Gestionnaire unifié Authentification (Google OAuth2 / Magic Link) & Abonnement Pass Éducatif Pro
// Interroge la même table public.subscriptions et les mêmes Edge Functions Stripe que CaméléMots et Calculosore.
(function (global) {
  'use strict';

  global.Leoparle = global.Leoparle || {};
  const config = global.Leoparle.config;

  const SUB_CACHE_KEY = 'leoparle_sub_cache_v1';
  const DEMO_STATE_KEY = 'leoparle_demo_auth_v1';

  let supabaseClient = null;
  const listeners = new Set();

  function detectPlatform() {
    if (
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === 'function' &&
      global.Capacitor.isNativePlatform()
    ) {
      return 'mobile';
    }
    return 'web';
  }

  const platform = detectPlatform();

  function emptySubscription() {
    return {
      isPro: false,
      plan: 'free',
      status: 'inactive',
      provider: 'stripe',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      fromOfflineCache: false
    };
  }

  const authState = {
    platform,
    isConfigured: Boolean(config && config.isConfigured()),
    isLoading: true,
    user: null, // { id, email, name, initials, avatarUrl }
    subscription: emptySubscription(),
    demoMode: !(config && config.isConfigured()),
    offlineFallback: false
  };

  function getState() {
    return {
      ...authState,
      user: authState.user ? { ...authState.user } : null,
      subscription: { ...authState.subscription }
    };
  }

  function notify() {
    const snapshot = getState();
    listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch (err) {
        console.error('Auth listener error:', err);
      }
    });
  }

  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function computeInitials(name, email) {
    const trimmed = (name || '').trim();
    if (trimmed) {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2 && parts[0][0] && parts[1][0]) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return trimmed[0].toUpperCase();
    }
    if (email) return email[0].toUpperCase();
    return '?';
  }

  function mapSupabaseUser(sbUser) {
    if (!sbUser) return null;
    const meta = sbUser.user_metadata || {};
    const email = sbUser.email || '';
    const name = meta.full_name || meta.name || (email ? email.split('@')[0] : 'Utilisateur');
    return {
      id: sbUser.id,
      email,
      name,
      initials: computeInitials(name, email),
      avatarUrl: meta.avatar_url || meta.picture || ''
    };
  }

  function computeIsPro(row) {
    if (!row) return false;
    const activeStatus = row.status === 'active' || row.status === 'trialing';
    if (!activeStatus) return false;
    if (row.current_period_end) {
      return new Date(row.current_period_end) > new Date();
    }
    return true;
  }

  // ===== Cache hors-ligne (période de grâce de 7 jours) =====
  function readSubCache(userId) {
    try {
      const raw = global.localStorage.getItem(SUB_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (userId && parsed.userId !== userId) return null;

      const graceMs = (config.OFFLINE_GRACE_DAYS || 7) * 24 * 60 * 60 * 1000;
      if (Date.now() - parsed.cachedAt > graceMs) return null;

      if (parsed.currentPeriodEnd && new Date(parsed.currentPeriodEnd) <= new Date()) {
        return null;
      }
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function writeSubCache(user, sub) {
    try {
      global.localStorage.setItem(
        SUB_CACHE_KEY,
        JSON.stringify({
          userId: user.id,
          userEmail: user.email,
          userName: user.name,
          isPro: sub.isPro,
          plan: sub.plan,
          status: sub.status,
          provider: sub.provider,
          currentPeriodEnd: sub.currentPeriodEnd,
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          cachedAt: Date.now()
        })
      );
    } catch (_err) {
      // ignore
    }
  }

  function clearSubCache() {
    try {
      global.localStorage.removeItem(SUB_CACHE_KEY);
    } catch (_err) {
      // ignore
    }
  }

  function getOAuthRedirectUrl() {
    if (platform === 'mobile') {
      return config.OAUTH_REDIRECTS.mobile;
    }
    if (global.location.protocol === 'http:' || global.location.protocol === 'https:') {
      return global.location.origin + global.location.pathname;
    }
    return config.APP_PUBLIC_URL;
  }

  function getStripeReturnUrl() {
    if (platform === 'web' && (global.location.protocol === 'http:' || global.location.protocol === 'https:')) {
      return global.location.origin + global.location.pathname;
    }
    return config.APP_PUBLIC_URL;
  }

  function openExternalUrl(url) {
    if (platform === 'mobile' && global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Browser && global.Capacitor.Plugins.Browser.open) {
      global.Capacitor.Plugins.Browser.open({ url });
      return;
    }
    global.location.href = url;
  }

  async function handleOAuthCallbackUrl(callbackUrl) {
    if (!supabaseClient || !callbackUrl) return;
    try {
      const url = new URL(callbackUrl);
      const code = url.searchParams.get('code');
      if (code) {
        await supabaseClient.auth.exchangeCodeForSession(code);
        return;
      }
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (accessToken && refreshToken) {
        await supabaseClient.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
      }
    } catch (err) {
      console.error('Erreur retour OAuth2 :', err);
    }
  }

  async function refreshSubscription() {
    if (authState.demoMode) {
      loadDemoState();
      notify();
      return authState.subscription;
    }

    if (!supabaseClient || !authState.user) {
      authState.subscription = emptySubscription();
      notify();
      return authState.subscription;
    }

    try {
      const { data, error } = await supabaseClient
        .from('subscriptions')
        .select('plan, status, provider, current_period_end, cancel_at_period_end')
        .eq('user_id', authState.user.id)
        .maybeSingle();

      if (error) throw error;

      const isPro = computeIsPro(data);
      authState.subscription = {
        isPro,
        plan: (data && data.plan) || 'free',
        status: (data && data.status) || 'inactive',
        provider: (data && data.provider) || 'stripe',
        currentPeriodEnd: (data && data.current_period_end) || null,
        cancelAtPeriodEnd: Boolean(data && data.cancel_at_period_end),
        fromOfflineCache: false
      };

      writeSubCache(authState.user, authState.subscription);
    } catch (err) {
      const cached = readSubCache(authState.user.id);
      if (cached) {
        authState.subscription = {
          isPro: Boolean(cached.isPro),
          plan: cached.plan || 'free',
          status: cached.status || 'inactive',
          provider: cached.provider || 'stripe',
          currentPeriodEnd: cached.currentPeriodEnd || null,
          cancelAtPeriodEnd: Boolean(cached.cancelAtPeriodEnd),
          fromOfflineCache: true
        };
      } else {
        console.warn('Impossible de vérifier l’abonnement en ligne :', err);
      }
    }

    notify();
    return authState.subscription;
  }

  async function signInWithGoogle() {
    if (authState.demoMode) {
      setDemoAccount({ signedIn: true, isPro: authState.subscription.isPro });
      return { ok: true, demo: true, message: 'Connecté en mode aperçu local.' };
    }
    if (global.location.protocol === 'file:') {
      return {
        ok: false,
        error: 'Pour vous connecter avec Google, lancez Léoparle via start-leoparle.bat (http://localhost) ou depuis le site web.'
      };
    }
    if (!supabaseClient) {
      return {
        ok: false,
        error: 'Connexion impossible hors-ligne. Vérifiez votre accès Internet puis rechargez la page.'
      };
    }

    const useExternalBrowser = platform === 'mobile';
    const { data, error } = await supabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthRedirectUrl(),
        skipBrowserRedirect: useExternalBrowser,
        queryParams: {
          prompt: 'select_account'
        }
      }
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (useExternalBrowser && data && data.url) {
      openExternalUrl(data.url);
    }

    return { ok: true };
  }

  async function signInWithMagicLink(email) {
    const cleaned = (email || '').trim();
    if (!cleaned || !cleaned.includes('@')) {
      return { ok: false, error: 'Veuillez saisir une adresse e-mail valide.' };
    }

    if (authState.demoMode) {
      setDemoAccount({ signedIn: true, email: cleaned, isPro: authState.subscription.isPro });
      return { ok: true, demo: true, message: 'Connecté en mode aperçu local.' };
    }
    if (global.location.protocol === 'file:') {
      return {
        ok: false,
        error: 'Lancez Léoparle via start-leoparle.bat (http://localhost) ou le site web pour recevoir le lien de connexion.'
      };
    }
    if (!supabaseClient) {
      return { ok: false, error: 'Service de connexion indisponible hors-ligne.' };
    }

    const { error } = await supabaseClient.auth.signInWithOtp({
      email: cleaned,
      options: { emailRedirectTo: getOAuthRedirectUrl() }
    });

    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      message: 'Lien de connexion envoyé. Ouvrez votre boîte e-mail pour confirmer.'
    };
  }

  async function signOut() {
    if (authState.demoMode) {
      setDemoAccount({ signedIn: false, isPro: false });
      return;
    }
    if (supabaseClient) {
      try {
        await supabaseClient.auth.signOut();
      } catch (_err) {
        // ignore
      }
    }
    clearSubCache();
    authState.user = null;
    authState.subscription = emptySubscription();
    notify();
  }

  async function startCheckout(billingPeriod) {
    const period = billingPeriod === 'yearly' ? 'yearly' : 'monthly';

    if (authState.demoMode) {
      setDemoAccount({
        signedIn: true,
        isPro: true,
        plan: period === 'yearly' ? 'pro_yearly' : 'pro_monthly'
      });
      return { ok: true, demo: true, message: 'Pass Éducatif Pro activé (mode aperçu local).' };
    }

    if (!authState.user || !supabaseClient) {
      return {
        ok: false,
        error: 'Connectez-vous d’abord avec Google ou par e-mail pour associer l’abonnement à votre compte.'
      };
    }

    const { data, error } = await supabaseClient.functions.invoke('create-checkout-session', {
      body: {
        billingPeriod: period,
        returnUrl: getStripeReturnUrl()
      }
    });

    if (error || !data || !data.url) {
      return {
        ok: false,
        error: (data && data.error) || (error && error.message) || 'Impossible de lancer la page de paiement Stripe.'
      };
    }

    openExternalUrl(data.url);
    return { ok: true };
  }

  async function openBillingPortal() {
    if (authState.demoMode) {
      return {
        ok: false,
        error: 'En mode aperçu local, utilisez le bouton « Simuler Gratuit / Pro ».'
      };
    }
    if (!authState.user || !supabaseClient) {
      return { ok: false, error: 'Veuillez d’abord vous connecter.' };
    }

    const { data, error } = await supabaseClient.functions.invoke('create-portal-session', {
      body: {
        returnUrl: getStripeReturnUrl()
      }
    });

    if (error || !data || !data.url) {
      return {
        ok: false,
        error: (data && data.error) || (error && error.message) || 'Impossible d’ouvrir le portail de gestion Stripe.'
      };
    }

    openExternalUrl(data.url);
    return { ok: true };
  }

  // ===== Mode aperçu local (uniquement si clés non configurées) =====
  function loadDemoState() {
    try {
      const raw = global.localStorage.getItem(DEMO_STATE_KEY);
      if (!raw) {
        authState.user = null;
        authState.subscription = emptySubscription();
        return;
      }
      const parsed = JSON.parse(raw);
      authState.user = parsed.signedIn
        ? {
            id: 'demo-user',
            email: parsed.email || 'enseignant@exemple.fr',
            name: parsed.name || 'Compte Aperçu',
            initials: 'CA',
            avatarUrl: ''
          }
        : null;
      authState.subscription = {
        isPro: Boolean(parsed.isPro),
        plan: parsed.isPro ? parsed.plan || 'pro_monthly' : 'free',
        status: parsed.isPro ? 'active' : 'inactive',
        provider: 'stripe',
        currentPeriodEnd: parsed.isPro
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          : null,
        cancelAtPeriodEnd: false,
        fromOfflineCache: false
      };
    } catch (_err) {
      authState.user = null;
      authState.subscription = emptySubscription();
    }
  }

  function setDemoAccount(opts) {
    const signedIn = opts.signedIn !== undefined ? opts.signedIn : Boolean(authState.user);
    const isPro = signedIn ? (opts.isPro !== undefined ? opts.isPro : authState.subscription.isPro) : false;
    const next = {
      signedIn,
      email: opts.email || (authState.user && authState.user.email) || 'enseignant@exemple.fr',
      name: 'Compte Aperçu',
      isPro,
      plan: opts.plan || (authState.subscription.plan !== 'free' ? authState.subscription.plan : 'pro_monthly')
    };
    try {
      global.localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(next));
    } catch (_err) {
      // ignore
    }
    loadDemoState();
    notify();
  }

  function toggleDemoPro() {
    if (!authState.demoMode) return;
    setDemoAccount({ signedIn: true, isPro: !authState.subscription.isPro });
  }

  // ===== Initialisation =====
  async function init() {
    if (authState.demoMode) {
      loadDemoState();
      authState.isLoading = false;
      notify();
      return;
    }

    // Si hors-ligne (SDK Supabase non chargé), honorer le cache hors-ligne de 7 jours
    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      authState.offlineFallback = true;
      const cached = readSubCache(null);
      if (cached && cached.isPro) {
        authState.user = {
          id: cached.userId,
          email: cached.userEmail || '',
          name: cached.userName || 'Abonné Pro',
          initials: computeInitials(cached.userName, cached.userEmail),
          avatarUrl: ''
        };
        authState.subscription = {
          isPro: true,
          plan: cached.plan || 'pro_monthly',
          status: cached.status || 'active',
          provider: cached.provider || 'stripe',
          currentPeriodEnd: cached.currentPeriodEnd || null,
          cancelAtPeriodEnd: Boolean(cached.cancelAtPeriodEnd),
          fromOfflineCache: true
        };
      }
      authState.isLoading = false;
      notify();
      return;
    }

    try {
      supabaseClient = global.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: platform === 'web',
          flowType: 'pkce'
        }
      });

      // Retour OAuth2 natif Capacitor (Android / iOS)
      if (platform === 'mobile' && global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App && global.Capacitor.Plugins.App.addListener) {
        global.Capacitor.Plugins.App.addListener('appUrlOpen', async ({ url }) => {
          if (url && url.startsWith('fr.leoparle.app://')) {
            await handleOAuthCallbackUrl(url);
            if (global.Capacitor.Plugins.Browser && global.Capacitor.Plugins.Browser.close) {
              global.Capacitor.Plugins.Browser.close().catch(() => {});
            }
          }
        });
      }

      supabaseClient.auth.onAuthStateChange(async (_event, session) => {
        authState.user = mapSupabaseUser((session && session.user) || null);
        await refreshSubscription();
      });

      const { data } = await supabaseClient.auth.getSession();
      authState.user = mapSupabaseUser((data && data.session && data.session.user) || null);
      await refreshSubscription();

      global.addEventListener('focus', () => {
        if (authState.user) {
          refreshSubscription();
        }
      });
    } catch (err) {
      console.warn('Initialisation Supabase impossible :', err);
    }

    authState.isLoading = false;
    notify();
  }

  global.Leoparle.auth = {
    init,
    getState,
    subscribe,
    signInWithGoogle,
    signInWithMagicLink,
    signOut,
    refreshSubscription,
    startCheckout,
    openBillingPortal,
    toggleDemoPro
  };
})(window);
