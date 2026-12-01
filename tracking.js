/* Basic consent: Google is never loaded before a positive choice. */
(function () {
  'use strict';
  var KEY = 'p4m_cookie_consent';
  var VERSION = 1;
  var LIFETIME = 180 * 24 * 60 * 60 * 1000;
  var measurementId = document.documentElement.getAttribute('data-analytics') || '';
  var state = readChoice();
  var started = false;
  var banner, dialog, toggle, notice, previousFocus;
  function readChoice() {
    try {
      var value = JSON.parse(localStorage.getItem(KEY));
      if (value && value.version === VERSION && typeof value.analytics === 'boolean' &&
          Number.isFinite(value.savedAt) && value.savedAt <= Date.now() &&
          Date.now() - value.savedAt < LIFETIME) return value;
    } catch (error) { /* Default: no consent. */ }
    return null;
  }
  function ownerExcluded() {
    return !!(window.P4MAnalyticsPreferences && window.P4MAnalyticsPreferences.isExcluded());
  }
  function allowed() { return !!(state && state.analytics && !ownerExcluded()); }
  function setDisabled() { window['ga-disable-G-C6DGYZ65X0'] = !allowed(); }
  function clearAnalyticsCookies() {
    document.cookie.split(';').forEach(function (part) {
      var name = part.split('=')[0].trim();
      if (!/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name)) return;
      var expiry = '=; Max-Age=0; Path=/; SameSite=Lax';
      document.cookie = name + expiry;
      var host = location.hostname;
      if (host !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
        var pieces = host.split('.');
        for (var i = 0; i < pieces.length - 1; i++) {
          var domain = pieces.slice(i).join('.');
          document.cookie = name + expiry + '; Domain=' + domain;
          document.cookie = name + expiry + '; Domain=.' + domain;
        }
      }
    });
    try { localStorage.removeItem('p4m_attribution'); } catch (error) { /* Storage blocked. */ }
  }
  function safeReferrer() {
    try { var ref = new URL(document.referrer); return ref.origin + ref.pathname; }
    catch (error) { return ''; }
  }
  function safePageLocation() {
    var page = new URL(location.origin + location.pathname);
    var incoming = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (name) {
      var value = incoming.get(name);
      if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) page.searchParams.set(name, value);
    });
    return page.href;
  }
  function send(name, params) {
    if (allowed() && started && typeof window.gtag === 'function') window.gtag('event', name, params);
  }
  function startAnalytics() {
    setDisabled();
    if (started || !allowed() || !/^G-[A-Z0-9]+$/.test(measurementId)) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      send_page_view: false, cookie_expires: 15552000,
      cookie_flags: 'SameSite=Lax;Secure',
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: safePageLocation(),
      page_referrer: safeReferrer()
    });
    var script = document.createElement('script');
    script.id = 'p4m-google-tag'; script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
    send('page_view', {});
    var path = location.pathname.toLowerCase();
    if (path === '/' || path.endsWith('/index.html')) send('funnel_step', { step_name: 'home_view' });
    if (path.endsWith('/richiesta.html')) send('funnel_step', { step_name: 'request_form_view' });
    if (path.endsWith('/grazie.html')) send('funnel_step', { step_name: 'thank_you_view' });
  }
  function choose(value) {
    state = { version: VERSION, analytics: !!value, savedAt: Date.now() };
    var persistent = true;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (error) { persistent = false; }
    setDisabled();
    if (!value) clearAnalyticsCookies();
    if (banner) banner.hidden = true;
    if (dialog && dialog.open) dialog.close();
    if (notice) notice.textContent = persistent ? 'Preferenze salvate.' : 'Scelta applicata a questa pagina. Il browser non permette di salvarla per le visite successive.';
    if (!value && started) {
      location.reload();
      return;
    }
    startAnalytics();
  }
  function openPreferences() {
    if (!dialog) return;
    previousFocus = document.activeElement;
    toggle.checked = !!(state && state.analytics);
    dialog.showModal();
  }
  window.P4MCookieConsent = { isAllowed: allowed, choose: choose, open: openPreferences };
  setDisabled();
  if (!allowed()) clearAnalyticsCookies();
  window.addEventListener('storage', function (event) {
    if (event.key === KEY || event.key === 'p4m_analytics_excluded' || event.key === null) location.reload();
  });
  window.addEventListener('p4m-owner-preference', function () {
    setDisabled();
    if (ownerExcluded()) clearAnalyticsCookies();
    else startAnalytics();
  });
  function button(label, action, className) {
    var element = document.createElement('button');
    element.type = 'button'; element.className = className || 'cookie-button';
    element.textContent = label; element.addEventListener('click', action);
    return element;
  }
  function init() {
    var footer = document.querySelector('footer .wrap') || document.body;
    var links = document.createElement('div'); links.className = 'cookie-footer';
    var policy = document.createElement('a'); policy.href = 'cookie.html'; policy.textContent = 'Cookie e statistiche';
    links.append(policy, button('Preferenze cookie', openPreferences, 'cookie-link'));
    footer.appendChild(links);
    notice = document.createElement('p'); notice.className = 'cookie-status';
    notice.setAttribute('role', 'status'); document.body.appendChild(notice);
    banner = document.createElement('section'); banner.className = 'cookie-banner';
    banner.setAttribute('aria-label', 'Scelta dei cookie'); banner.hidden = !!state;
    var heading = document.createElement('h2'); heading.textContent = 'Le statistiche le scegli tu';
    var copy = document.createElement('p'); copy.textContent = 'Con il tuo consenso usiamo Google Analytics per capire come viene visitato il sito. Puoi rifiutare e continuare a navigare normalmente. Puoi cambiare scelta dal footer.';
    var actions = document.createElement('div'); actions.className = 'cookie-actions';
    actions.append(button('Accetta statistiche', function () { choose(true); }),
      button('Rifiuta', function () { choose(false); }),
      button('Preferenze', openPreferences, 'cookie-button cookie-secondary'));
    var details = document.createElement('a'); details.href = 'cookie.html'; details.textContent = 'Leggi come usiamo cookie e statistiche';
    banner.append(heading, copy, actions, details); document.body.appendChild(banner);
    dialog = document.createElement('dialog'); dialog.className = 'cookie-dialog';
    dialog.setAttribute('aria-labelledby', 'cookie-preferences-title');
    var title = document.createElement('h2'); title.id = 'cookie-preferences-title'; title.textContent = 'Preferenze cookie';
    var technical = document.createElement('p'); technical.textContent = 'Preferenze necessarie: ricordiamo la tua scelta e l’eventuale esclusione personale dalle statistiche in questo browser.';
    var label = document.createElement('label'); label.className = 'cookie-option';
    toggle = document.createElement('input'); toggle.type = 'checkbox';
    label.append(toggle, document.createTextNode('Consento le statistiche Google Analytics'));
    var explanation = document.createElement('p'); explanation.textContent = 'Facoltative. Google Analytics viene caricato soltanto se accetti. Non abilitiamo funzioni pubblicitarie. Il rifiuto non blocca catalogo e richieste.';
    var controls = document.createElement('div'); controls.className = 'cookie-actions';
    controls.append(button('Salva preferenze', function () { choose(toggle.checked); }),
      button('Rifiuta statistiche', function () { choose(false); }),
      button('Chiudi', function () { dialog.close(); }, 'cookie-button cookie-secondary'));
    dialog.append(title, technical, label, explanation, controls);
    dialog.addEventListener('close', function () { if (previousFocus && previousFocus.isConnected) previousFocus.focus(); });
    document.body.appendChild(dialog);
    startAnalytics();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
