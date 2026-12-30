/* =========================================================
 * 1. ТЕКСТ ПРИВІТАННЯ
 * ========================================================= */
const GREETING_TEXT = `Не знаю, як я тобі надіслав цей сайт, які слова писав перед цим, але знаю напевне, якщо ти це читаєш то я його все-таки надіслав. Надіюсь він тобі сподобається. Вибач за помилки. Галерея завантажується, тому читай не в поспіху.
Вітаю тебе з новим 2027 роком, як швидко пролетів 26, багато що змінив, щось на жаль, а щось на краще. Хотів б тобі, Соломійко, подякувати, за минулий рік, за вдяки тобі він не був на стільки жахливим та болючим, ти багато мені допомогла, підтримала тоді коли я цього потребував. Скільки ми з тобою пережили і веселе, і сумне, і невдачі, і здобутки.
Ти нарешті знайшла ту людину, з Степаном тобі дуже повезло. Дивлюся на вас та думаю, вау як це красиво й мило.

Хотів ще сказати, мені дуже пощастило, з тобою, я можу тобі довіритись, сказати те що думаю, хоч і деколи жалію що сказав, вибач якщо образив. Знаю що ти завжди підтримаєш. Дякую тобі Соломійко!

Я знаю тобі це не дуже сподобається, але факт залишається фактом, ти мені подобаєшся більше ніж друг. Вибач за ці слова.

Надіюсь 2027 рік буде кращим. 

Далі про сайт якщо цікаво, тут можна впускати салют, натиснути десь на екран та за секунду він прилетить туди.
Галерея з минулого року моменти які я сфотографував + три фото які тобі сподобались, короткий опис фото які були у моїй галереї.
Трішки айтішного, тут я робив так щоб фото зберігалися у кеші тому при оновлені сторінки вони б мали вантажитись швидше.
Звісно все що тут я б хотів щоб лишилося між нами, але це сайт для тебе, тому як забажаєш. `;






/* =========================================================
 * 2. НАЛАШТУВАННЯ ОПТИМІЗОВАНОГО CANVAS (60–144 FPS)
 * ========================================================= */
const canvas = document.getElementById('fireworks-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

let width = window.innerWidth;
let height = window.innerHeight;
// Обмежуємо DPR до 1.0 для максимальної швидкодії навіть при масштабі Windows 125%
const DPR = 1.0;

function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * DPR);
    canvas.height = Math.floor(height * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const PALETTES = [
    ['#ffd97d', '#fff3c4', '#f4a261'], // Gold & Champagne
    ['#ff7597', '#ffb3c6', '#ffe5ec'], // Warm Rose
    ['#64dfdf', '#a8f9ff', '#e0fbfc'], // Cyan
    ['#e07be0', '#f7b2f7', '#ffe3b3'], // Magenta & Gold
    ['#f8e4a0', '#ff9e80', '#ffffff'], // Champagne Peach
];

// Обмеження максимальної кількості частинок для стабільного FPS
const MAX_SPARKS = 420;
const STAR_COUNT = 55;
const BOKEH_COUNT = 24;

// Легкі зірки на фоні
const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.85,
    size: Math.random() * 1.4 + 0.5,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.02 + 0.008
}));

