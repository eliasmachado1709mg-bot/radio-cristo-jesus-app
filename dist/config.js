/* ============================================================
   CONFIG — Minha Biblioteca (Radio Cristo Jesus)
   Configuração central, carregada antes de musicService.js.
   Variáveis sensíveis NUNCA são colocadas aqui no frontend.
   A biblioteca usa o Appwrite (projeto 6a81a844001e980b65a1):
   o frontend conhece apenas ENDPOINT, PROJECT_ID, DATABASE_ID,
   TABLE_ID e os IDs dos buckets — injetados no build via VITE_.
   A API Key (APPWRITE_API_KEY) fica apenas no setup/ambiente,
   nunca no código, no navegador, dist/, Netlify ou Git.
   ============================================================ */
(function () {
    'use strict';

    // Envs do Appwrite injetadas pelo build (marcados com VITE_APPWRITE_*).
    // Em dev, o plugin do Vite também as copia de .env.local.
    var APPWRITE_ENV = (typeof window !== 'undefined' && window.__APPWRITE_ENV__)
        ? window.__APPWRITE_ENV__
        : {};

    var DEFAULTS = {
        apiBase: '/.netlify/functions',
        adminHash: null,          // mantido para compatibilidade (não usado mais)
        adminDefaultPin: '123456',// mantido para compatibilidade (não usado mais)
        appwriteConfigured: Boolean(
            APPWRITE_ENV.VITE_APPWRITE_ENDPOINT &&
            APPWRITE_ENV.VITE_APPWRITE_PROJECT_ID &&
            APPWRITE_ENV.VITE_APPWRITE_DATABASE_ID &&
            APPWRITE_ENV.VITE_APPWRITE_MUSICAS_TABLE_ID &&
            APPWRITE_ENV.VITE_APPWRITE_MUSICAS_BUCKET_ID &&
            APPWRITE_ENV.VITE_APPWRITE_CAPAS_BUCKET_ID
        ),
        appwriteEnv: APPWRITE_ENV
    };

    var AudioFormats = ['mp3', 'wav', 'ogg', 'm4a', 'aac'];
    var CoverFormats = ['jpg', 'jpeg', 'png', 'webp'];

    // Categorias iniciais definidas pelo administrador da rádio
    var DEFAULT_CATEGORIES = [
        'Louvor',
        'Adoração',
        'Gospel',
        'Sertanejo Gospel',
        'Pentecostal',
        'Infantil',
        'Instrumental',
        'Hinos',
        'Pregação',
        'Outros'
    ];

    // URL da capa padrão da Radio Cristo Jesus (arquivo local do app)
    var DEFAULT_COVER = 'logo.png';

    /* ---------- utilidades seguras de storage (Android file:// pode falhar) ---------- */
    function safeGet(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }
    function safeSet(key, value) {
        try { window.localStorage.setItem(key, value); } catch (e) { /* noop */ }
    }
    function safeRemove(key) {
        try { window.localStorage.removeItem(key); } catch (e) { /* noop */ }
    }
    function safeSessionGet(key) {
        try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
    }
    function safeSessionSet(key, value) {
        try { window.sessionStorage.setItem(key, value); } catch (e) { /* noop */ }
    }
    function safeSessionRemove(key) {
        try { sessionStorage.removeItem(key); } catch (e) { /* noop */ }
    }

    /* ---------- helpers ---------- */
    function uid() {
        var c = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) {
            var r = Math.random() * 16 | 0;
            var v = ch === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
        return c;
    }

    function sha256Hex(str, cb) {
        if (!str) { cb(null); return; }
        var enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
        if (!enc || !window.crypto || !window.crypto.subtle) {
            // fallback simples para ambientes sem WebCrypto (Android antigo)
            cb(fallbackHash(str));
            return;
        }
        var data = enc.encode(str);
        window.crypto.subtle.digest('SHA-256', data).then(function (buf) {
            var arr = new Uint8Array(buf);
            var hex = '';
            for (var i = 0; i < arr.length; i++) {
                hex += (arr[i] < 16 ? '0' : '') + arr[i].toString(16);
            }
            cb(hex);
        }, function () { cb(fallbackHash(str)); });
    }

    // hash simples (djb2) — NÃO é segurança; usado apenas como fallback de ambiente
    function fallbackHash(str) {
        var h = 5381;
        for (var i = 0; i < str.length; i++) {
            h = ((h << 5) + h) ^ str.charCodeAt(i);
        }
        for (var j = 0; j < 4000; j++) { h = ((h << 5) + h) ^ (j * 2654435761); }
        var s = (h >>> 0).toString(16);
        return 'fb_' + s + '_' + (h & 0xffff).toString(16);
    }

    function formatBytes(bytes) {
        if (!bytes && bytes !== 0) return '—';
        if (bytes === 0) return '0 B';
        var k = 1024;
        var sizes = ['B', 'KB', 'MB', 'GB'];
        var i = Math.floor(Math.log(bytes) / Math.log(k));
        var v = bytes / Math.pow(k, i);
        return (i === 0 ? v : v.toFixed(1)) + ' ' + sizes[i];
    }

    function formatDuration(sec) {
        if (!sec || !isFinite(sec) || sec <= 0) return '—';
        var s = Math.round(sec);
        var m = Math.floor(s / 60);
        s = s % 60;
        if (m >= 60) {
            var h = Math.floor(m / 60);
            m = m % 60;
            return h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        }
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function fileExt(name) {
        var idx = name.lastIndexOf('.');
        if (idx < 0) return '';
        return name.slice(idx + 1).toLowerCase();
    }

    function extAllowed(ext, formats) {
        if (!ext) return false;
        for (var i = 0; i < formats.length; i++) {
            if (formats[i] === ext) return true;
        }
        return false;
    }

    function htmlEsc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    window.MusicConfig = {
        defaults: DEFAULTS,
        audioFormats: AudioFormats,
        coverFormats: CoverFormats,
        defaultCategories: DEFAULT_CATEGORIES.slice(),
        defaultCover: DEFAULT_COVER,
        uid: uid,
        sha256Hex: sha256Hex,
        formatBytes: formatBytes,
        formatDuration: formatDuration,
        fileExt: fileExt,
        extAllowed: extAllowed,
        htmlEsc: htmlEsc,
        storage: {
            get: safeGet,
            set: safeSet,
            remove: safeRemove,
            sessionGet: safeSessionGet,
            sessionSet: safeSessionSet,
            sessionRemove: safeSessionRemove
        }
    };
})();