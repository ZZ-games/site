/* ZZ Games: offline, no-ads stand-in for the GamePush SDK that Fortzone asks for.
 * - Ads never show. A rewarded ad gives its reward right away.
 * - Player progress is saved in this browser (localStorage) instead of GamePush's servers.
 * - Anything else the game asks for gets a harmless empty answer, so nothing crashes.
 */
(function () {
  "use strict";
  var SAVE_KEY = "zz-fortzone-player";
  var STORE_KEY = "zz-fortzone-storage";

  function load(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function save(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function later(fn) { setTimeout(fn, 0); }
  function ok(v) { return Promise.resolve(v); }

  function Emitter() { this._h = {}; }
  Emitter.prototype.on = function (ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); return this; };
  Emitter.prototype.once = function (ev, fn) {
    var self = this; function w() { self.off(ev, w); fn.apply(null, arguments); } return this.on(ev, w);
  };
  Emitter.prototype.off = function (ev, fn) {
    if (this._h[ev]) this._h[ev] = this._h[ev].filter(function (f) { return f !== fn; }); return this;
  };
  Emitter.prototype.emit = function (ev) {
    var a = [].slice.call(arguments, 1);
    (this._h[ev] || []).slice().forEach(function (f) { try { f.apply(null, a); } catch (e) { console.warn("[ZZ no-ads]", e); } });
    return this;
  };

  // Wraps an object so any method or flag the game asks for that we didn't write still works:
  // is*/has*/can* flags read as false, *List/list read as [], everything else is a no-op
  // function that returns a resolved promise.
  function soft(obj) {
    var noop = function () { return ok(false); };
    return new Proxy(obj, {
      get: function (t, k) {
        if (k in t) return t[k];
        if (typeof k !== "string" || k === "then") return undefined;
        if (/^(is|has|can)[A-Z]/.test(k)) return false;
        if (/List$|^list$|^fields$/.test(k)) return [];
        return noop;
      }
    });
  }
  function ns(extra) {
    var e = new Emitter();
    for (var k in extra) e[k] = extra[k];
    return soft(e);
  }

  // ---------- player (progress saved in this browser) ----------
  var data = load(SAVE_KEY);
  var player = ns({
    id: 0, name: "Player", avatar: "", score: 0,
    isLoggedIn: false, hasAnyCredentials: false, isStub: true,
    fields: [],
    stats: { activeDays: 1, activeDaysConsecutive: 1, playtimeToday: 0, playtimeAll: 0 },
    ready: ok(true),
    get: function (k) { return data[k]; },
    has: function (k) { return data[k] !== undefined && data[k] !== null && data[k] !== "" && data[k] !== 0 && data[k] !== false; },
    set: function (k, v) { data[k] = v; player.emit("change"); },
    add: function (k, v) { data[k] = (Number(data[k]) || 0) + (Number(v) || 0); player.emit("change"); },
    toggle: function (k) { data[k] = !data[k]; player.emit("change"); },
    remove: function (k) { delete data[k]; player.emit("change"); },
    reset: function () { data = {}; save(SAVE_KEY, data); player.emit("change"); },
    getField: function (k) { return { key: k, name: k, type: typeof data[k] === "number" ? "stats" : "data", default: 0, variants: [] }; },
    getFieldName: function (k) { return k; },
    getFieldVariantName: function (k, v) { return String(v); },
    getMaxValue: function () { return 0; },
    getMinValue: function () { return 0; },
    sync: function () { save(SAVE_KEY, data); later(function () { player.emit("sync", true); }); return ok(true); },
    load: function () { data = load(SAVE_KEY); later(function () { player.emit("load", true); player.emit("change"); }); return ok(true); },
    login: function () { later(function () { player.emit("login", false); }); return ok(false); },
    logout: function () { later(function () { player.emit("logout", false); }); return ok(false); },
    fetchFields: function () { later(function () { player.emit("fetchFields", true); }); return ok([]); },
    enableAutoSync: function () {}, disableAutoSync: function () {}
  });
  // Save every few seconds and when the tab is hidden or closed, so progress isn't lost
  setInterval(function () { save(SAVE_KEY, data); }, 5000);
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(SAVE_KEY, data); });
  window.addEventListener("pagehide", function () { save(SAVE_KEY, data); });

  // ---------- ads (never shown) ----------
  var ads = ns({
    isAdblockEnabled: false, isCountdownOverlayEnabled: false, isRewardedFailedOverlayEnabled: false,
    isStickyAvailable: false, isFullscreenAvailable: false, isRewardedAvailable: true, isPreloaderAvailable: false,
    isStickyPlaying: false, isFullscreenPlaying: false, isRewardedPlaying: false, isPreloaderPlaying: false,
    canShowFullscreenBeforeGamePlay: false,
    showFullscreen: function () { later(function () { ads.emit("fullscreen:close", false); }); return ok(false); },
    showPreloader: function () { later(function () { ads.emit("preloader:close", false); }); return ok(false); },
    showRewardedVideo: function () {
      later(function () {
        ads.emit("rewarded:start"); ads.emit("rewarded:reward");
        ads.emit("rewarded:close", true); ads.emit("close", true);
      });
      return ok(true);
    },
    showSticky: function () { return ok(false); },
    closeSticky: function () {}, refreshSticky: function () {}
  });

  // ---------- storage (also local) ----------
  var store = load(STORE_KEY);
  var storage = ns({
    setStorage: function () {},
    get: function (k) { var v = store[k]; later(function () { storage.emit("get", { key: k, value: v }); }); return ok(v); },
    set: function (k, v) { store[k] = v; save(STORE_KEY, store); later(function () { storage.emit("set", { key: k, value: v }); }); return ok(true); },
    getGlobal: function (k) { var v = store["g:" + k]; later(function () { storage.emit("get:global", { key: k, value: v }); }); return ok(v); },
    setGlobal: function (k, v) { store["g:" + k] = v; save(STORE_KEY, store); later(function () { storage.emit("set:global", { key: k, value: v }); }); return ok(true); }
  });

  var logger = { log: function () {}, info: function () {}, warn: function () { console.warn.apply(console, arguments); }, error: function () { console.error.apply(console, arguments); } };
  var mobile = !!(window.__zzReal && window.__zzReal.touch && !window.__zzReal.desktopMode);

  var gp = ns({
    isReady: true, isDev: false, isAllowedOrigin: true, isPaused: false,
    isMobile: mobile, isPortrait: window.innerHeight > window.innerWidth,
    language: "en", lang: "en", country: "us", serverTime: new Date().toISOString(),
    ready: ok(true),
    player: player, ads: ads, storage: storage, logger: logger,
    platform: ns({ type: "NONE", tag: "", hasIntegratedAuth: false, isLogoutAvailable: false, isExternalLinksAllowed: false,
      isSecretCodeAuthAvailable: false, isSupportsCloudSaves: false, getNativeSDK: function () { return null; } }),
    app: ns({ title: "Fortzone Battle Royale", description: "", image: "", url: location.href,
      canAddShortcut: false, canRequestReview: false, isAlreadyReviewed: false }),
    fullscreen: ns({
      open: function () { var el = document.documentElement; var f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) try { f.call(el); } catch (e) {} },
      close: function () { var f = document.exitFullscreen || document.webkitExitFullscreen; if (f) try { f.call(document); } catch (e) {} },
      toggle: function () { (document.fullscreenElement || document.webkitFullscreenElement) ? gp.fullscreen.close() : gp.fullscreen.open(); }
    }),
    socials: ns({ communityLink: "", isSupportsShare: false, makeShareUrl: function () { return location.href; }, getShareParam: function () { return ""; } }),
    payments: ns({ isAvailable: false, isSubscriptionsAvailable: false, products: [], purchases: [] }),
    experiments: ns({ map: {}, has: function () { return false; } }),
    segments: ns({ list: [] }),
    variables: ns({ fetch: function () { return ok([]); }, get: function () { return undefined; }, has: function () { return false; } }),
    leaderboard: ns({}), achievements: ns({ list: [], unlockedList: [], getProgress: function () { return 0; } }),
    gamesCollections: ns({}), documents: ns({}), analytics: ns({}), channels: ns({ isMainChatEnabled: false, mainChatId: 0 }),
    events: ns({ list: [], activeList: [] }), rewards: ns({ list: [], givenList: [] }), schedulers: ns({ list: [], activeList: [] }),
    triggers: ns({ list: [], activatedList: [] }), uniques: ns({ list: [] }), images: ns({}), files: ns({}),
    players: ns({}), avatarGenerator: "", loadOverlay: function () {},
    changeLanguage: function () {}, changeAvatarGenerator: function () {},
    pause: function () { gp.isPaused = true; gp.emit("pause"); },
    resume: function () { gp.isPaused = false; gp.emit("resume"); },
    gameStart: function () {}, gameplayStart: function () {}, gameplayStop: function () {}
  });
  window.gp = gp;

  function init() {
    if (typeof window.onGPInit !== "function") return false;
    try { window.onGPInit(gp); } catch (e) { console.warn("[ZZ no-ads] init failed", e); }
    later(function () { player.emit("load", true); gp.emit("event:connect"); });
    return true;
  }
  if (!init()) {
    var tries = 0, t = setInterval(function () { if (init() || ++tries > 200) clearInterval(t); }, 50);
  }
})();