// Легкі золоті боке (без radialGradient у кожному кадрі — 2 накладені кола)
class Bokeh {
    constructor() {
        this.reset(true);
    }
    reset(randomY = false) {
        this.x = Math.random() * width;
        this.y = randomY ? Math.random() * height : height + 15;
        this.r = Math.random() * 3.5 + 1.5;
        this.vy = -(Math.random() * 0.35 + 0.12);
        this.vx = (Math.random() - 0.5) * 0.22;
        this.alpha = Math.random() * 0.22 + 0.08;
        this.phase = Math.random() * Math.PI * 2;
        this.isGold = Math.random() > 0.25;
    }
    update(dt) {
        this.y += this.vy * dt;
        this.x += (this.vx + Math.sin(this.phase) * 0.12) * dt;
        this.phase += 0.015 * dt;
        if (this.y < -20 || this.x < -20 || this.x > width + 20) {
            this.reset(false);
        }
    }
    draw() {
        const rgb = this.isGold ? '255, 222, 145' : '255, 190, 210';
        ctx.fillStyle = `rgba(${rgb}, ${this.alpha * 0.38})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${rgb}, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
    }
}

const bokehList = Array.from({ length: BOKEH_COUNT }, () => new Bokeh());
const rockets = [];
const sparks = [];

// Ракета салюту
class Rocket {
    constructor(targetX, targetY) {
        this.x = targetX !== undefined ? targetX + (Math.random() - 0.5) * 50 : Math.random() * (width * 0.78) + width * 0.11;
        this.y = height + 8;
        this.tx = targetX !== undefined ? targetX : this.x + (Math.random() - 0.5) * 120;
        this.ty = targetY !== undefined ? targetY : Math.random() * (height * 0.38) + height * 0.12;

        const dist = Math.hypot(this.tx - this.x, this.ty - this.y);
        const speed = Math.min(Math.max(dist / 36, 11), 17);
        const angle = Math.atan2(this.ty - this.y, this.tx - this.x);

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        this.exploded = false;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 0.08 * dt;

        if (this.vy >= -0.8 || this.y <= this.ty) {
            this.explode();
            this.exploded = true;
        }
    }

    draw() {
        ctx.fillStyle = 'rgba(255, 240, 195, 0.9)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }

    explode() {
        const available = MAX_SPARKS - sparks.length;
        if (available <= 0) return;

        const count = Math.min(Math.floor(Math.random() * 28) + 46, available);
        const isRing = Math.random() < 0.25;

        for (let i = 0; i < count; i++) {
            const angle = isRing
                ? (Math.PI * 2 * i) / count
                : Math.random() * Math.PI * 2;
            const speed = isRing
                ? 3.6 + Math.random() * 0.6
                : Math.pow(Math.random(), 0.65) * 5.2 + 0.9;

            const color = this.palette[i % this.palette.length];
            sparks.push(new Spark(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, color));
        }
    }
}

// Іскра салюту (БЕЗ shadowBlur — легке світіння через globalCompositeOperation = 'lighter')
class Spark {
    constructor(x, y, vx, vy, color) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.alpha = 1;
        this.decay = Math.random() * 0.013 + 0.009;
        this.size = Math.random() * 1.8 + 1.0;
    }

    update(dt) {
        this.prevX = this.x;
        this.prevY = this.y;

        const drag = Math.pow(0.965, dt);
        this.vx *= drag;
        this.vy *= drag;
        this.vy += 0.055 * dt;

        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.alpha -= this.decay * dt;
    }

    draw() {
        if (this.alpha <= 0) return;

        // Короткий яскравий шлейф
        ctx.globalAlpha = this.alpha * 0.6;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.size;
        ctx.beginPath();
        ctx.moveTo(this.prevX, this.prevY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        // Зовнішнє м'яке світіння (імітація glow без shadowBlur)
        ctx.globalAlpha = this.alpha * 0.3;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Яскраве ядро іскри
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function launchFireworkAt(x, y) {
    if (rockets.length < 8) {
        rockets.push(new Rocket(x, y));
    }
}

canvas.addEventListener('pointerdown', (e) => {
    launchFireworkAt(e.clientX, e.clientY);
    const hint = document.getElementById('tap-hint');
    if (hint) hint.style.opacity = '0';
});

/* =========================================================
 * 3. ЦИКЛ АНІМАЦІЇ (незалежний від частоти монітора 60/144 Hz)
 * ========================================================= */
let lastTime = 0;
let autoLaunchTimer = 0;
let isGalleryOpen = false;

function animate(timestamp) {
    // Ставимо салюти на паузу, поки відкрита галерея — прибирає фрізи при скролі
    if (isGalleryOpen) {
        lastTime = timestamp;
        requestAnimationFrame(animate);
        return;
    }

    if (!lastTime) lastTime = timestamp;
    const rawDt = (timestamp - lastTime) / 16.666;
    const dt = Math.min(Math.max(rawDt, 0.25), 2.5);
    lastTime = timestamp;

    // Напівпрозорий фон для плавного сліду (дуже легка операція)
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(8, 9, 20, 0.24)';
    ctx.fillRect(0, 0, width, height);

    // Зірки
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.phase += s.speed * dt;
        const a = 0.22 + 0.42 * Math.abs(Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 245, 220, ${a})`;
        ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    // Боке
    for (let i = 0; i < bokehList.length; i++) {
        bokehList[i].update(dt);
        bokehList[i].draw();
    }

    // Автоматичний запуск салютів
    autoLaunchTimer += dt;
    if (autoLaunchTimer > 52) {
        autoLaunchTimer = 0;
        launchFireworkAt();
        if (Math.random() < 0.35) {
            setTimeout(() => launchFireworkAt(), 240);
        }
    }

    // Ракети
    for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.update(dt);
        r.draw();
        if (r.exploded) {
            rockets.splice(i, 1);
        }
    }

