/* التخزين المحلي: IndexedDB (مع احتياط localStorage) — التطبيق هو السجل الأساسي.
 * - كل إجراء يُحفظ فوراً (معاملة ذرّية) مع نسخة سابقة تلقائية للاسترجاع من التلف.
 * - الوضع التجريبي يُحفظ في مفتاح منفصل ولا يمس البيانات الحقيقية أبداً. */
(function () {
  'use strict';
  const LS = (window.LS = window.LS || {});
  const E = window.LegacyEngine;
  const DB_NAME = 'legacy-system', KV = 'kv';

  /* ---- واجهات التخزين ---- */
  function idbBackend() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('no idb'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(KV);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = (mode, fn) => new Promise((res, rej) => {
          const t = db.transaction(KV, mode), s = t.objectStore(KV); let out;
          fn(s, (v) => { out = v; });
          t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
        });
        resolve({
          kind: 'IndexedDB',
          get: (k) => tx('readonly', (s, o) => { const r = s.get(k); r.onsuccess = () => o(r.result); }),
          set: (k, v) => tx('readwrite', (s) => { s.put(v, k); }),
          del: (k) => tx('readwrite', (s) => { s.delete(k); }),
        });
      };
    });
  }
  function lsBackend() {
    const p = 'legacy:';
    return {
      kind: 'localStorage',
      get: async (k) => { const v = localStorage.getItem(p + k); return v === null ? undefined : v; },
      set: async (k, v) => { localStorage.setItem(p + k, v); },
      del: async (k) => { localStorage.removeItem(p + k); },
    };
  }

  const Store = {
    backend: null, state: null, json: '', meta: { mode: 'real', lastBackupAt: null }, problems: [], recovered: null,
    persisted: null,
    listeners: [],

    async init() {
      try { this.backend = await idbBackend(); } catch (e) { this.backend = lsBackend(); }
      try { if (navigator.storage && navigator.storage.persist) this.persisted = await navigator.storage.persist(); } catch (e) { /* اختياري */ }
      const m = await this.backend.get('meta');
      if (m) { try { Object.assign(this.meta, JSON.parse(m)); } catch (e) { /* تجاهل */ } }
      await this.load();
      return this;
    },
    key() { return this.meta.mode === 'demo' ? 'demo' : 'state'; },
    async load() {
      const key = this.key();
      let st = null;
      const tryParse = (raw) => {
        if (!raw) return null;
        try { const o = JSON.parse(raw); return E.structureOk(o) ? o : null; } catch (e) { return null; }
      };
      const raw = await this.backend.get(key);
      st = tryParse(raw);
      if (!st && raw) {                                  // تالف: نحفظه ولا نحذفه، ثم نجرّب النسخة السابقة
        await this.backend.set('corrupt_' + key + '_' + Date.now(), raw);
        const prev = tryParse(await this.backend.get(key + '_prev'));
        if (prev) { st = prev; this.recovered = 'استُعيدت النسخة التلقائية السابقة بعد اكتشاف تلف في البيانات.'; }
      }
      if (!st) { st = E.createState({ today: E.todayStr() }); }
      this.state = st;
      this.pendingEvents = this.sweep();
      await this.save();
    },
    /* إغلاق المواسم المنتهية (تلقائياً) عند فتح التطبيق أو تغير اليوم */
    sweep() {
      const r = E.runAction(this.state, {}, () => ({}));
      this.problems = E.verifyIntegrity(this.state);
      return r.events;
    },
    async save() {
      const prevJson = this.json;
      this.json = JSON.stringify(this.state);
      const key = this.key();
      if (prevJson && prevJson !== this.json) await this.backend.set(key + '_prev', prevJson);
      await this.backend.set(key, this.json);
    },
    /* تنفيذ إجراء: يعيد الحالة إلى آخر نسخة محفوظة إن فشل */
    async apply(fn) {
      let res;
      try { res = fn(this.state); }
      catch (e) { this.state = JSON.parse(this.json); throw e; }
      this.problems = E.verifyIntegrity(this.state);
      await this.save();
      return res;
    },
    async tick() {
      const events = this.sweep();
      if (events.length) await this.save();
      return events;
    },
    async saveMeta() { await this.backend.set('meta', JSON.stringify(this.meta)); },

    /* ---- النسخ الاحتياطي ---- */
    exportJson() { return E.exportBackup(this.state); },
    async markBackup() { this.meta.lastBackupAt = E.todayStr(); await this.saveMeta(); },
    async replaceWith(newState) {
      await this.backend.set('before_import', this.json);
      this.state = newState; this.sweep(); await this.save();
    },
    async mergeWith(incoming) {
      await this.backend.set('before_import', this.json);
      const merged = E.mergeStates(this.state, incoming);
      this.state = merged; this.sweep(); await this.save();
    },
    async hasBeforeImport() { return !!(await this.backend.get('before_import')); },
    async restoreBeforeImport() {
      const raw = await this.backend.get('before_import');
      if (!raw) throw new Error('لا توجد نسخة سابقة');
      const o = JSON.parse(raw);
      if (!E.structureOk(o)) throw new Error('النسخة السابقة تالفة');
      this.state = o; await this.save();
    },

    /* ---- الوضع التجريبي ---- */
    async enterDemo() {
      const demo = LS.demo.generate(E.todayStr());
      this.meta.mode = 'demo';
      await this.backend.set('demo', JSON.stringify(demo));
      await this.saveMeta();
      await this.load();
    },
    async exitDemo() {
      await this.backend.del('demo'); await this.backend.del('demo_prev');
      this.meta.mode = 'real'; await this.saveMeta();
      await this.load();
    },
    isDemo() { return this.meta.mode === 'demo'; },
    async resetAll() {
      await this.backend.set('reset_backup_' + Date.now(), this.json);
      this.state = E.createState({ today: E.todayStr() });
      this.json = ''; await this.save();
    },
  };
  LS.store = Store;
})();
