/**
 * PTW: copy localStorage → SQLite (sql.js) → IndexedDB file snapshot.
 * Debounced after writes (~2.5s), not real-time. Survives redeploys (same origin).
 */
(function () {
  'use strict';

  var IDB_NAME = 'ptw_sqlite_v1';
  var IDB_STORE = 'db';
  var DB_KEY = 'snapshot';
  var DEBOUNCE_MS = 2500;
  var SQL_CDN = 'https://cdn.jsdelivr.net/npm/sql.js@1.11.0/dist/';

  var PTW_KEYS = [
    'ptw_theme',
    'stress', 'liability', 'overrationalism', 'fear_territory', 'brave', 'surface', 'nodes', 'words',
    'attention', 'path', 'reality', 'psychological_map', 'bond', 'listening', 'realist_board',
    'silence_truth', 'analogy_inverse', 'social_rise', 'knight', 'ungovernable', 'waleed_gap',
    'energy', 'audience', 'conversation', 'boundaries', 'present', 'scales', 'arsenal'
  ];
  var KEY_SET = {};
  for (var j = 0; j < PTW_KEYS.length; j++) KEY_SET[PTW_KEYS[j]] = true;

  var db = null;
  var sqlModulePromise = null;
  var idbInstance = null;
  var saveTimer = null;

  function openIdb() {
    if (idbInstance) return Promise.resolve(idbInstance);
    return new Promise(function (res, rej) {
      var r = indexedDB.open(IDB_NAME, 1);
      r.onerror = function () { rej(r.error); };
      r.onupgradeneeded = function () {
        r.result.createObjectStore(IDB_STORE);
      };
      r.onsuccess = function () {
        idbInstance = r.result;
        res(idbInstance);
      };
    });
  }

  function idbGet(key) {
    return openIdb().then(function (idb) {
      return new Promise(function (res, rej) {
        var tx = idb.transaction(IDB_STORE, 'readonly');
        var req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = function () { res(req.result); };
        req.onerror = function () { rej(req.error); };
      });
    });
  }

  function idbPut(key, val) {
    return openIdb().then(function (idb) {
      return new Promise(function (res, rej) {
        var tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }

  function loadSqlWasm() {
    return new Promise(function (res, rej) {
      if (typeof initSqlJs !== 'undefined') {
        res(initSqlJs);
        return;
      }
      var s = document.createElement('script');
      s.src = SQL_CDN + 'sql-wasm.js';
      s.async = true;
      s.onload = function () {
        if (typeof initSqlJs !== 'undefined') res(initSqlJs);
        else rej(new Error('initSqlJs missing'));
      };
      s.onerror = function () { rej(new Error('sql.js load failed')); };
      document.head.appendChild(s);
    });
  }

  function getSQL() {
    if (sqlModulePromise) return sqlModulePromise;
    sqlModulePromise = loadSqlWasm().then(function (initFn) {
      return initFn({ locateFile: function (f) { return SQL_CDN + f; } });
    });
    return sqlModulePromise;
  }

  function openOrCreateDb(SQL) {
    if (db) return Promise.resolve(db);
    return idbGet(DB_KEY).then(function (buf) {
      if (buf && buf.byteLength) {
        db = new SQL.Database(new Uint8Array(buf));
      } else {
        db = new SQL.Database();
        db.run('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
      }
      return db;
    });
  }

  function syncNow() {
    return getSQL()
      .then(openOrCreateDb)
      .then(function (d) {
        d.run('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
        for (var i = 0; i < PTW_KEYS.length; i++) {
          var k = PTW_KEYS[i];
          var v = localStorage.getItem(k);
          if (v === null) continue;
          d.run('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [k, v]);
        }
        var data = d.export();
        return idbPut(DB_KEY, data.buffer);
      })
      .catch(function (e) {
        console.warn('[ptw-sqlite]', e);
      });
  }

  function scheduleSync() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      syncNow();
    }, DEBOUNCE_MS);
  }

  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSet.call(this, key, value);
    if (KEY_SET[key]) scheduleSync();
  };

  window.ptwSyncLocalStorageToSqlite = syncNow;
  window.ptwSqliteFlush = scheduleSync;

  getSQL()
    .then(function () { return syncNow(); })
    .catch(function () { /* CDN blocked / offline */ });
})();
