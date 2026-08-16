const STREAM_URL = 'https://stream.zeno.fm/vsakxh2truhvv';
const METADATA_URL = 'https://meta.stream.zeno.fm/ksq741dn4przz';
const WHATSAPP_NUMBER = '5500000000000';

const verses = [
    { text: '"Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito..."', ref: 'João 3:16' },
    { text: '"O Senhor é o meu pastor; nada me faltará."', ref: 'Salmos 23:1' },
    { text: '"Em tudo dai graças, porque esta é a vontade de Deus."', ref: '1 Tessalonicenses 5:18' },
    { text: '"Confia no Senhor de todo o teu coração."', ref: 'Provérbios 3:5' },
    { text: '"Eu posso todas as coisas naquele que me fortalece."', ref: 'Filipenses 4:13' },
    { text: '"O Senhor lutará por vós, e vós estareis quietos."', ref: 'Êxodo 14:14' },
    { text: '"Ainda que eu andasse no vale da sombra da morte, não temeria nada."', ref: 'Salmos 23:4' },
    { text: '"Buscai primeiro o Reino de Deus e a sua justiça."', ref: 'Mateus 6:33' },
    { text: '"Tudo posso naquele que me fortalece."', ref: 'Filipenses 4:13' },
    { text: '"O amor é paciente, o amor é bondoso."', ref: '1 Coríntios 13:4' },
    { text: '"Deem-me a vossa paz; não vo-la dou como o mundo a dá."', ref: 'João 14:27' },
    { text: '"O Senhor é a minha luz e a minha salvação."', ref: 'Salmos 27:1' },
];

