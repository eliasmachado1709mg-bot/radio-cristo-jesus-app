/* ============================================================
   MINHA BIBLIOTECA — Radio Cristo Jesus
   SISTEMA INDEPENDENTE do Player da Rádio (script.js).

   Este módulo possui:
      - Player da Biblioteca próprio (#musicAudio), com estado,
        fila, volume e controles próprios.
      - Upload de músicas (arquivos, múltiplos, drag & drop).
      - Leitura automática de metadados (jsmediatags).
      - Lista, pesquisa, filtros e ordenação.
      - Gestão de categorias e exclusão com confirmação.
      - Admin protegido por código (PIN).
   ============================================================ */
(function () {
    'use strict';

    var CFG = window.MusicConfig;
    var service = window.MusicService;

    /* ==================== Referências DOM ==================== */
    var $ = function (id) { return document.getElementById(id); };
    var navRadio = $('navRadio'),
        navLibrary = $('navLibrary'),
        libraryView = $('libraryView');
    var libAddBtn = $('libAddBtn'),
        libEmptyAddBtn = $('libEmptyAddBtn'),
        libCatManage = $('libCatManage');
    var statSongs = $('statSongs'),
        statArtists = $('statArtists'),
        statCategories = $('statCategories'),
        statStorage = $('statStorage');
    var libSearch = $('libSearch'),
        libSort = $('libSort'),
        libFilters = $('libFilters'),
        artistFilters = $('artistFilters');
    var libListWrap = $('libListWrap'),
        libList = $('libList'),
        libLoading = $('libLoading'),
        libEmpty = $('libEmpty'),
        libError = $('libError');

    /* player da biblioteca */
    var mp = $('musicAudio'),
        lpCoverImg = $('lpCoverImg'),
        lpCoverEq = $('lpCoverEq'),
        lpTitle = $('lpTitle'),
        lpArtist = $('lpArtist'),
        lpCur = $('lpCur'),
        lpDur = $('lpDur'),
        lpBar = $('lpBar'),
        lpBarFill = $('lpBarFill'),
        lpBarThumb = $('lpBarThumb'),
        lpPlay = $('lpPlay'),
        lpShuffle = $('lpShuffle'),
        lpRepeat = $('lpRepeat'),
        lpPrev = $('lpPrev'),
        lpNext = $('lpNext'),
        lpQueueBtn = $('lpQueueBtn'),
        lpVolumeBtn = $('lpVolumeBtn'),
        lpVol = $('lpVol'),
        lpVolRange = $('lpVolRange'),
        lpMetaInfo = $('lpMetaInfo'),
        libPlayer = $('libPlayer');

    /* fila */
    var queueDrawer = $('queueDrawer'),
        qdClose = $('qdClose'),
        qdClear = $('qdClear'),
        qdEmpty = $('qdEmpty'),
        qdList = $('qdList');

    /* upload */
    var uploadModal = $('uploadModal'),
        dropzone = $('dropzone'),
        dzBtn = $('dzBtn'),
        fileInput = $('fileInput'),
        uploadList = $('uploadList'),
        upSaveAll = $('upSaveAll'),
        upClose = $('upClose');

    /* edição */
    var musicModal = $('musicModal'),
        musicModalTitle = $('musicModalTitle'),
        musicForm = $('musicForm');

    /* confirmação */
    var confirmModal = $('confirmModal'),
        confirmTitle = $('confirmTitle'),
        confirmText = $('confirmText'),
        confirmCancel = $('confirmCancel'),
        confirmOk = $('confirmOk');

    /* admin */
    var adminModal = $('adminModal'),
        adminEmail = $('adminEmail'),
        adminPassword = $('adminPassword'),
        adminSubmit = $('adminSubmit');

    /* categorias */
    var categoryModal = $('categoryModal'),
        catName = $('catName'),
        catAdd = $('catAdd'),
        catList = $('catList');

    /* ==================== Ícones ==================== */
    var I = {
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
        prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zm-8.5 6l8.5-6v12z"/></svg>',
        shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
        repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
        repeatOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><line x1="12" y1="5" x2="12" y2="8"/></svg>',
        queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
        vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
        volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
        edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
        trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
        up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>',
        down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>',
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
    };

    /* ==================== Estado (totalmente separado da rádio) ==================== */
    var S = {
        songs: [],
        categories: CFG.defaultCategories.slice(),
        storageBytes: 0,
        search: '',
        filterCat: 'Todas',
        filterArtist: 'Todos',
        sort: 'recent',
        backend: 'local',

        queue: [],
        queueIndex: -1,
        currentId: null,
        isPlaying: false,
        everPlayed: false,
        repeatMode: 'off',   // off | all | one
        shuffle: false,
        muted: false,
        prevVolume: 0.8,

        uploadItems: [],
        editingSong: null,
        confirmAction: null,
        adminRequest: null
    };

    /* ==================== Utilidades ==================== */
    function showToast(msg, type) {
        if (window.showToast) { window.showToast(msg); return; }
        alert(msg);
    }

    function escapeHtml(s) { return CFG.htmlEsc(s); }

    function openModal(id) { $(id).classList.add('active'); }
    function closeModal(id) { $(id).classList.remove('active'); }

    function fileBaseName(name) {
        var idx = name.lastIndexOf('.');
        return idx > 0 ? name.slice(0, idx) : name;
    }

    function categoryOptionHTML(selected) {
        return S.categories.map(function (c) {
            return '<option value="' + escapeHtml(c) + '"' + (c === selected ? ' selected' : '') + '>' + escapeHtml(c) + '</option>';
        }).join('');
    }

    /* ==================== Navegação (abas) ==================== */
    function showRadio() {
        document.body.classList.remove('library-mode');
        navRadio.classList.add('active'); navRadio.setAttribute('aria-selected', 'true');
        navLibrary.classList.remove('active'); navLibrary.setAttribute('aria-selected', 'false');
        libraryView.classList.remove('active');
    }
    function showLibrary() {
        document.body.classList.add('library-mode');
        navLibrary.classList.add('active'); navLibrary.setAttribute('aria-selected', 'true');
        navRadio.classList.remove('active'); navRadio.setAttribute('aria-selected', 'false');
        libraryView.classList.add('active');
        refreshStats();
    }
    navRadio.addEventListener('click', showRadio);
    navLibrary.addEventListener('click', showLibrary);

    /* ==================== Admin (Appwrite email/senha) ==================== */
    function isAdminSession() {
        return CFG.storage.sessionGet('music-admin') === '1';
    }
    function setAdminSession() {
        CFG.storage.sessionSet('music-admin', '1');
    }
    function clearAdminSession() {
        CFG.storage.sessionRemove('music-admin');
    }

    function openAdminModal() {
        return new Promise(function (resolve) {
            S.adminRequest = resolve;
            if (adminEmail) adminEmail.value = '';
            if (adminPassword) adminPassword.value = '';
            openModal('adminModal');
            setTimeout(function () { if (adminEmail) adminEmail.focus(); }, 120);
        });
    }
    function closeAdminAndResolve(ok) {
        closeModal('adminModal');
        if (S.adminRequest) { S.adminRequest(ok); S.adminRequest = null; }
    }

    function failAdmin(msg) {
        if (adminPassword) {
            adminPassword.classList.add('shake');
            setTimeout(function () { adminPassword.classList.remove('shake'); }, 500);
        }
        showToast(msg || 'E-mail ou senha de administrador inválidos');
    }

    function requireAdmin() {
        if (isAdminSession()) return Promise.resolve(true);
        return openAdminModal().then(function (ok) { return ok; });
    }

    adminSubmit.addEventListener('click', submitAdmin);
    adminPassword.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') submitAdmin();
    });

    function submitAdmin() {
        var email = adminEmail.value.trim();
        var pass = adminPassword.value;
        if (!email || !pass) { failAdmin('Digite o e-mail e a senha do administrador'); return; }

        if (S.backend === 'appwrite') {
            service.authRemote(email, pass).then(function () {
                setAdminSession();
                closeAdminAndResolve(true);
                showToast('Acesso de administrador liberado');
            }, function (err) {
                failAdmin((err && err.message) ? err.message : null);
            });
        } else {
            failAdmin('Appwrite não configurado neste ambiente (modo local).');
        }
    }

    /* ==================== Confirmação ==================== */
    function askConfirm(title, text, onConfirm) {
        confirmTitle.textContent = title;
        confirmText.textContent = text;
        S.confirmAction = onConfirm;
        openModal('confirmModal');
    }
    confirmOk.addEventListener('click', function () {
        closeModal('confirmModal');
        if (S.confirmAction) { var fn = S.confirmAction; S.confirmAction = null; fn(); }
    });
    confirmCancel.addEventListener('click', function () {
        closeModal('confirmModal');
        S.confirmAction = null;
    });

    /* ==================== MODAIS: fechar ==================== */
    document.querySelectorAll('[data-close]').forEach(function (btn) {
        btn.addEventListener('click', function () { closeModal(btn.getAttribute('data-close')); });
    });
    document.querySelectorAll('.lib-modal').forEach(function (ov) {
        ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('active'); });
    });
    upClose.addEventListener('click', function () { closeModal('uploadModal'); });
    qdClose.addEventListener('click', function () { queueDrawer.classList.remove('open'); });
    function openQueue() { renderQueue(); queueDrawer.classList.add('open'); }
    lpQueueBtn.addEventListener('click', openQueue);

    /* ==================== Carregamento inicial ==================== */
    var initialized = false;
    function init() {
        if (initialized) return;
        initialized = true;
        libLoading.hidden = false;
        libListWrap.hidden = true;
        libEmpty.hidden = true;

        service.init().then(function (backend) {
            S.backend = backend;
            lpMetaInfo.textContent = backend === 'appwrite' ? 'Armazenamento online (Appwrite)' : 'Armazenamento local';
            return refresh();
        }).then(function () {
            libLoading.hidden = true;
            libListWrap.hidden = false;
            if (S.songs.length === 0) libEmpty.hidden = false;
        }).catch(function (err) {
            libLoading.hidden = true;
            libError.hidden = false;
            libError.textContent = 'Não foi possível carregar a biblioteca: ' + (err && err.message ? err.message : err);
        });
    }

    function refresh() {
        return service.list().then(function (data) {
            S.songs = data.songs || [];
            S.categories = (data.categories && data.categories.length) ? data.categories : CFG.defaultCategories.slice();
            S.storageBytes = data.storageBytes || 0;
            renderAll();
        });
    }

    function refreshStats() {
        var artists = {};
        S.songs.forEach(function (s) { if (s.artist) artists[s.artist] = true; });
        statSongs.textContent = S.songs.length;
        statArtists.textContent = Object.keys(artists).length;
        statCategories.textContent = S.categories.length;
        statStorage.textContent = CFG.formatBytes(S.storageBytes);
    }

    /* ==================== Filtros / busca / ordenação ==================== */
    function visibleSongs() {
        var out = S.songs.slice();
        if (S.filterCat !== 'Todas') {
            out = out.filter(function (s) { return s.category === S.filterCat; });
        }
        if (S.filterArtist !== 'Todos') {
            out = out.filter(function (s) { return s.artist === S.filterArtist; });
        }
        if (S.search) {
            var q = S.search.toLowerCase();
            out = out.filter(function (s) {
                return (s.title || '').toLowerCase().indexOf(q) >= 0 ||
                       (s.artist || '').toLowerCase().indexOf(q) >= 0 ||
                       (s.album || '').toLowerCase().indexOf(q) >= 0 ||
                       (s.category || '').toLowerCase().indexOf(q) >= 0;
            });
        }
        var key = S.sort;
        out.sort(function (a, b) {
            if (key === 'recent') return (b.createdAt || 0) - (a.createdAt || 0);
            if (key === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0);
            if (key === 'name') return (a.title || '').localeCompare(b.title || '', 'pt');
            if (key === 'artist') return (a.artist || '').localeCompare(b.artist || '', 'pt');
            if (key === 'category') return (a.category || '').localeCompare(b.category || '', 'pt');
            if (key === 'year') return String(b.year || '').localeCompare(String(a.year || ''), 'pt');
            return 0;
        });
        return out;
    }

    function renderFilters() {
        var chips = ['Todas'].concat(S.categories);
        libFilters.innerHTML = chips.map(function (c) {
            return '<button type="button" class="chip' + (c === S.filterCat ? ' active' : '') + '" data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
        }).join('');

        var artists = ['Todos'];
        var seen = {};
        S.songs.forEach(function (s) { if (s.artist && !seen[s.artist]) { seen[s.artist] = true; artists.push(s.artist); } });
        artistFilters.innerHTML = '<span class="chip" style="background:var(--lib-card);cursor:default;pointer-events:none">Artista:</span>' +
            '<select class="chip" id="artistSelect" aria-label="Filtrar por artista">' +
            artists.map(function (a) {
                return '<option value="' + escapeHtml(a) + '"' + (a === S.filterArtist ? ' selected' : '') + '>' + escapeHtml(a) + '</option>';
            }).join('') + '</select>';

        var sel = $('artistSelect');
        if (sel) {
            sel.addEventListener('change', function () {
                S.filterArtist = sel.value;
                if (S.filterArtist === 'Todos') {
                    // limpa chips de categoria? não, apenas renderiza
                }
                renderList();
            });
        }
    }

    libFilters.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip) return;
        var cat = chip.getAttribute('data-cat');
        S.filterCat = (cat === S.filterCat && cat === 'Todas') ? 'Todas' : cat;
        libFilters.querySelectorAll('.chip').forEach(function (c) {
            c.classList.toggle('active', c.getAttribute('data-cat') === S.filterCat);
        });
        renderList();
    });

    libSearch.addEventListener('input', function () {
        S.search = libSearch.value.trim();
        renderList();
    });
    libSort.addEventListener('change', function () {
        S.sort = libSort.value;
        renderList();
    });

    /* ==================== Capas ==================== */
    var pendingCovers = {};
    function ensureCoverUrl(song) {
        return service.getCoverUrl(song).catch(function () { return null; });
    }
    function applyCoverToRow(song) {
        if (!song || !song.id) return;
        ensureCoverUrl(song).then(function (url) {
            var img = document.querySelector('.lr-cover[data-id="' + song.id + '"] img');
            if (img && url) img.src = url;
            var qimg = document.querySelector('.qd-item[data-id="' + song.id + '"] .qd-cover img');
            if (qimg && url) qimg.src = url;
            if (song.id === S.currentId) {
                lpCoverImg.src = url || CFG.defaultCover;
            }
        });
    }

    /* ==================== Lista ==================== */
    function renderAll() {
        refreshStats();
        renderFilters();
        renderList();
    }

    function renderList() {
        var songs = visibleSongs();
        libEmpty.hidden = S.songs.length > 0;
        if (S.songs.length > 0 && songs.length === 0) {
            libList.innerHTML = '<div class="lib-empty" style="border:none;background:none" id="noMatches">Nenhuma música encontrada para os filtros aplicados.</div>';
            return;
        }
        if (songs.length === 0) {
            libList.innerHTML = '';
            return;
        }

        libList.innerHTML = songs.map(function (s, idx) {
            var isCur = s.id === S.currentId;
            var dur = CFG.formatDuration(s.duration);
            return '<div class="lib-row' + (isCur ? ' current' : '') + '" data-id="' + s.id + '" data-idx="' + idx + '" tabindex="0" role="button" aria-label="Tocar ' + escapeHtml(s.title) + '">' +
                '<div class="lr-cover" data-id="' + s.id + '">' +
                    '<img src="' + CFG.defaultCover + '" alt="Capa de ' + escapeHtml(s.title) + '">' +
                    '<span class="lr-hover">' + I.play + '</span>' +
                    '<span class="lr-current-eq" aria-hidden="true"><span></span><span></span><span></span><span></span></span>' +
                '</div>' +
                '<div class="lr-title"><div class="t">' + escapeHtml(s.title || 'Sem título') + '</div><div class="a">' + escapeHtml(s.artist || '—') + '</div></div>' +
                '<div class="lr-artist">' + escapeHtml(s.artist || '—') + '</div>' +
                '<div class="lr-album">' + escapeHtml(s.album || '—') + '</div>' +
                '<div class="lr-cat">' + escapeHtml(s.category || 'Outros') + '</div>' +
                '<div class="lr-year">' + escapeHtml(s.year || '—') + '</div>' +
                '<div class="lr-duration">' + dur + '</div>' +
                '<div class="lr-actions">' +
                    '<button class="lr-act" data-act="play" data-id="' + s.id + '" aria-label="Tocar ' + escapeHtml(s.title) + '" title="Tocar">' + I.play + '</button>' +
                    '<button class="lr-act" data-act="queue" data-id="' + s.id + '" aria-label="Adicionar à fila" title="Adicionar à fila">' + I.plus + '</button>' +
                    '<button class="lr-act" data-act="edit" data-id="' + s.id + '" aria-label="Editar" title="Editar">' + I.edit + '</button>' +
                    '<button class="lr-act danger" data-act="delete" data-id="' + s.id + '" aria-label="Excluir" title="Excluir">' + I.trash + '</button>' +
                '</div>' +
            '</div>';
        }).join('');

        songs.forEach(applyCoverToRow);
    }

    function songById(id) {
        for (var i = 0; i < S.songs.length; i++) {
            if (S.songs[i].id === id) return S.songs[i];
        }
        return null;
    }

    libList.addEventListener('click', function (e) {
        var actBtn = e.target.closest('[data-act]');
        if (actBtn) {
            e.stopPropagation();
            handleRowAction(actBtn.getAttribute('data-act'), actBtn.getAttribute('data-id'));
            return;
        }
        var row = e.target.closest('.lib-row');
        if (row) playFromRow(row, true);
    });
    libList.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var row = e.target.closest('.lib-row');
        if (row) { e.preventDefault(); playFromRow(row, true); }
    });

    function handleRowAction(action, id) {
        var song = songById(id);
        if (!song) return;
        if (action === 'play') { var idx = visibleSongs().indexOf(song); playFromRowIndex(idx >= 0 ? idx : 0); }
        else if (action === 'queue') { addToQueue(song); showToast('Música adicionada à fila'); }
        else if (action === 'edit') {
            requireAdmin().then(function (ok) {
                if (!ok) return;
                var idxE = visibleSongs().indexOf(song);
                openEditModal(idxE >= 0 ? idxE : 0);
            });
        }
        else if (action === 'delete') {
            requireAdmin().then(function (ok) {
                if (!ok) return;
                askConfirm('Tem certeza que deseja excluir esta música?', '"' + (song.title || 'Sem título') + '" será removida da biblioteca.', function () { doDeleteSong(song); });
            });
        }
    }

    /* ==================== Player da Biblioteca ==================== */
    function updatePlayerUI() {
        if (S.currentId) {
            var song = songById(S.currentId) || (S.queue[S.queueIndex]);
            if (!song) return;
            lpTitle.textContent = song.title || 'Sem título';
            lpArtist.textContent = song.artist || '—';
            ensureCoverUrl(song).then(function (url) { if (S.currentId === song.id) lpCoverImg.src = url || CFG.defaultCover; });
        } else {
            lpTitle.textContent = 'Escolha uma música';
            lpArtist.textContent = 'Minha Biblioteca';
            lpCoverImg.src = CFG.defaultCover;
        }

        lpCur.textContent = CFG.formatDuration(mp.currentTime || 0);
        lpDur.textContent = CFG.formatDuration(S.currentDuration || mp.duration || 0);

        var pct = (S.currentDuration && mp.currentTime != null) ? (mp.currentTime / S.currentDuration) * 100 : 0;
        lpBarFill.style.width = Math.min(100, Math.max(0, pct)) + '%';
        lpBarThumb.style.left = Math.min(100, Math.max(0, pct)) + '%';
        lpBar.setAttribute('aria-valuenow', Math.round(pct));

        lpPlay.innerHTML = S.isPlaying ? I.pause : I.play;
        lpPlay.setAttribute('aria-label', S.isPlaying ? 'Pausar' : 'Tocar');
        libPlayer.classList.toggle('playing', S.isPlaying);

        lpShuffle.classList.toggle('on', S.shuffle);
        lpShuffle.setAttribute('aria-pressed', S.shuffle ? 'true' : 'false');
        lpRepeat.innerHTML = S.repeatMode === 'one' ? I.repeatOne : I.repeat;
        lpRepeat.classList.toggle('on', S.repeatMode !== 'off');
        lpRepeat.setAttribute('aria-pressed', S.repeatMode !== 'off' ? 'true' : 'false');

        lpVolumeBtn.innerHTML = S.muted || mp.volume === 0 ? I.volOff : I.vol;

        // destaca a linha tocando
        document.querySelectorAll('.lib-row.current').forEach(function (r) { r.classList.remove('current'); });
        if (S.currentId) {
            var row = document.querySelector('.lib-row[data-id="' + S.currentId + '"]');
            if (row) row.classList.add('current');
        }
    }

    function playFromRow(row, enqueueRest) {
        var id = row.getAttribute('data-id');
        var songs = visibleSongs();
        var idx = -1;
        for (var i = 0; i < songs.length; i++) if (songs[i].id === id) { idx = i; break; }
        if (idx < 0) return;
        playFromRowIndex(idx);
    }

    function buildQueueFromVisible(fromIndex) {
        var v = visibleSongs();
        S.queue = v.slice(fromIndex);
        S.queueIndex = 0;
        if (S.shuffle) {
            // embaralha o restante mantendo a primeira
            var rest = S.queue.slice(1);
            for (var i = rest.length - 1; i > 0; i--) {
                var j = Math.floor(Math.random() * (i + 1));
                var t = rest[i]; rest[i] = rest[j]; rest[j] = t;
            }
            S.queue = [S.queue[0]].concat(rest);
        }
    }

    function playFromRowIndex(idx) {
        var v = visibleSongs();
        if (idx < 0 || idx >= v.length) return;
        buildQueueFromVisible(idx);
        playQueueIndex(0);
    }

    function addToQueue(song) {
        if (S.queueIndex >= 0 && S.queueIndex < S.queue.length) {
            S.queue.splice(S.queueIndex + 1, 0, song);
        } else {
            S.queue.push(song);
        }
        renderQueue();
    }

    function playQueueIndex(index) {
        if (index < 0 || index >= S.queue.length) return;
        S.queueIndex = index;
        var song = S.queue[index];
        S.currentId = song.id;

        libPlayer.classList.add('active');
        lpTitle.textContent = song.title || 'Sem título';
        lpArtist.textContent = song.artist || '—';
        ensureCoverUrl(song).then(function (url) { if (S.currentId === song.id) lpCoverImg.src = url || CFG.defaultCover; });

        service.getAudioUrl(song).then(function (url) {
            if (!url) {
                showToast('Não foi possível reproduzir esta música');
                S.isPlaying = false;
                updatePlayerUI();
                return;
            }
            if (mp.getAttribute('src') !== url) {
                mp.src = url;
            }
            mp.currentTime = 0;
            S.currentDuration = song.duration || 0;
            mp.play().then(function () {
                S.isPlaying = true;
                S.everPlayed = true;
                updatePlayerUI();
                renderQueue();
                renderList();
            }, function () {
                S.isPlaying = false;
                updatePlayerUI();
                showToast('Não foi possível reproduzir. Toque novamente para permitir o áudio.');
            });
        });
    }

    function nextIndex(manual) {
        if (S.queue.length === 0) return -1;
        if (S.shuffle && manual) {
            var r = Math.floor(Math.random() * S.queue.length);
            if (S.queue.length > 1) { while (r === S.queueIndex) r = Math.floor(Math.random() * S.queue.length); }
            return r;
        }
        var n = S.queueIndex + 1;
        if (n >= S.queue.length) {
            if (S.repeatMode === 'all') return 0;
            return -1; // fim da fila
        }
        return n;
    }

    function playNext() {
        var n = nextIndex(true);
        if (n < 0) {
            // fim da fila: para, sem tocar nada
            S.isPlaying = false;
            mp.pause();
            updatePlayerUI();
            renderQueue();
            return;
        }
        playQueueIndex(n);
    }

    function playPrev() {
        if (S.queue.length === 0) return;
        var p = S.queueIndex - 1;
        if (p < 0) {
            if (S.repeatMode === 'all') p = S.queue.length - 1;
            else { mp.currentTime = 0; return; }
        }
        playQueueIndex(p);
    }

    function togglePlayPause() {
        if (S.currentId == null) {
            var v = visibleSongs();
            if (v.length > 0) { playFromRowIndex(0); }
            return;
        }
        if (mp.paused) {
            mp.play().then(function () {
                S.isPlaying = true;
                updatePlayerUI();
            }, function () {
                showToast('Não foi possível reproduzir. Toque novamente.');
            });
        } else {
            mp.pause();
            S.isPlaying = false;
            updatePlayerUI();
        }
    }

    lpPlay.addEventListener('click', togglePlayPause);
    lpNext.addEventListener('click', playNext);
    lpPrev.addEventListener('click', playPrev);
    lpShuffle.addEventListener('click', function () {
        S.shuffle = !S.shuffle;
        updatePlayerUI();
    });
    lpRepeat.addEventListener('click', function () {
        S.repeatMode = S.repeatMode === 'off' ? 'all' : (S.repeatMode === 'all' ? 'one' : 'off');
        updatePlayerUI();
    });

    /* volume */
    var savedVol = Number(CFG.storage.get('lib-vol'));
    if (isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) { mp.volume = savedVol; lpVolRange.value = Math.round(savedVol * 100); }
    else { mp.volume = 0.8; lpVolRange.value = 80; }

    lpVolRange.addEventListener('input', function () {
        var v = lpVolRange.value / 100;
        mp.volume = v;
        S.muted = v === 0;
        CFG.storage.set('lib-vol', String(v));
        updatePlayerUI();
        if (v > 0) S.prevVolume = v;
    });
    lpVolumeBtn.addEventListener('click', function () {
        if (S.muted || mp.volume === 0) {
            mp.volume = S.prevVolume || 0.8;
            S.muted = false;
        } else {
            S.prevVolume = mp.volume;
            mp.volume = 0;
            S.muted = true;
        }
        lpVolRange.value = Math.round(mp.volume * 100);
        CFG.storage.set('lib-vol', String(mp.volume));
        updatePlayerUI();
    });

    /* progresso */
    mp.addEventListener('timeupdate', function () {
        S.currentDuration = mp.duration || S.currentDuration;
        lpCur.textContent = CFG.formatDuration(mp.currentTime || 0);
        lpDur.textContent = CFG.formatDuration(S.currentDuration);
        var pct = S.currentDuration ? (mp.currentTime / S.currentDuration) * 100 : 0;
        lpBarFill.style.width = Math.min(100, Math.max(0, pct)) + '%';
        lpBarThumb.style.left = Math.min(100, Math.max(0, pct)) + '%';
        lpBar.setAttribute('aria-valuenow', Math.round(pct));
    });
    mp.addEventListener('play', function () { S.isPlaying = true; updatePlayerUI(); });
    mp.addEventListener('pause', function () { if (!mp.ended) S.isPlaying = false; updatePlayerUI(); });
    mp.addEventListener('playing', function () { S.isPlaying = true; updatePlayerUI(); });
    mp.addEventListener('waiting', function () { /* bufferizando */ });
    mp.addEventListener('ended', function () { handleEnded(); });
    mp.addEventListener('error', function () {
        S.isPlaying = false;
        updatePlayerUI();
        showToast('Erro ao reproduzir esta música');
    });

    function handleEnded() {
        if (S.repeatMode === 'one') {
            mp.currentTime = 0;
            mp.play().catch(function () {});
            return;
        }
        playNext();
    }

    /* busca clicável na barra */
    function seekFromEvent(ev) {
        var rect = lpBar.getBoundingClientRect();
        var pos = (ev.clientX - rect.left) / rect.width;
        pos = Math.max(0, Math.min(1, pos));
        if (mp.duration) {
            mp.currentTime = pos * mp.duration;
            updatePlayerUI();
        }
    }
    lpBar.addEventListener('click', seekFromEvent);
    lpBar.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { if (mp.duration) mp.currentTime = Math.min(mp.duration, mp.currentTime + 5); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { if (mp.duration) mp.currentTime = Math.max(0, mp.currentTime - 5); }
    });

    /* ==================== Fila ==================== */
    function renderQueue() {
        if (S.queue.length === 0) { qdEmpty.classList.add('show'); qdList.innerHTML = ''; return; }
        qdEmpty.classList.remove('show');
        qdList.innerHTML = S.queue.map(function (song, idx) {
            var isCur = idx === S.queueIndex;
            return '<div class="qd-item' + (isCur ? ' current' : '') + '" data-id="' + song.id + '" data-idx="' + idx + '">' +
                '<div class="qd-cover"><img src="' + CFG.defaultCover + '" alt="Capa de ' + escapeHtml(song.title) + '"></div>' +
                '<div class="qd-info"><div class="t">' + (isCur ? '▶ ' : '') + escapeHtml(song.title || 'Sem título') + '</div><div class="a">' + escapeHtml(song.artist || '—') + '</div></div>' +
                '<div class="qd-actions">' +
                    '<button class="qd-act" data-qact="up" data-idx="' + idx + '" aria-label="Mover para cima" title="Mover para cima">' + I.up + '</button>' +
                    '<button class="qd-act" data-qact="down" data-idx="' + idx + '" aria-label="Mover para baixo" title="Mover para baixo">' + I.down + '</button>' +
                    '<button class="qd-act danger" data-qact="remove" data-idx="' + idx + '" aria-label="Remover da fila" title="Remover da fila">' + I.x + '</button>' +
                '</div>' +
            '</div>';
        }).join('');
        S.queue.forEach(function (song) {
            ensureCoverUrl(song).then(function (url) {
                if (!url) return;
                var qitem = document.querySelector('.qd-item[data-id="' + song.id + '"] .qd-cover img');
                if (qitem) qitem.src = url;
            });
        });
    }

    qdList.addEventListener('click', function (e) {
        var actBtn = e.target.closest('[data-qact]');
        if (actBtn) {
            e.stopPropagation();
            var idx = Number(actBtn.getAttribute('data-idx'));
            var act = actBtn.getAttribute('data-qact');
            if (act === 'up' && idx > 0) {
                var a = S.queue[idx - 1]; S.queue[idx - 1] = S.queue[idx]; S.queue[idx] = a;
                if (S.queueIndex === idx) S.queueIndex--;
                else if (S.queueIndex === idx - 1) S.queueIndex++;
                renderQueue();
            } else if (act === 'down' && idx < S.queue.length - 1) {
                var b = S.queue[idx + 1]; S.queue[idx + 1] = S.queue[idx]; S.queue[idx] = b;
                if (S.queueIndex === idx) S.queueIndex++;
                else if (S.queueIndex === idx + 1) S.queueIndex--;
                renderQueue();
            } else if (act === 'remove') {
                S.queue.splice(idx, 1);
                if (S.queueIndex > idx) S.queueIndex--;
                else if (S.queueIndex === idx) {
                    if (S.queue.length === 0) { S.queueIndex = -1; S.currentId = null; S.isPlaying = false; mp.pause(); libPlayer.classList.remove('active'); }
                    else {
                        if (S.queueIndex >= S.queue.length) S.queueIndex = S.queue.length - 1;
                        S.currentId = null;
                        playQueueIndex(S.queueIndex);
                    }
                }
                renderQueue();
            }
            return;
        }
        var item = e.target.closest('.qd-item');
        if (item) {
            var i = Number(item.getAttribute('data-idx'));
            playQueueIndex(i);
        }
    });

    qdClear.addEventListener('click', function () {
        S.queue = [];
        S.queueIndex = -1;
        S.currentId = null;
        mp.pause();
        S.isPlaying = false;
        libPlayer.classList.remove('active');
        renderQueue();
        updatePlayerUI();
    });

    /* ==================== UPLOAD ==================== */
    var dzOpen = false;
    libAddBtn.addEventListener('click', function () {
        requireAdmin().then(function (ok) {
            if (ok) openUploadForAdd();
        });
    });
    libEmptyAddBtn.addEventListener('click', function () {
        requireAdmin().then(function (ok) {
            if (ok) openUploadForAdd();
        });
    });

    function openUploadForAdd() {
        openModal('uploadModal');
        refreshUploadButtons();
    }

    function refreshUploadButtons() {
        var pending = S.uploadItems.filter(function (it) { return it.status === 'ready' || it.status === 'reading'; }).length;
        var sending = S.uploadItems.filter(function (it) { return it.status === 'sending'; }).length;
        upSaveAll.disabled = (pending === 0 && sending === 0);
        var saveAllLabel = upSaveAll.querySelector('span');
        if (saveAllLabel) saveAllLabel.textContent = pending > 0 ? ('Enviar todas (' + pending + ')') : (S.uploadItems.length ? 'Enviando...' : 'Enviar todas');
    }

    /* seleção de arquivos */
    dzBtn.addEventListener('click', function (e) { e.stopPropagation(); fileInput.click(); });
    dropzone.addEventListener('click', function () { fileInput.click(); });
    dropzone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
    fileInput.addEventListener('change', function () { addUploadFiles(fileInput.files); fileInput.value = ''; });

    /* drag & drop */
    ['dragenter', 'dragover'].forEach(function (ev) {
        dropzone.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.add('dragover'); });
    });
    ['dragleave', 'dragend', 'drop'].forEach(function (ev) {
        dropzone.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.remove('dragover'); });
    });
    dropzone.addEventListener('drop', function (e) {
        var files = e.dataTransfer ? e.dataTransfer.files : [];
        if (files && files.length) addUploadFiles(files);
    });

    function addUploadFiles(fileList) {
        var accepted = [];
        Array.prototype.forEach.call(fileList, function (file) {
            var ext = CFG.fileExt(file.name);
            if (CFG.extAllowed(ext, CFG.audioFormats)) {
                var item = createUploadItem(file);
                S.uploadItems.push(item);
                accepted.push(item);
            }
        });
        if (accepted.length === 0) { showToast('Formato não permitido. Use MP3, WAV, OGG, M4A ou AAC.'); return; }
        renderUploads();
        accepted.forEach(readMetadata);
    }

    function createUploadItem(file) {
        var ext = CFG.fileExt(file.name);
        return {
            uid: CFG.uid(),
            file: file,
            name: file.name,
            size: file.size,
            ext: ext,
            status: 'reading',   // reading -> ready -> sending -> done | error | cancelled
            progress: 0,
            error: '',
            abortFn: null,
            title: '',
            artist: '',
            album: '',
            category: 'Louvor',
            year: '',
            description: '',
            duration: null,
            coverBlob: null,
            coverPreview: null,
            autoCoverFromTags: false
        };
    }

    /* leitura de metadados */
    function readMetadata(item) {
        item.status = 'reading';
        updateUploadStatus(item.uid, 'Lendo metadados...');

        var base = fileBaseName(item.name);
        item.title = base;
        item.duration = null;

        var durPromise = readAudioDuration(item.file).then(function (d) { item.duration = d; });

        var tagsPromise = Promise.resolve();
        if (window.jsmediatags) {
            tagsPromise = new Promise(function (resolve) {
                try {
                    jsmediatags.read(item.file, {
                        onSuccess: function (tag) {
                            var t = tag.tags || {};
                            if (t.title) item.title = t.title;
                            if (t.artist) item.artist = t.artist;
                            if (t.album) item.album = t.album;
                            if (t.year) item.year = String(t.year);
                            if (t.picture && t.picture.data) {
                                try {
                                    var data = t.picture.data;
                                    var b64 = '';
                                    var CH = 0x8000;
                                    for (var i = 0; i < data.length; i += CH) {
                                        b64 += String.fromCharCode.apply(null, data.subarray(i, i + CH));
                                    }
                                    var mime = (t.picture.format || 'image/jpeg').split('/')[0] === 'image' ? t.picture.format : 'image/jpeg';
                                    var dataUrl = 'data:' + mime + ';base64,' + btoa(b64);
                                    item.coverPreview = dataUrl;
                                    item.autoCoverFromTags = true;
                                    fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (blob) {
                                        item.coverBlob = blob;
                                    }).catch(function () {});
                                } catch (e) { /* ignore capa */ }
                            }
                            resolve();
                        },
                        onError: function () { resolve(); }
                    });
                } catch (e) { resolve(); }
            });
        }

        Promise.all([durPromise, tagsPromise]).then(function () {
            if (item.status === 'cancelled' || item.status === 'done' || item.status === 'error') return;
            item.status = 'ready';
            updateUploadFields(item);
            renderUploads(); // renomeia título etc.
        });
    }

    function readAudioDuration(blob) {
        return new Promise(function (resolve) {
            var url = URL.createObjectURL(blob);
            var a = new Audio();
            a.preload = 'metadata';
            a.onloadedmetadata = function () { var d = a.duration; cleanup(); resolve(isFinite(d) ? d : null); };
            a.onerror = function () { cleanup(); resolve(null); };
            a.src = url;
            function cleanup() {
                URL.revokeObjectURL(url);
                a.onloadedmetadata = null;
                a.onerror = null;
            }
        });
    }

    function renderUploads() {
        if (S.uploadItems.length === 0) {
            uploadList.innerHTML = '';
            refreshUploadButtons();
            return;
        }
        uploadList.innerHTML = S.uploadItems.map(function (it) {
            return uploadItemHTML(it);
        }).join('');
        refreshUploadButtons();
        S.uploadItems.forEach(function (it) {
            updateUploadProgress(it.uid, it.progress);
            updateUploadStatus(it.uid, uploadStatusText(it));
        });
    }

    function uploadStatusText(it) {
        if (it.status === 'sending') return 'Enviando...';
        if (it.status === 'done') return 'Concluído';
        if (it.status === 'error') return 'Erro: ' + (it.error || 'falha no envio');
        if (it.status === 'cancelled') return 'Cancelado';
        if (it.status === 'reading') return 'Lendo metadados...';
        return 'Aguardando envio';
    }

    function uploadItemHTML(it) {
        var coverImg = it.coverPreview ? ('<img src="' + it.coverPreview + '" alt="Capa">') : I.audio;
        var pct = it.progress;
        return '<div class="up-item' + (it.status === 'done' ? ' done' : (it.status === 'error' ? ' error' : '')) + '" data-uid="' + it.uid + '">' +
            '<div class="up-head">' +
                '<div class="up-thumb">' + coverImg + '</div>' +
                '<div class="up-name">' +
                    '<div class="n">' + escapeHtml(it.name) + '</div>' +
                    '<div class="m">' + CFG.formatBytes(it.size) + ' • ' + it.ext.toUpperCase() + '</div>' +
                '</div>' +
                '<div class="up-tools">' +
                    '<button class="up-tool" data-utool="toggle" data-uid="' + it.uid + '" aria-label="Editar dados" title="Editar dados">' + I.edit + '</button>' +
                    '<button class="up-tool" data-utool="send" data-uid="' + it.uid + '" aria-label="Enviar" title="Enviar"' + (it.status === 'sending' ? ' disabled' : '') + '>' + I.play + '</button>' +
                    '<button class="up-tool" data-utool="retry" data-uid="' + it.uid + '" aria-label="Tentar novamente" title="Tentar novamente"' + (['sending', 'done', 'reading'].indexOf(it.status) >= 0 ? ' disabled' : '') + '>' + I.shuffle + '</button>' +
                    '<button class="up-tool danger" data-utool="cancel" data-uid="' + it.uid + '" aria-label="Cancelar" title="Cancelar"' + (it.status === 'sending' ? '' : ' disabled') + '>' + I.x + '</button>' +
                    '<button class="up-tool danger" data-utool="remove" data-uid="' + it.uid + '" aria-label="Remover da lista" title="Remover"' + (it.status === 'sending' ? ' disabled' : '') + '>' + I.trash + '</button>' +
                '</div>' +
            '</div>' +
            '<div class="up-status">' +
                '<div class="up-progress"><div class="up-progress-fill" data-id="' + it.uid + '"></div></div>' +
                '<div class="up-status-row"><span class="up-status-text" data-id="' + it.uid + '">Aguardando envio</span><span class="up-pct" data-id="' + it.uid + '">0%</span></div>' +
            '</div>' +
            '<div class="up-form" data-form="' + it.uid + '" style="' + (it._open ? 'display:flex' : 'display:none') + '">' +
                uploadFormHTML(it) +
            '</div>' +
        '</div>';
    }

    function uploadFormHTML(it) {
        return '' +
            '<div class="frm-grid">' +
                frmField('title', 'Título da música', it.title, 'text', null, it.uid) +
                frmField('artist', 'Artista', it.artist, 'text', null, it.uid) +
                frmField('album', 'Álbum', it.album, 'text', null, it.uid) +
                '<div class="frm-row"><label for="cat-' + it.uid + '">Categoria</label><select id="cat-' + it.uid + '" data-field="category" data-uid="' + it.uid + '">' + categoryOptionHTML(it.category) + '</select></div>' +
                frmField('year', 'Ano', it.year, 'text', 'inputmode="numeric" maxlength="4"', it.uid) +
            '</div>' +
            '<div class="frm-row"><label for="desc-' + it.uid + '">Descrição</label><textarea id="desc-' + it.uid + '" data-field="description" data-uid="' + it.uid + '" placeholder="Descrição opcional">' + escapeHtml(it.description) + '</textarea></div>' +
            '<div class="frm-row"><span class="frm-label">Capa da música</span>' +
                '<div class="frm-cover">' +
                    '<div class="frm-cover-preview"><img src="' + (it.coverPreview || CFG.defaultCover) + '" alt="Prévia da capa"></div>' +
                    '<div class="frm-cover-actions">' +
                        '<button type="button" class="cover-btn" data-utool="pickcover" data-uid="' + it.uid + '">Selecionar capa</button>' +
                        '<button type="button" class="cover-btn danger" data-utool="removecover" data-uid="' + it.uid + '"' + (it.coverBlob ? '' : ' disabled') + '>Remover capa</button>' +
                        '<input type="file" accept=".jpg,.jpeg,.png,.webp,image/*" data-coverinput="' + it.uid + '" hidden>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }

    function frmField(key, label, value, type, extra, uid) {
        return '<div class="frm-row"><label for="' + key + '-' + uid + '">' + escapeHtml(label) + '</label>' +
            '<input id="' + key + '-' + uid + '" type="' + type + '" value="' + escapeHtml(value) + '" data-field="' + key + '" data-uid="' + uid + '"' + (extra ? ' ' + extra : '') + '></div>';
    }

    /* helper para encontrar item por uid */
    function uploadByUid(uid) {
        for (var i = 0; i < S.uploadItems.length; i++) if (S.uploadItems[i].uid === uid) return S.uploadItems[i];
        return null;
    }

    /* delegação de eventos da lista de upload */
    uploadList.addEventListener('click', function (e) {
        var tool = e.target.closest('[data-utool]');
        if (!tool) return;
        var uid = tool.getAttribute('data-uid');
        var act = tool.getAttribute('data-utool');
        var it = uploadByUid(uid);
        if (!it) return;

        if (act === 'toggle') {
            toggleUploadForm(it);
        } else if (act === 'send') {
            if (it.status !== 'sending') sendUpload(it);
        } else if (act === 'retry') {
            if (it.status === 'error' || it.status === 'cancelled') {
                it.status = 'ready'; it.error = ''; it.progress = 0;
                renderUploads();
            }
        } else if (act === 'cancel') {
            if (it.abortFn) { try { it.abortFn(); } catch (e) { /* noop */ } }
            it.status = 'cancelled';
            it.abortFn = null;
            updateUploadStatus(it.uid, 'Cancelado');
            refreshUploadButtons();
        } else if (act === 'remove') {
            if (it.status === 'sending') return;
            if (it.coverPreview && it.coverPreview.indexOf('blob:') === 0) { try { URL.revokeObjectURL(it.coverPreview); } catch (e) { /* noop */ } }
            S.uploadItems = S.uploadItems.filter(function (x) { return x.uid !== uid; });
            renderUploads();
        } else if (act === 'pickcover') {
            var input = document.querySelector('[data-coverinput="' + uid + '"]');
            if (input) input.click();
        } else if (act === 'removecover') {
            it.coverBlob = null;
            it.coverPreview = null;
            renderUploads();
        }
    });

    uploadList.addEventListener('input', function (e) {
        var field = e.target.getAttribute('data-field');
        if (!field) return;
        var it = uploadByUid(e.target.getAttribute('data-uid'));
        if (!it) return;
        it[field] = e.target.value;
    });

    uploadList.addEventListener('change', function (e) {
        var coverInput = e.target.getAttribute('data-coverinput');
        if (coverInput && e.target.files && e.target.files[0]) {
            var it = uploadByUid(coverInput);
            if (!it) return;
            var file = e.target.files[0];
            var ext = CFG.fileExt(file.name);
            if (!CFG.extAllowed(ext, CFG.coverFormats)) { showToast('Capa deve ser JPG, PNG ou WEBP'); return; }
            it.coverBlob = file;
            if (it.coverPreview && it.coverPreview.indexOf('blob:') === 0) { try { URL.revokeObjectURL(it.coverPreview); } catch (e2) { /* noop */ } }
            it.coverPreview = URL.createObjectURL(file);
            it.autoCoverFromTags = false;
            var cmp = it.uid;
            renderUploads();
            // garante que o form continue aberto após o rerender
            var itemEl = document.querySelector('.up-item[data-uid="' + cmp + '"] .up-form');
            if (itemEl) itemEl.style.display = 'flex';
        }
    });

    function toggleUploadForm(it) {
        var form = document.querySelector('[data-form="' + it.uid + '"]');
        var parent = form ? form.parentElement : null;
        if (parent) parent.classList.toggle('details-open');
        if (form) {
            var vis = form.style.display !== 'flex';
            form.style.display = vis ? 'flex' : 'none';
            it._open = vis;
        }
    }

    function updateUploadProgress(uid, pct) {
        var fill = document.querySelector('.up-progress-fill[data-id="' + uid + '"]');
        if (fill) fill.style.width = pct + '%';
        var p = document.querySelector('.up-pct[data-id="' + uid + '"]');
        if (p) p.textContent = pct + '%';
    }
    function updateUploadStatus(uid, text, cls) {
        var el = document.querySelector('.up-status-text[data-id="' + uid + '"]');
        if (el) {
            el.textContent = text;
            el.className = 'up-status-text' + (cls ? ' ' + cls : '');
        }
    }
    function uploadStepLabel(pct) {
        if (pct < 30) return 'Preparando...';
        if (pct < 55) return 'Enviando música...';
        if (pct < 80) return 'Enviando capa...';
        if (pct < 100) return 'Salvando informações...';
        return 'Concluído';
    }
    function updateUploadFields(it) {
        var title = document.querySelector('[data-field="title"][data-uid="' + it.uid + '"]');
        if (title) title.value = it.title;
        var artist = document.querySelector('[data-field="artist"][data-uid="' + it.uid + '"]');
        if (artist) artist.value = it.artist;
        var album = document.querySelector('[data-field="album"][data-uid="' + it.uid + '"]');
        if (album) album.value = it.album;
        var year = document.querySelector('[data-field="year"][data-uid="' + it.uid + '"]');
        if (year) year.value = it.year;
    }

    function sendUpload(it) {
        it.status = 'sending';
        it.progress = 0;
        it.error = '';
        it.abortFn = null;
        renderUploads();
        updateUploadStatus(it.uid, 'Enviando...', 'sending');

        var data = {
            title: it.title || fileBaseName(it.name),
            artist: it.artist || '',
            album: it.album || '',
            category: it.category || 'Outros',
            year: it.year || '',
            description: it.description || '',
            duration: it.duration,
            fileName: it.name
        };

        var called = 0;
        var pctTimer = setInterval(function () {
            // animação suave enquanto não há progresso real
            if (it.status !== 'sending') { clearInterval(pctTimer); return; }
            called++;
            if (called <= 5) updateUploadProgress(it.uid, Math.min(it.progress, 15 + called));
        }, 200);

        var savePromise = service.saveSong({
            data: data,
            audioBlob: it.file,
            coverBlob: it.coverBlob
        }, function (pct) {
            it.progress = pct;
            it.status = 'sending';
            updateUploadProgress(it.uid, pct);
            var label = uploadStepLabel(pct);
            if (label !== it.lastStepLabel) {
                it.lastStepLabel = label;
                updateUploadStatus(it.uid, label, 'sending');
            }
        });

        it.abortFn = null;

        savePromise.then(function () {
            clearInterval(pctTimer);
            if (it.status === 'cancelled' || it.status === 'error') return;
            it.progress = 100;
            it.status = 'done';
            updateUploadProgress(it.uid, 100);
            updateUploadStatus(it.uid, 'Concluído', 'ok');
            refreshUploadButtons();
            showToast('Música adicionada com sucesso!');
            renderUploads();
            refresh();
            setTimeout(function () {
                S.uploadItems = S.uploadItems.filter(function (x) { return x.uid !== it.uid; });
                renderUploads();
            }, 1800);
        }).catch(function (err) {
            clearInterval(pctTimer);
            if (it.status === 'cancelled') return;
            it.status = 'error';
            console.error('[UPLOAD] Falha ao enviar "' + it.name + '":', err && err.stack ? err.stack : err);
            it.error = (err && err.message) ? err.message : 'Falha no envio';
            renderUploads();
            updateUploadStatus(it.uid, 'Erro: ' + it.error, 'err');
            showToast('Falha ao enviar: ' + it.error);
        });
    }

    upSaveAll.addEventListener('click', function () {
        var ready = S.uploadItems.filter(function (it) { return it.status === 'ready'; });
        if (ready.length === 0) return;
        var chain = Promise.resolve();
        ready.forEach(function (it) {
            chain = chain.then(function () { return sendUploadAsync(it); });
        });
    });

    function sendUploadAsync(it) {
        return new Promise(function (resolve) {
            // envia e resolve quando terminar (done ou error)
            var timer = setInterval(function () {
                if (it.status === 'done' || it.status === 'error' || it.status === 'cancelled') {
                    clearInterval(timer);
                    resolve();
                }
            }, 150);
            sendUpload(it);
        });
    }

    /* ==================== EDIÇÃO ==================== */
    function efieldHTML(key, label, value, type, extra) {
        return '<div class="frm-row"><label for="ef-' + key + '">' + escapeHtml(label) + '</label>' +
            '<input id="ef-' + key + '" type="' + type + '" value="' + escapeHtml(value) + '" data-efield="' + key + '"' + (extra ? ' ' + extra : '') + '></div>';
    }

    function buildEditFormHTML() {
        var s = S.editingSong;
        return '' +
            '<div class="frm-grid">' +
                efieldHTML('title', 'Título da música', s.title || '', 'text') +
                efieldHTML('artist', 'Artista', s.artist || '', 'text') +
                efieldHTML('album', 'Álbum', s.album || '', 'text') +
                '<div class="frm-row"><label for="ef-cat">Categoria</label><select id="ef-cat" data-efield="category">' + categoryOptionHTML(s.category) + '</select></div>' +
                efieldHTML('year', 'Ano', s.year || '', 'text', 'inputmode="numeric" maxlength="4"') +
                efieldHTML('duration', 'Duração (segundos, opcional)', s.duration || '', 'text', 'inputmode="numeric"') +
            '</div>' +
            '<div class="frm-row"><label for="ef-desc">Descrição</label><textarea id="ef-desc" data-efield="description" placeholder="Descrição opcional">' + escapeHtml(s.description || '') + '</textarea></div>' +
            '<div class="frm-row"><span class="frm-label">Capa da música</span>' +
                '<div class="frm-cover">' +
                    '<div class="frm-cover-preview"><img id="editCoverPreview" src="' + CFG.defaultCover + '" alt="Prévia da capa"></div>' +
                    '<div class="frm-cover-actions">' +
                        '<button type="button" class="cover-btn" id="editPickCover">Selecionar capa</button>' +
                        '<button type="button" class="cover-btn danger" id="editRemoveCover"' + (s.coverUrl ? '' : ' disabled') + '>Remover capa</button>' +
                        '<input type="file" id="editCoverInput" accept=".jpg,.jpeg,.png,.webp,image/*" hidden>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="upload-actions">' +
                '<button type="button" class="up-save-all" id="editSaveBtn">Salvar alterações</button>' +
                '<button type="button" class="up-close" data-efield="cancel">Cancelar</button>' +
            '</div>';
    }

    var editCoverBlob = null;
    var editRemoveCoverFlag = false;
    var editOriginCoverUrl = false;

    function openEditModal(idx) {
        var v = visibleSongs();
        var s = v[idx];
        if (!s) return;
        S.editingSong = s;
        editCoverBlob = null;
        editRemoveCoverFlag = false;
        editOriginCoverUrl = !!s.coverUrl;
        musicModalTitle.textContent = 'Editar música — ' + (s.title || 'Sem título');
        musicForm.innerHTML = buildEditFormHTML();
        openModal('musicModal');

        service.getCoverUrl(s).then(function (url) {
            var img = $('editCoverPreview');
            if (img && url) img.src = url;
            editOriginCoverUrl = !!url;
            var rmBtn = $('editRemoveCover');
            if (rmBtn) rmBtn.disabled = !editOriginCoverUrl;
        });

        var saveBtn = $('editSaveBtn');
        saveBtn.addEventListener('click', saveEdit);
        musicForm.querySelectorAll('[data-efield]').forEach(function (el) {
            if (el.getAttribute('data-efield') === 'cancel') {
                el.addEventListener('click', function () { closeModal('musicModal'); });
            }
        });
    }

    function collectEditData() {
        function v(key) {
            var el = document.querySelector('[data-efield="' + key + '"]');
            return el ? el.value.trim() : '';
        }
        var dur = v('duration');
        return {
            title: v('title') || 'Sem título',
            artist: v('artist'),
            album: v('album'),
            category: v('category') || 'Outros',
            year: v('year'),
            description: v('description'),
            duration: dur !== '' && isFinite(Number(dur)) ? Number(dur) : null
        };
    }

    function saveEdit() {
        var s = S.editingSong;
        var data = collectEditData();
        var saveBtn = $('editSaveBtn');
        saveBtn.disabled = true;

        service.saveSong({
            id: s.id,
            data: data,
            coverBlob: editCoverBlob || (editOriginCoverUrl && !editRemoveCoverFlag ? undefined : undefined),
            replaceCover: editRemoveCoverFlag
        }).then(function () {
            closeModal('musicModal');
            showToast('Música atualizada com sucesso!');
            refresh();
            if (s.id === S.currentId && S.queue[S.queueIndex]) {
                // atualiza dados do item atual da fila
                var qs = S.queue[S.queueIndex];
                for (var k in data) if (data.hasOwnProperty(k)) qs[k] = data[k];
                updatePlayerUI();
                renderQueue();
            }
            if (editCoverBlob) { service.releaseSongResources(s.id + '_cover'); }
        }).catch(function (err) {
            saveBtn.disabled = false;
            showToast('Erro ao atualizar: ' + (err && err.message ? err.message : 'falha'));
        });
    }

    musicForm.addEventListener('click', function (e) {
        if (e.target.closest('#editPickCover')) {
            var ci = $('editCoverInput');
            if (ci) ci.click();
        } else if (e.target.closest('#editRemoveCover')) {
            editRemoveCoverFlag = true;
            editCoverBlob = null;
            var img = $('editCoverPreview');
            if (img) img.src = CFG.defaultCover;
            var rmBtn = $('editRemoveCover');
            if (rmBtn) rmBtn.disabled = true;
        }
    });
    musicForm.addEventListener('change', function (e) {
        if (e.target && e.target.id === 'editCoverInput' && e.target.files && e.target.files[0]) {
            var file = e.target.files[0];
            var ext = CFG.fileExt(file.name);
            if (!CFG.extAllowed(ext, CFG.coverFormats)) { showToast('Capa deve ser JPG, PNG ou WEBP'); return; }
            editCoverBlob = file;
            editRemoveCoverFlag = false;
            var img = $('editCoverPreview');
            if (img) img.src = URL.createObjectURL(file);
            var rmBtn = $('editRemoveCover');
            if (rmBtn) rmBtn.disabled = false;
        }
    });

    /* ==================== EXCLUSÃO ==================== */
    function doDeleteSong(song) {
        var deletingId = song.id;
        service.deleteSong(deletingId).then(function () {
            showToast('Música excluída com sucesso!');
            service.releaseSongResources(deletingId);
            if (S.currentId === deletingId) {
                // interrompe somente a reprodução desta música
                S.currentId = null;
                S.isPlaying = false;
                mp.pause();
                mp.removeAttribute('src');
                libPlayer.classList.remove('active');
                if (S.queueIndex >= 0 && S.queue.length) {
                    S.queue.splice(S.queueIndex, 1);
                    if (S.queue.length === 0) { S.queueIndex = -1; } else { if (S.queueIndex >= S.queue.length) S.queueIndex = S.queue.length - 1; }
                    renderQueue();
                }
                updatePlayerUI();
            }
            refresh();
        }).catch(function (err) {
            showToast('Erro ao excluir: ' + (err && err.message ? err.message : 'falha'));
        });
    }

    /* ==================== CATEGORIAS ==================== */
    libCatManage.addEventListener('click', function () {
        requireAdmin().then(function (ok) {
            if (!ok) return;
            openCategoryModal();
        });
    });

    function catCounts() {
        var counts = {};
        S.songs.forEach(function (s) { counts[s.category] = (counts[s.category] || 0) + 1; });
        return counts;
    }

    function openCategoryModal() {
        renderCatList();
        openModal('categoryModal');
    }

    function renderCatList() {
        var counts = catCounts();
        service.listCategoriesRaw().then(function (raw) {
            S.catRaw = raw;
            if (!raw || raw.length === 0) {
                // usa nomes conhecidos
                catList.innerHTML = S.categories.map(function (n) {
                    return '<div class="cat-item"><span class="name">' + escapeHtml(n) + '</span><span class="count">' + (counts[n] || 0) + '</span>' +
                        '<button class="lr-act" data-catact="rename" data-name="' + escapeHtml(n) + '" aria-label="Renomear">' + I.edit + '</button>' +
                        '<button class="lr-act danger" data-catact="del" data-name="' + escapeHtml(n) + '" aria-label="Excluir">' + I.trash + '</button></div>';
                }).join('');
                return;
            }
            catList.innerHTML = raw.map(function (c) {
                return '<div class="cat-item" data-id="' + c.id + '"><span class="name">' + escapeHtml(c.name) + '</span><span class="count">' + (counts[c.name] || 0) + '</span>' +
                    '<button class="lr-act" data-catact="rename" data-id="' + c.id + '" data-name="' + escapeHtml(c.name) + '" aria-label="Renomear">' + I.edit + '</button>' +
                    '<button class="lr-act danger" data-catact="del" data-id="' + c.id + '" data-name="' + escapeHtml(c.name) + '" aria-label="Excluir">' + I.trash + '</button></div>';
            }).join('');
        }).catch(function () {
            catList.innerHTML = '<div class="lib-empty" style="border:none;background:none">Erro ao carregar categorias.</div>';
        });
    }

    catAdd.addEventListener('click', function () {
        var name = catName.value.trim();
        if (!name) { showToast('Digite o nome da categoria'); return; }
        if (S.categories.indexOf(name) >= 0) { showToast('Esta categoria já existe'); return; }
        service.saveCategory({ id: null, name: name }).then(function () {
            catName.value = '';
            showToast('Categoria criada com sucesso!');
            refresh();
            renderCatList();
        }).catch(function (err) {
            showToast('Erro ao criar categoria: ' + (err && err.message || 'falha'));
        });
    });
    catName.addEventListener('keydown', function (e) { if (e.key === 'Enter') catAdd.click(); });

    catList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-catact]');
        if (!btn) return;
        var act = btn.getAttribute('data-catact');
        var id = btn.getAttribute('data-id');
        var name = btn.getAttribute('data-name');

        if (act === 'rename') {
            var itemEl = btn.closest('.cat-item');
            var nameEl = itemEl ? itemEl.querySelector('.name') : null;
            if (!nameEl) return;
            var current = nameEl.textContent;
            nameEl.innerHTML = '<input type="text" value="' + escapeHtml(current) + '" aria-label="Novo nome da categoria">';
            var input = nameEl.querySelector('input');
            var done = function () {
                var newName = input.value.trim();
                if (newName && newName !== current) {
                    service.saveCategory({ id: id, name: newName }).then(function () {
                        showToast('Categoria atualizada com sucesso!');
                        refresh();
                        renderCatList();
                    }).catch(function (err) { showToast('Erro: ' + (err.message || 'falha')); });
                } else {
                    nameEl.textContent = current;
                }
            };
            input.focus();
            input.addEventListener('blur', done);
            input.addEventListener('keydown', function (ev) {
                if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
            });
        } else if (act === 'del') {
            var counts = catCounts();
            var using = (counts[name] || 0);
            var msg = using > 0
                ? 'Esta categoria possui ' + using + ' música(s). Elas serão movidas para "Outros".'
                : 'A categoria "' + name + '" será removida.';
            askConfirm('Excluir categoria "' + name + '"?', msg, function () {
                service.deleteCategory(id).then(function () {
                    showToast('Categoria excluída com sucesso!');
                    if (S.filterCat === name) S.filterCat = 'Todas';
                    refresh();
                    renderCatList();
                }).catch(function (err) { showToast('Erro: ' + (err.message || 'falha')); });
            });
        }
    });

    /* ==================== INICIALIZAÇÃO ==================== */
    function start() {
        renderFilters();
        libLoading.hidden = false;
        libListWrap.hidden = true;
        init();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();