    // Іскри (один загальний режим змішування 'lighter' для всіх частинок)
    if (sparks.length > 0) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.update(dt);
            sp.draw();
            if (sp.alpha <= 0) {
                sparks.splice(i, 1);
            }
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }

    requestAnimationFrame(animate);
}

/* =========================================================
 * 4. АНІМАЦІЯ ПОЯВИ ТЕКСТУ ТА КНОПКА «СПОЧАТКУ»
 * ========================================================= */
const animElements = [
    document.getElementById('anim-ornament'),
    document.getElementById('anim-title'),
    document.getElementById('anim-year'),
    document.getElementById('anim-card')
];
const greetingEl = document.getElementById('greeting-text');
const replayBtn = document.getElementById('replay-btn');
let typingTimer = null;

function typeText(text, speed = 28) {
    clearInterval(typingTimer);
    greetingEl.textContent = '';
    greetingEl.classList.add('typing-cursor');

    let idx = 0;
    typingTimer = setInterval(() => {
        if (idx < text.length) {
            greetingEl.textContent += text.charAt(idx);
            idx++;
            const card = document.getElementById('anim-card');
            if (card) card.scrollTop = card.scrollHeight;
        } else {
            clearInterval(typingTimer);
            setTimeout(() => greetingEl.classList.remove('typing-cursor'), 1000);
        }
    }, speed);
}

function playEntranceAnimation() {
    clearInterval(typingTimer);
    greetingEl.textContent = '';
    greetingEl.classList.remove('typing-cursor');

    animElements.forEach(el => {
        el.classList.remove('reveal-active');
        el.classList.add('reveal-hidden');
    });

    requestAnimationFrame(() => {
        setTimeout(() => {
            animElements.forEach(el => el.classList.add('reveal-active'));
            launchFireworkAt(width * 0.28, height * 0.28);
            setTimeout(() => launchFireworkAt(width * 0.72, height * 0.25), 260);
        }, 180);

        setTimeout(() => {
            typeText(GREETING_TEXT, 60);
        }, 1500);
    });
}

replayBtn.addEventListener('click', playEntranceAnimation);

// Стартуємо анімацію одразу, не чекаючи завантаження фотографій
document.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(animate);
    playEntranceAnimation();
});

/* =========================================================
 * 5. ФОТО ГАЛЕРЕЯ ЗА 2026 РІК (додавайте свої файли в папку images/)
 * ========================================================= */