const audio = document.getElementById('audioPlayer');
const playBtn = document.getElementById('playBtn');
const iconPlay = playBtn.querySelector('.icon-play');
const iconPause = playBtn.querySelector('.icon-pause');
const volumeBtn = document.getElementById('volumeBtn');
const volumePanel = document.getElementById('volumePanel');
const volumeRange = document.getElementById('volumeRange');
const liveBadge = document.getElementById('liveBadge');
const songTitle = document.getElementById('songTitle');
const artistName = document.getElementById('artistName');
const shareBtn = document.getElementById('shareBtn');
const disc = document.getElementById('disc');
const equalizer = document.getElementById('equalizer');
const eqBars = equalizer.querySelectorAll('.eq-bar');
const themeBtn = document.getElementById('themeBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const fullscreenPlayer = document.getElementById('fullscreenPlayer');
const fsClose = document.getElementById('fsClose');
const fsPlayBtn = document.getElementById('fsPlayBtn');
const fsShareBtn = document.getElementById('fsShareBtn');
const fsVolumeBtn = document.getElementById('fsVolumeBtn');
const fsVolumePanel = document.getElementById('fsVolumePanel');
const fsVolumeRange = document.getElementById('fsVolumeRange');
const fsTitle = document.getElementById('fsTitle');
const fsArtist = document.getElementById('fsArtist');
const fsLiveBadge = document.getElementById('fsLiveBadge');
const fsDisc = document.getElementById('fsDisc');
const fsVisualizer = document.getElementById('fsVisualizer');
const fsBars = fsVisualizer.querySelectorAll('.fs-bar');
const fsHistoryList = document.getElementById('fsHistoryList');
const prayerBtn = document.getElementById('prayerBtn');
const prayerModal = document.getElementById('prayerModal');
const modalClose = document.getElementById('modalClose');
const prayerInput = document.getElementById('prayerInput');
const prayerName = document.getElementById('prayerName');
const prayerSend = document.getElementById('prayerSend');
const verseShareBtn = document.getElementById('verseShareBtn');
const verseText = document.getElementById('verseText');
const toast = document.getElementById('toast');
const toastText = document.getElementById('toastText');
const particlesCanvas = document.getElementById('particles');

let isPlaying = false;
let eqInterval = null;
let fsEqInterval = null;
let metadataInterval = null;
let history = [];
let isLightTheme = false;

audio.volume = volumeRange.value / 100;

// ===== PARTICLES =====
function initParticles() {
    const ctx = particlesCanvas.getContext('2d');
    let w, h, particles = [];

    function resize() {
        w = particlesCanvas.width = window.innerWidth;
        h = particlesCanvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 40; i++) {
        particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 2 + 0.5,
            dx: (Math.random() - 0.5) * 0.3,
            dy: (Math.random() - 0.5) * 0.3,
            o: Math.random() * 0.3 + 0.1
        });
    }

    function draw() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(168, 133, 247, ${p.o})`;
            ctx.fill();
            p.x += p.dx;
            p.y += p.dy;
            if (p.x < 0 || p.x > w) p.dx *= -1;
            if (p.y < 0 || p.y > h) p.dy *= -1;
        });
        requestAnimationFrame(draw);
    }

    draw();
}

// ===== TOAST =====
function showToast(msg) {
    toastText.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== THEME =====
function loadTheme() {
    const saved = localStorage.getItem('radio-theme');
    if (saved === 'light') {
        isLightTheme = true;
        document.body.classList.add('light');
        themeBtn.querySelector('.icon-sun').style.display = 'none';
        themeBtn.querySelector('.icon-moon').style.display = 'block';
    }
}

themeBtn.addEventListener('click', () => {
    isLightTheme = !isLightTheme;
    document.body.classList.toggle('light', isLightTheme);
    themeBtn.querySelector('.icon-sun').style.display = isLightTheme ? 'none' : 'block';
    themeBtn.querySelector('.icon-moon').style.display = isLightTheme ? 'block' : 'none';
    localStorage.setItem('radio-theme', isLightTheme ? 'light' : 'dark');
});

// ===== VERSÍCULO =====
function loadVerse() {
    const day = new Date().getDate() % verses.length;
    const v = verses[day];
    verseText.textContent = `${v.text} — ${v.ref}`;
}

verseShareBtn.addEventListener('click', async () => {
    const v = verses[new Date().getDate() % verses.length];
    const msg = `✝ Versículo do dia\n\n${v.text}\n${v.ref}\n\nRádio Cristo Jesus`;
    try {
        if (navigator.share) {
            await navigator.share({ title: 'Versículo do dia', text: msg });
        } else {
            window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
        }
        showToast('Versículo compartilhado!');
    } catch (e) {}
});

// ===== PLAYER =====
function togglePlay() {
    if (isPlaying) {
        audio.pause();
    } else {
        audio.src = STREAM_URL;
        audio.load();
        audio.play().catch(() => {});
    }
}

playBtn.addEventListener('click', togglePlay);
fsPlayBtn.addEventListener('click', togglePlay);

function syncPlayState() {
    const icon = isPlaying ? 'none' : 'block';
    const iconOpp = isPlaying ? 'block' : 'none';
    iconPlay.style.display = icon;
    iconPause.style.display = iconOpp;
    fsPlayBtn.querySelector('.icon-play').style.display = icon;
    fsPlayBtn.querySelector('.icon-pause').style.display = iconOpp;
    liveBadge.classList.toggle('paused', !isPlaying);
    fsLiveBadge.classList.toggle('paused', !isPlaying);
    disc.classList.toggle('spinning', isPlaying);
    fsDisc.classList.toggle('spinning', isPlaying);
    equalizer.classList.toggle('active', isPlaying);
    startEq(isPlaying);
}

audio.addEventListener('play', () => { isPlaying = true; syncPlayState(); startMetadata(); });
audio.addEventListener('pause', () => { isPlaying = false; syncPlayState(); stopMetadata(); });
audio.addEventListener('error', () => {
    isPlaying = false;
    syncPlayState();
    songTitle.textContent = 'Erro ao conectar';
    artistName.textContent = 'Tente novamente';
    stopMetadata();
});
audio.addEventListener('waiting', () => { songTitle.textContent = 'Conectando...'; });
audio.addEventListener('canplay', () => { if (isPlaying) fetchMetadata(); });

// ===== EQUALIZER =====
function startEq(active) {
    if (eqInterval) clearInterval(eqInterval);
    if (fsEqInterval) clearInterval(fsEqInterval);
    if (!active) {
        eqBars.forEach(b => b.style.height = '4px');
        fsBars.forEach(b => b.style.height = '4px');
        return;
    }
    eqInterval = setInterval(() => {
        eqBars.forEach(b => { b.style.height = (Math.random() * 26 + 4) + 'px'; });
    }, 130);
    fsEqInterval = setInterval(() => {
        fsBars.forEach(b => { b.style.height = (Math.random() * 50 + 4) + 'px'; });
    }, 130);
}

// ===== VOLUME =====
volumeBtn.addEventListener('click', () => volumePanel.classList.toggle('visible'));
fsVolumeBtn.addEventListener('click', () => fsVolumePanel.classList.toggle('visible'));

volumeRange.addEventListener('input', (e) => {
    audio.volume = e.target.value / 100;
    fsVolumeRange.value = e.target.value;
});

fsVolumeRange.addEventListener('input', (e) => {
    audio.volume = e.target.value / 100;
    volumeRange.value = e.target.value;
});

// ===== SHARE =====
shareBtn.addEventListener('click', shareRadio);
fsShareBtn.addEventListener('click', shareRadio);

async function shareRadio() {
    try {
        if (navigator.share) {
            await navigator.share({ title: 'Rádio Cristo Jesus', text: 'Ouça a Rádio Cristo Jesus ao vivo!', url: window.location.href });
        } else {
            window.open(`https://wa.me/?text=${encodeURIComponent('Ouça a Rádio Cristo Jesus ao vivo! 🔴🎵')}`, '_blank');
        }
        showToast('Compartilhado!');
    } catch (e) {}
}

