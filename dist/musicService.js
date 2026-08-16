/* ============================================================
   MUSIC SERVICE — Minha Biblioteca (Radio Cristo Jesus)
   Camada de serviço organizada para a biblioteca de músicas.

   Backends:
     1) LOCAL   -> IndexedDB no navegador (funciona 100% offline e
                   no aplicativo Android). Guarda os arquivos de
                   áudio e capas como Blobs (NÃO usa localStorage
                   para arquivos grandes).
     2) APPWRITE -> armazenamento remoto (projeto
                   6a81a844001e980b65a1). READ público; WRITE/
                   UPDATE/DELETE exigem sessão de administrador
                   (email/senha via Account.createEmailPasswordSession).
                   Nenhuma chave secreta fica no frontend.

   Requer: window.MusicConfig (config.js), window.RCJAppwrite
   (SDK Appwrite como IIFE clássico) e o block __APPWRITE_ENV__
   injetado pelo build (VITE_APPWRITE_*).
   ============================================================ */
(function () {
    'use strict';

    var CFG = window.MusicConfig;
    var APPWRITE = (typeof window !== 'undefined' && window.RCJAppwrite) ? window.RCJAppwrite : null;
    var AENV = (CFG.defaults && CFG.defaults.appwriteEnv) ? CFG.defaults.appwriteEnv : {};

    var DB_NAME = 'radio-music-library';
    var DB_VERSION = 1;
    var STORE_SONGS = 'songs';
    var STORE_FILES = 'files';
    var STORE_CATS = 'categories';

    /* ==================== IndexedDB helpers ==================== */
    function idbOpen() {
        return new Promise(function (resolve, reject) {
            var req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = function (e) {
                var db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_SONGS)) db.createObjectStore(STORE_SONGS, { keyPath: 'id' });
                if (!db.objectStoreNames.contains(STORE_FILES)) db.createObjectStore(STORE_FILES, { keyPath: 'id' });
                if (!db.objectStoreNames.contains(STORE_CATS)) db.createObjectStore(STORE_CATS, { keyPath: 'id' });
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error || new Error('Falha ao abrir o banco local')); };
        });
    }
    function idbGet(db, store, key) {
        return new Promise(function (resolve, reject) {
            var tx = db.transaction(store, 'readonly');
            var rq = tx.objectStore(store).get(key);
            rq.onsuccess = function () { resolve(rq.result || null); };
            rq.onerror = function () { reject(rq.error); };
        });
    }
    function idbAll(db, store) {
        return new Promise(function (resolve, reject) {
            var tx = db.transaction(store, 'readonly');
            var rq = tx.objectStore(store).getAll();
            rq.onsuccess = function () { resolve(rq.result || []); };
            rq.onerror = function () { reject(rq.error); };
        });
    }
    function idbPut(db, store, value) {
        return new Promise(function (resolve, reject) {
            var tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).put(value);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error); };
        });
    }
    function idbDelete(db, store, key) {
        return new Promise(function (resolve, reject) {
            var tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).delete(key);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error); };
        });
    }
    function seedLocalCategories() {
        return getDB().then(function (db) {
            return idbAll(db, STORE_CATS).then(function (rows) {
                if (rows && rows.length) return null;
                var cats = CFG.defaultCategories.map(function (name) {
                    return { id: CFG.uid(), name: name, createdAt: Date.now() };
                });
                return Promise.all(cats.map(function (c) { return idbPut(db, STORE_CATS, c); }));
            });
        });
    }

    /* ==================== Estado ==================== */
    var backend = null;          // 'local' | 'appwrite' | 'unknown'
    var client = null;           // Appwrite Client (sem chaves secretas)
    var account = null;          // Account (login/sessão do admin)
    var databases = null;        // Databases (docs da biblioteca)
    var storage = null;          // Storage (MP3 e capas)
    var dbPromise = null;
    var objectUrlCache = {};     // id -> objectURL (cover/audio)

    function getDB() {
        if (!dbPromise) dbPromise = idbOpen();
        return dbPromise;
    }

    function isRemote() { return backend === 'appwrite'; }

    function awConfig() {
        var cfg = [
            AENV.VITE_APPWRITE_ENDPOINT,
            AENV.VITE_APPWRITE_PROJECT_ID,
            AENV.VITE_APPWRITE_DATABASE_ID,
            AENV.VITE_APPWRITE_MUSICAS_TABLE_ID,
            AENV.VITE_APPWRITE_MUSICAS_BUCKET_ID,
            AENV.VITE_APPWRITE_CAPAS_BUCKET_ID
        ];
        for (var i = 0; i < cfg.length; i++) {
            if (!cfg[i]) return null;
        }
        return {
            endpoint: cfg[0],
            projectId: cfg[1],
            databaseId: cfg[2],
            musicasTable: cfg[3],
            musicasBucket: cfg[4],
            capasBucket: cfg[5]
        };
    }

    // Garante que quem escreve esteja autenticado no Appwrite.
    function ensureAdmin() {
        if (!account) return Promise.reject(new Error('Appwrite não configurado'));
        return account.getSession({ sessionId: 'current' }).then(function () {
            return true;
        }, function () {
            return Promise.reject(new Error('Sessão expirada. Entre novamente como administrador.'));
        });
    }

    /* ==================== INIT ==================== */
    function init() {
        var cfg = awConfig();
        if (APPWRITE && cfg) {
            try {
                client = new APPWRITE.Client().setEndpoint(cfg.endpoint).setProject(cfg.projectId);
                account = new APPWRITE.Account(client);
                databases = new APPWRITE.Databases(client);
                storage = new APPWRITE.Storage(client);
                backend = 'appwrite';
                // categorias locais são mantidas (etiquetas de filtro/gestão)
                return seedLocalCategories().then(function () { return backend; }, function () { return backend; });
            } catch (e) {
                console.warn('[MUSICA] Não foi possível iniciar o Appwrite:', e);
            }
        }
        // Fallback 100% local (ex.: build sem envs ou arquivo file:// sem rede).
        backend = 'local';
        return seedLocalCategories().then(function () { return backend; }, function () { return backend; });
    }

    /* ==================== LOCAL backend ==================== */
    function normalizeLocalSong(row) {
        return {
            id: row.id,
            title: row.title || '',
            artist: row.artist || '',
            album: row.album || '',
            category: row.category || 'Outros',
            year: row.year || '',
            description: row.description || '',
            fileName: row.fileName || '',
            duration: row.duration || null,
            createdAt: row.createdAt || Date.now(),
            updatedAt: row.updatedAt || row.createdAt || Date.now(),
            hasAudio: true
        };
    }

    function localList() {
        return getDB().then(function (db) {
            return Promise.all([idbAll(db, STORE_SONGS), idbAll(db, STORE_CATS), idbAll(db, STORE_FILES)]).then(function (res) {
                var rows = res[0];
                var catRows = res[1].sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
                var fileRows = res[2];
                var songs = rows.map(normalizeLocalSong).sort(function (a, b) { return b.createdAt - a.createdAt; });
                var cats = catRows.map(function (c) { return c.name; });
                var storageBytes = 0;
                fileRows.forEach(function (f) {
                    if (f.audioBlob) storageBytes += f.audioBlob.size || 0;
                    if (f.coverBlob) storageBytes += f.coverBlob.size || 0;
                });
                return { songs: songs, categories: cats, storageBytes: storageBytes };
            });
        });
    }

    function localGetFile(id) {
        return getDB().then(function (db) { return idbGet(db, STORE_FILES, id); });
    }

    function localGetAudioUrl(song) {
        if (objectUrlCache[song.id]) return Promise.resolve(objectUrlCache[song.id]);
        return localGetFile(song.id).then(function (file) {
            if (file && file.audioBlob) {
                var url = URL.createObjectURL(file.audioBlob);
                objectUrlCache[song.id] = url;
                return url;
            }
            return null;
        });
    }

    function localGetCoverUrl(song) {
        if (objectUrlCache[song.id + '_cover']) return Promise.resolve(objectUrlCache[song.id + '_cover']);
        return localGetFile(song.id).then(function (file) {
            if (file && file.coverBlob) {
                var url = URL.createObjectURL(file.coverBlob);
                objectUrlCache[song.id + '_cover'] = url;
                return url;
            }
            return null;
        });
    }

    function localSave(input, onProgress) {
        var id = input.id || CFG.uid();
        var data = input.data || {};
        var now = Date.now();

        return getDB().then(function (db) {
            return Promise.all([
                idbGet(db, STORE_FILES, id),
                idbGet(db, STORE_SONGS, id)
            ]).then(function (r) {
                var prevFile = r[0] || {};
                var prevRow = r[1] || {};

                var audioBlob = input.audioBlob || prevFile.audioBlob || null;
                var coverBlob;
                if (input.coverBlob) coverBlob = input.coverBlob;
                else if (input.replaceCover) coverBlob = null;
                else coverBlob = prevFile.coverBlob || null;

                var file = { id: id, audioBlob: audioBlob, coverBlob: coverBlob };

                var row = {
                    id: id,
                    title: data.title || prevRow.title || '',
                    artist: data.artist || prevRow.artist || '',
                    album: data.album || prevRow.album || '',
                    category: data.category || prevRow.category || 'Outros',
                    year: data.year || prevRow.year || '',
                    description: data.description || prevRow.description || '',
                    fileName: data.fileName || prevRow.fileName || (input.audioBlob ? (input.audioBlob.name || '') : ''),
                    duration: (data.duration != null && data.duration !== '') ? data.duration : (prevRow.duration || null),
                    createdAt: prevRow.createdAt || now,
                    updatedAt: now
                };

                if (onProgress) onProgress(40);

                var tasks = [];
                if (input.audioBlob || input.coverBlob || input.replaceCover) {
                    tasks.push(idbPut(db, STORE_FILES, file));
                }
                tasks.push(idbPut(db, STORE_SONGS, row));

                return Promise.all(tasks).then(function () {
                    if (onProgress) onProgress(100);
                    return normalizeLocalSong(row);
                });
            });
        });
    }

    function localDelete(id) {
        return getDB().then(function (db) {
            return Promise.all([
                idbDelete(db, STORE_FILES, id),
                idbDelete(db, STORE_SONGS, id)
            ]).then(function () {
                if (objectUrlCache[id]) { URL.revokeObjectURL(objectUrlCache[id]); delete objectUrlCache[id]; }
                if (objectUrlCache[id + '_cover']) { URL.revokeObjectURL(objectUrlCache[id + '_cover']); delete objectUrlCache[id + '_cover']; }
            });
        });
    }

    function localCatList() {
        return getDB().then(function (db) { return idbAll(db, STORE_CATS); }).then(function (rows) {
            return rows.sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
        });
    }
    function localCatCreate(name) {
        return getDB().then(function (db) { return idbPut(db, STORE_CATS, { id: CFG.uid(), name: name, createdAt: Date.now() }); });
    }
    function localCatUpdate(id, name) {
        return getDB().then(function (db) {
            return idbGet(db, STORE_CATS, id).then(function (c) {
                if (!c) return;
                var oldName = c.name;
                c.name = name;
                // atualiza as músicas locais que usam a antiga categoria
                return idbAll(db, STORE_SONGS).then(function (rows) {
                    var tasks = [];
                    rows.forEach(function (row) {
                        if (row.category === oldName) {
                            row.category = name;
                            tasks.push(idbPut(db, STORE_SONGS, row));
                        }
                    });
                    tasks.push(idbPut(db, STORE_CATS, c));
                    return Promise.all(tasks);
                });
            });
        });
    }
    function localCatDelete(id) {
        return getDB().then(function (db) {
            return idbGet(db, STORE_CATS, id).then(function (c) {
                var tasks = [idbDelete(db, STORE_CATS, id)];
                if (c) {
                    // move as músicas locais da categoria excluída para "Outros"
                    return idbAll(db, STORE_SONGS).then(function (rows) {
                        rows.forEach(function (row) {
                            if (row.category === c.name) {
                                row.category = 'Outros';
                                tasks.push(idbPut(db, STORE_SONGS, row));
                            }
                        });
                        return Promise.all(tasks);
                    });
                }
                return Promise.all(tasks);
            });
        });
    }

    /* ==================== APPWRITE backend ==================== */
    function normalizeRemoteSong(doc) {
        return {
            id: doc.$id,
            title: doc.titulo || '',
            artist: doc.artista || '',
            album: doc.album || '',
            category: doc.categoria || 'Outros',
            year: (doc.ano != null && doc.ano !== '') ? String(doc.ano) : '',
            description: doc.descricao || '',
            fileName: doc.arquivo_nome || '',
            duration: doc.duracao || null,
            createdAt: doc.$createdAt ? new Date(doc.$createdAt).getTime() : Date.now(),
            updatedAt: doc.$updatedAt ? new Date(doc.$updatedAt).getTime() : Date.now(),
            audioUrl: doc.arquivo_url || null,
            coverUrl: doc.capa_url || null,
            hasAudio: !!doc.arquivo_url,
            tamanhoBytes: doc.tamanho != null ? Number(doc.tamanho) : null,
            arquivoId: doc.arquivo_id || null,
            capaId: doc.capa_id || null
        };
    }

    function fetchAllDocs() {
        var all = [];
        var limit = 100;
        return (function page(offset) {
            return databases.listDocuments({
                databaseId: awConfig().databaseId,
                collectionId: awConfig().musicasTable,
                queries: [APPWRITE.Query.orderDesc('$createdAt'), APPWRITE.Query.limit(limit), APPWRITE.Query.offset(offset)]
            }).then(function (res) {
                var docs = (res && res.documents) || [];
                all = all.concat(docs);
                if (docs.length < limit || all.length >= 1000) return all;
                return page(offset + docs.length);
            });
        })(0);
    }

    function remoteList() {
        return Promise.all([fetchAllDocs(), localCatList()]).then(function (res) {
            var docs = res[0];
            var localCats = res[1];
            var songs = docs.map(normalizeRemoteSong).sort(function (a, b) { return b.createdAt - a.createdAt; });

            var catMap = {};
            CFG.defaultCategories.forEach(function (n) { catMap[n] = true; });
            (localCats || []).forEach(function (c) { catMap[c.name] = true; });
            songs.forEach(function (s) { if (s.category) catMap[s.category] = true; });
            var categories = Object.keys(catMap).sort();

            var storageBytes = 0;
            songs.forEach(function (s) { if (s.tamanhoBytes) storageBytes += s.tamanhoBytes; });

            return { songs: songs, categories: categories, storageBytes: storageBytes };
        });
    }

    function remoteListCategories() {
        return localCatList(); // etiquetas locais; os docs remotos são somadas no list()
    }

    function remoteAuth(email, password) {
        if (!account) return Promise.reject(new Error('Appwrite não configurado'));
        return account.createEmailPasswordSession({ email: email, password: password }).then(function (session) {
            return session;
        }, function (err) {
            var code = err && err.code;
            var type = err && err.type;
            var msg = (err && err.message) ? err.message : '';
            console.error('[LOGIN] Falha no login (code=' + code + ', type=' + type + '):', msg || err);
            if (code === 401 || type === 'user_invalid_credentials' || /invalid credentials|not found/i.test(msg)) {
                throw new Error('E-mail ou senha inválidos. Confira se a conta existe e possui e-mail cadastrado.');
            }
            if (!code && (!msg || /network|fetch|cors|load/i.test(msg))) {
                throw new Error('Não foi possível conectar ao Appwrite (rede ou origem não liberada no projeto).');
            }
            throw new Error(msg || ('Não foi possível entrar como administrador (código ' + (code || '?') + ')'));
        });
    }

    // Relatório de progresso em etapas para o upload remoto.
    function stepReporter(onProgress) {
        var base = 0; // 0..1 sobre a faixa [min, max] da etapa
        function report(min, max, frac) {
            if (!onProgress) return;
            var pct = Math.round(min + (max - min) * Math.max(0, Math.min(1, frac)));
            onProgress(pct);
        }
        return {
            prepare: function () { if (onProgress) onProgress(5); },
            audio: function (frac) { report(10, 45, frac); },
            capa: function (frac) { report(55, 75, frac); },
            db: function () { if (onProgress) onProgress(85); },
            done: function () { if (onProgress) onProgress(100); }
        };
    }

    // Constrói um erro com contexto da operação, SEM mascarar a mensagem real.
    function opError(step, err) {
        var raw = (err && err.message) ? err.message : String(err || '(sem detalhes)');
        var e = new Error('[' + step + '] ' + raw);
        e.operation = step;
        e.source = 'musicService.js:remoteSave';
        return e;
    }

    function remoteSave(input, onProgress) {
        var data = input.data || {};
        var id = input.id || null;
        var audioFile = input.audioBlob || null;
        var coverFile = input.coverBlob || null;
        var cfg = awConfig();
        var steps = stepReporter(onProgress);
        var uploaded = []; // uploads deste salvamento (para rollback em qualquer falha)

        function cleanupUploads() {
            return uploaded.reduce(function (p, u) {
                return p.then(function () {
                    return storage.deleteFile({ bucketId: u.bucket, fileId: u.fileId }).catch(function (delErr) {
                        console.error('[UPLOAD] Falha ao excluir arquivo órfão (bucket=' + u.bucket + ', fileId=' + u.fileId + '):', delErr && delErr.message ? delErr.message : delErr);
                    });
                });
            }, Promise.resolve());
        }

        function uploadFile(bucketId, file, step, onProgressCb) {
            return storage.createFile({
                bucketId: bucketId,
                fileId: APPWRITE.ID.unique(),
                file: file,
                onProgress: onProgressCb
            }).then(function (f) {
                uploaded.push({ bucket: bucketId, fileId: f.$id });
                return f;
            });
        }

        steps.prepare();
        // Música nova SEM arquivo MP3 não pode ser salva (evita registro no
        // Database apontando para um Storage vazio).
        if (!id && !audioFile) {
            return Promise.reject(new Error('[Validação] Selecione um arquivo MP3 para adicionar a música.'));
        }
        return ensureAdmin().then(function () {
            // 1) MP3 -> Appwrite Storage (obrigatório antes do INSERT)
            var audioPromise = audioFile
                ? uploadFile(cfg.musicasBucket, audioFile, 'Storage: upload do MP3', function (p) { steps.audio(p ? p.progress / 100 : 0); })
                : Promise.resolve(null);

            return audioPromise.then(function (fAudio) {
                // 2) Capa -> Appwrite Storage (opcional; mesmo bucket por limitação do plano)
                var capaPromise = coverFile
                    ? uploadFile(cfg.capasBucket, coverFile, 'Storage: upload da capa', function (p) { steps.capa(p ? p.progress / 100 : 0); })
                    : Promise.resolve(null);

                return capaPromise.then(function (fCapa) {
                    steps.db();

                    var payload = {
                        titulo: String(data.title || '').slice(0, 1000),
                        artista: String(data.artist || '').slice(0, 500),
                        album: String(data.album || '').slice(0, 500),
                        categoria: String(data.category || 'Outros').slice(0, 500),
                        descricao: String(data.description || '').slice(0, 1000)
                    };

                    // ano (inteiro; vazio vira null)
                    if (data.year !== '' && data.year != null && isFinite(Number(data.year))) {
                        payload.ano = Number(data.year);
                    } else {
                        payload.ano = null;
                    }
                    // duração (inteiro em segundos; opcional)
                    if (data.duration !== '' && data.duration != null && isFinite(Number(data.duration))) {
                        payload.duracao = Math.round(Number(data.duration));
                    } else {
                        payload.duracao = null;
                    }
                    // tamanho em bytes (só quando há novo arquivo de áudio)
                    if (audioFile) payload.tamanho = audioFile.size || null;

                    // ativo (obrigatório; novo registro sempre true)
                    if (!id) payload.ativo = true;
                    else if (data.ativo != null) payload.ativo = !!data.ativo;

                    if (fAudio) {
                        payload.arquivo_id = fAudio.$id;
                        payload.arquivo_url = storage.getFileView({ bucketId: cfg.musicasBucket, fileId: fAudio.$id });
                    }
                    if (fCapa) {
                        payload.capa_id = fCapa.$id;
                        payload.capa_url = storage.getFileView({ bucketId: cfg.capasBucket, fileId: fCapa.$id });
                    }
                    if (input.replaceCover) {
                        payload.capa_id = null;
                        payload.capa_url = null;
                    }

                    var savePromise;
                    if (id) {
                        savePromise = databases.updateDocument({
                            databaseId: cfg.databaseId,
                            collectionId: cfg.musicasTable,
                            documentId: id,
                            data: payload
                        });
                    } else {
                        savePromise = databases.createDocument({
                            databaseId: cfg.databaseId,
                            collectionId: cfg.musicasTable,
                            documentId: APPWRITE.ID.unique(),
                            data: payload
                        });
                    }

                    return savePromise.then(function (doc) {
                        steps.done();
                        return normalizeRemoteSong(doc);
                    }, function (dbErr) {
                        // O INSERT falhou: remove os arquivos recém-enviados e mostra o erro real.
                        var ctx = opError('Database: INSERT', dbErr);
                        console.error('[UPLOAD] INSERT falhou. Removendo arquivos recém-enviados:', uploaded.map(function (u) { return u.fileId; }));
                        return cleanupUploads().then(function () {
                            throw ctx;
                        });
                    });
                }, function (capaErr) {
                    // A capa falhou depois do MP3 ter ido ao Storage: remove o MP3 (e nada mais) e mostra o erro real.
                    console.error('APPWRITE STORAGE ERROR', { code: capaErr && capaErr.code, type: capaErr && capaErr.type, message: capaErr && capaErr.message });
                    var ctx = opError('Storage: upload da capa', capaErr);
                    console.error('[UPLOAD] Envio da capa falhou. Removendo arquivos recém-enviados:', uploaded.map(function (u) { return u.fileId; }));
                    return cleanupUploads().then(function () {
                        throw ctx;
                    });
                });
            }, function (audioErr) {
                console.error('APPWRITE STORAGE ERROR', { code: audioErr && audioErr.code, type: audioErr && audioErr.type, message: audioErr && audioErr.message });
                throw opError('Storage: upload do MP3', audioErr);
            });
        }, function (adminErr) {
            throw opError('Sessão administrador', adminErr);
        });
    }

    function remoteDelete(id) {
        var cfg = awConfig();
        return ensureAdmin().then(function () {
            // 1) Lê o registro para conhecer os arquivos vinculados (tolerante a 404).
            return databases.getDocument({
                databaseId: cfg.databaseId,
                collectionId: cfg.musicasTable,
                documentId: id
            }).then(function (doc) { return doc; }, function () { return null; }).then(function (doc) {
                // 2) Exclui o registro.
                return databases.deleteDocument({
                    databaseId: cfg.databaseId,
                    collectionId: cfg.musicasTable,
                    documentId: id
                }).then(function () {
                    // 3) Exclui MP3 e capa (best-effort, não derruba a exclusão).
                    var tasks = [];
                    if (doc && doc.arquivo_id) {
                        tasks.push(storage.deleteFile({ bucketId: cfg.musicasBucket, fileId: doc.arquivo_id }).catch(function () { /* noop */ }));
                    }
                    if (doc && doc.capa_id) {
                        tasks.push(storage.deleteFile({ bucketId: cfg.capasBucket, fileId: doc.capa_id }).catch(function () { /* noop */ }));
                    }
                    return Promise.all(tasks);
                });
            });
        });
    }

    /* ==================== API pública ==================== */
    var MusicService = {
        init: init,
        isRemote: isRemote,
        getBackendName: function () { return backend; },

        setAuthToken: function () { /* autenticação agora é sessão Appwrite; mantido por compatibilidade */ },
        getAuthToken: function () { return ''; },
        authRemote: remoteAuth,
        isAdminReady: function () {
            return ensureAdmin().then(function () { return true; }, function () { return false; });
        },
        getAppwriteClient: function () { return client; },
        getAppwriteEnv: function () { return AENV; },

        list: function () {
            return isRemote() ? remoteList() : localList();
        },
        getAudioUrl: function (song) {
            if (isRemote()) return Promise.resolve(song.audioUrl || null);
            return localGetAudioUrl(song);
        },
        getCoverUrl: function (song) {
            if (isRemote()) return Promise.resolve(song.coverUrl || null);
            return localGetCoverUrl(song);
        },
        saveSong: function (input, onProgress) {
            return isRemote() ? remoteSave(input, onProgress) : localSave(input, onProgress);
        },
        deleteSong: function (id) {
            return isRemote() ? remoteDelete(id) : localDelete(id);
        },
        saveCategory: function (cat) {
            return cat.id ? localCatUpdate(cat.id, cat.name) : localCatCreate(cat.name);
        },
        deleteCategory: function (id) {
            return localCatDelete(id);
        },
        listCategoriesRaw: function () {
            return isRemote() ? remoteListCategories() : localCatList();
        },
        releaseSongResources: function (id) {
            if (objectUrlCache[id]) { try { URL.revokeObjectURL(objectUrlCache[id]); } catch (e) { /* noop */ } delete objectUrlCache[id]; }
            if (objectUrlCache[id + '_cover']) { try { URL.revokeObjectURL(objectUrlCache[id + '_cover']); } catch (e) { /* noop */ } delete objectUrlCache[id + '_cover']; }
        }
    };

    window.MusicService = MusicService;
})();