const GALLERY_PHOTOS = [
    { src: 'images/photo1.webp', caption: 'Трійка фото' },
    { src: 'images/photo2.webp', caption: 'Трійка фото' },
    { src: 'images/photo3.webp', caption: 'Трійка фото' },
    { src: 'images/photo4.webp', caption: 'Це день, коли ми були на території' },
    { src: 'images/photo5.webp', caption: 'Нуу тут, ти просто бос)' },
    { src: 'images/photo6.webp', caption: 'Тут сумуєш, дивлячись в телефон' },
    { src: 'images/photo7.webp', caption: 'Розслабитись також потрібно' },
    { src: 'images/photo8.webp', caption: 'Це щоб не казали що ти не працюєш' },
    { src: 'images/photo9.webp', caption: 'День вишиванки' },
    { src: 'images/photo10.webp', caption: 'Тут ти просто подарунок' },
    { src: 'images/photo11.webp', caption: 'Даруєш радість дітям' },
    { src: 'images/photo12.webp', caption: 'Чудовисько і красуня' },
    { src: 'images/photo13.webp', caption: 'Це коли хтось близький написав' },
    { src: 'images/photo14.webp', caption: 'Ненавиджу коли хтось так з тобою' },
    { src: 'images/photo15.webp', caption: 'І папери пиши, і клумбу греби' },
    { src: 'images/photo16.webp', caption: 'Дивишся в бік ПБ' },
    { src: 'images/photo17.webp', caption: 'Коли багато роботи' },
    { src: 'images/photo18.webp', caption: 'Не тільки землю підворошувати' },
    { src: 'images/photo19.webp', caption: 'Випадкові ноги...' },
    { src: 'images/photo20.webp', caption: 'Твоя посмішка це щось' },
    { src: 'images/photo21.webp', caption: 'А це ще літом' },
    { src: 'images/photo22.webp', caption: 'Тут ти поїхала на тиждень у відрядження' },
    { src: 'images/photo23.webp', caption: 'Це той самий день...' },
    { src: 'images/photo24.webp', caption: 'А тут вже шуба)' }
];

const galleryBtn = document.getElementById('gallery-btn');
const galleryModal = document.getElementById('gallery-modal');
const closeGalleryBtn = document.getElementById('close-gallery-btn');
const galleryGrid = document.getElementById('gallery-grid');

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');

let currentPhotoIndex = 0;

function renderGallery() {
    galleryGrid.innerHTML = '';
    GALLERY_PHOTOS.forEach((photo, index) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gallery-item';
        const loadingAttr = index < 6 ? 'eager' : 'lazy';
        const priorityAttr = index < 6 ? 'fetchpriority="high"' : '';

        card.innerHTML = `
            <div class="gallery-thumb">
                <img src="${photo.src}" alt="${photo.caption}" loading="${loadingAttr}" ${priorityAttr} decoding="async"
                    onerror="this.parentElement.classList.add('img-missing'); this.style.display='none';" />
                <span class="missing-label">Додайте файл:<br>${photo.src}</span>
            </div>
            <span class="gallery-caption">${photo.caption}</span>
        `;
        card.addEventListener('click', () => openLightbox(index));
        galleryGrid.appendChild(card);
    });
}

function openGallery() {
    isGalleryOpen = true;
    galleryModal.classList.add('open');
    galleryModal.setAttribute('aria-hidden', 'false');
}

function closeGallery() {
    isGalleryOpen = false;
    galleryModal.classList.remove('open');
    galleryModal.setAttribute('aria-hidden', 'true');
}

function openLightbox(index) {
    currentPhotoIndex = index;
    updateLightbox();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
}

function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
}

function updateLightbox() {
    const photo = GALLERY_PHOTOS[currentPhotoIndex];
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.caption;
    lightboxCaption.textContent = photo.caption;
}

function showNext() {
    currentPhotoIndex = (currentPhotoIndex + 1) % GALLERY_PHOTOS.length;
    updateLightbox();
}

function showPrev() {
    currentPhotoIndex = (currentPhotoIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
    updateLightbox();
}

galleryBtn.addEventListener('click', openGallery);
closeGalleryBtn.addEventListener('click', closeGallery);
galleryModal.addEventListener('click', (e) => {
    if (e.target === galleryModal) closeGallery();
});

lightboxClose.addEventListener('click', closeLightbox);
lightboxNext.addEventListener('click', showNext);
lightboxPrev.addEventListener('click', showPrev);
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
});

window.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('open')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowRight') showNext();
        if (e.key === 'ArrowLeft') showPrev();
    } else if (galleryModal.classList.contains('open') && e.key === 'Escape') {
        closeGallery();
    }
});

renderGallery();

// Поки користувач дивиться салюти й читає привітання, тихо підвантажуємо перші 6 фото
window.addEventListener('load', () => {
    setTimeout(() => {
        GALLERY_PHOTOS.slice(0, 6).forEach((photo) => {
            if (photo.src.includes('photo0.webp')) return;
            const img = new Image();
            img.src = photo.src;
        });
    }, 1500);
});