// ===== METADATA =====
function startMetadata() {
    stopMetadata();
    fetchMetadata();
    metadataInterval = setInterval(fetchMetadata, 15000);
}

function stopMetadata() {
    if (metadataInterval) { clearInterval(metadataInterval); metadataInterval = null; }
}

async function fetchMetadata() {
    try {
        const res = await fetch(METADATA_URL);
        const data = await res.json();
        const title = data.title || 'Rádio Cristo Jesus';
        const artist = data.artist || 'Ao vivo';
        songTitle.textContent = title;
        artistName.textContent = artist;
        fsTitle.textContent = title;
        fsArtist.textContent = artist;
        addToHistory(title, artist);
    } catch (e) {
        if (isPlaying) {
            songTitle.textContent = 'Rádio Cristo Jesus';
            artistName.textContent = 'Ao vivo';
        }
    }
}

// ===== HISTORY =====
function addToHistory(title, artist) {
    const entry = `${title} — ${artist}`;
    if (history.length > 0 && history[0] === entry) return;
    history.unshift(entry);
    if (history.length > 10) history.pop();
    renderHistory();
}

function renderHistory() {
    fsHistoryList.innerHTML = history.map(h => `<div class="fs-history-item">${h}</div>`).join('');
}

// ===== FULLSCREEN =====
fullscreenBtn.addEventListener('click', () => {
    fullscreenPlayer.classList.add('active');
});

fsClose.addEventListener('click', () => {
    fullscreenPlayer.classList.remove('active');
});

// ===== PRAYER =====
prayerBtn.addEventListener('click', () => prayerModal.classList.add('active'));
modalClose.addEventListener('click', () => prayerModal.classList.remove('active'));
prayerModal.addEventListener('click', (e) => { if (e.target === prayerModal) prayerModal.classList.remove('active'); });

prayerSend.addEventListener('click', () => {
    const text = prayerInput.value.trim();
    if (!text) { showToast('Escreva seu pedido de oração'); return; }
    const name = prayerName.value.trim() || 'Anônimo';
    const msg = `🙏 Pedido de Oração\n\n"${text}"\n\nDe: ${name}\n\nEnviado via Rádio Cristo Jesus`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    prayerInput.value = '';
    prayerName.value = '';
    prayerModal.classList.remove('active');
    showToast('Pedido enviado!');
});

// ===== INIT =====
loadTheme();
loadVerse();
initParticles();
