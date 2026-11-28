(() => {
    'use strict';

    if (document.getElementById('shrine-pet')) return;

    const STORAGE_KEY = 'shrinePet_v2';
    const OLD_STORAGE_KEY = 'shrinePet_v1';
    const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
    const DEFAULT_STATE = {
        x: null, y: null, hunger: 24, happiness: 76, energy: 82, affection: 0,
        visits: 0, lastVisit: 0, lastUpdate: Date.now(), name: 'Misa',
        lastPage: '', lastInteraction: Date.now(), fedToday: 0, fur: 'midnight', accessory: 'none', gamesWon: 0, miceCaught: 0
    };

    function loadState() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(OLD_STORAGE_KEY) || '{}');
            return { ...DEFAULT_STATE, ...saved };
        } catch {
            return { ...DEFAULT_STATE };
        }
    }

    const state = loadState();
    state.name = 'Misa';
    if (!['midnight','smoke','lavender','cream','rose'].includes(state.fur)) state.fur = 'midnight';
    if (!['none','bow','hat','headphones','collar','glasses'].includes(state.accessory)) state.accessory = 'none';
    const now = Date.now();
    const elapsedHours = Math.min(24, Math.max(0, (now - (state.lastUpdate || now)) / 3600000));
    state.hunger = clamp(state.hunger + elapsedHours * 2.1);
    state.happiness = clamp(state.happiness - elapsedHours * 0.65);
    state.energy = clamp(state.energy + elapsedHours * 3);
    state.lastUpdate = now;

    if (!sessionStorage.getItem('shrinePetVisited')) {
        state.visits += 1;
        sessionStorage.setItem('shrinePetVisited', '1');
    }
    const isReturning = state.lastVisit > 0;
    state.lastVisit = now;

    const style = document.createElement('style');
    style.id = 'shrine-pet-styles';
    style.textContent = `
    #shrine-pet .pet-img {
            display: block;
            width: 160px;
            height: 160px;
            object-fit: contain;
            image-rendering: pixelated;
        }
        #shrine-pet, #shrine-pet * { box-sizing: border-box; }
        #shrine-pet {
            --pet-pink: #ff4d9d; --pet-cyan: #00eaff; --fur: #302b3a; --fur-dark: #25202d; --fur-light: #494253;
            position: fixed; left: 0; top: 0; z-index: 9999;
            width: 176px; user-select: none; touch-action: none;
            font-family: "Courier New", Courier, monospace; color: #e9e5eb;
        }
        #shrine-pet .pet-character {
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            gap: 0; width: 160px; height: 200px; padding: 0;
            border: 0; background: transparent; cursor: grab;
            filter: drop-shadow(2px 3px 0 #000); touch-action: none; color: inherit;
        }
        #shrine-pet .pet-character:active { cursor: grabbing; }
        #shrine-pet .pet-svg { display: block; width: 160px; height: 160px; image-rendering: pixelated; shape-rendering: crispEdges; overflow: visible; }
        #shrine-pet .pet-tag { display: inline-block; margin-top: -2px; padding: 3px 8px; border: 1px solid #57435b; background: #111016; color: var(--pet-cyan); font: bold 11px "Courier New", monospace; letter-spacing: 1px; }
        #shrine-pet .pet-body { transform-origin: 16px 23px; animation: shrinePetIdle 2.8s steps(2,end) infinite; }
        #shrine-pet .pet-tail { transform-origin: 24px 22px; animation: shrinePetTail 1.5s steps(3,end) infinite; }
        #shrine-pet .pet-eyes { animation: shrinePetBlink 5.2s steps(1,end) infinite; transform-origin: center; }
        #shrine-pet[data-mood="happy"] .pet-body { animation: shrinePetBounce .55s steps(2,end) infinite; }
        #shrine-pet[data-mood="sleepy"] .pet-eyes, #shrine-pet[data-mood="sleeping"] .pet-eyes { opacity: 0; }
        #shrine-pet[data-mood="sleeping"] .pet-body { animation: none; }
        #shrine-pet[data-mood="sleeping"] .pet-tail { animation-duration: 3s; }
        #shrine-pet[data-mood="curious"] .pet-body { transform: rotate(-4deg); }
        #shrine-pet[data-mood="sad"] .pet-eyes { transform: translateY(1px); }
        #shrine-pet[data-mood="playing"] .pet-body { animation: shrinePetBounce .32s steps(2,end) infinite; }
        #shrine-pet .pet-game-status { min-height: 28px; margin: 5px 0 0; color: var(--pet-cyan); font-size: 11px; }
        #shrine-pet .pet-game-status.memory-sequence { font-size: 30px; letter-spacing: 8px; line-height: 1.5; text-align: center; }
        @keyframes shrinePetIdle { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1px); } }
        @keyframes shrinePetTail { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(12deg); } }
        @keyframes shrinePetBlink { 0%,91%,95%,100% { transform: scaleY(1); } 93% { transform: scaleY(.12); } }
        @keyframes shrinePetBounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        .shrine-pet-bubble {
            position: fixed; z-index: 2147483647; left: 8px; top: 8px;
            min-width: 120px; max-width: min(240px, calc(100vw - 16px));
            padding: 9px 11px; border: 1px solid #00eaff; background: #101016;
            color: #f3edf5; font: 13px/1.4 "Courier New", monospace;
            box-shadow: 3px 3px 0 #000; overflow-wrap: anywhere;
            opacity: 0; transform: translateY(4px); pointer-events: none;
            transition: opacity .12s linear, transform .12s linear;
        }
        .shrine-pet-bubble::after { content: ""; position: absolute; left: 22px; bottom: -6px; width: 9px; height: 9px; background: #101016; border-right: 1px solid #00eaff; border-bottom: 1px solid #00eaff; transform: rotate(45deg); }
        .shrine-pet-bubble.visible { opacity: 1; transform: translateY(0); }
        #shrine-pet .pet-panel {
            z-index: 20; position: absolute; left: 0; bottom: 204px; width: 258px; max-height: min(72vh, 560px); overflow-y: auto; padding: 11px;
            border: 2px solid var(--pet-pink); background: #111016;
            box-shadow: 4px 4px 0 #000; font-size: 12px;
        }
        #shrine-pet .pet-panel[hidden] { display: none; }
        #shrine-pet .pet-panel-header { display: flex; justify-content: space-between; gap: 8px; align-items: center; margin-bottom: 8px; color: var(--pet-pink); font-weight: bold; }
        #shrine-pet .pet-close { border: 0; background: none; color: var(--pet-cyan); font: inherit; cursor: pointer; }
        #shrine-pet .pet-moodline { margin: 0 0 9px; color: #aaa; font-size: 11px; }
        #shrine-pet .pet-stat { display: grid; grid-template-columns: 65px 1fr; gap: 7px; align-items: center; margin: 6px 0; }
        #shrine-pet .pet-track { height: 7px; border: 1px solid #555; background: #050505; }
        #shrine-pet .pet-fill { height: 100%; width: 50%; background: var(--pet-cyan); transition: width .2s; }
        #shrine-pet .pet-section-label { margin: 11px 0 5px; color: var(--pet-cyan); font-size: 10px; letter-spacing: 1px; }
        #shrine-pet .pet-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
        #shrine-pet .pet-actions button, #shrine-pet .pet-talk-options button {
            min-height: 30px; padding: 6px 4px; border: 1px solid #8d4770; background: #211522;
            color: #f1eaf1; font: 11px "Courier New", monospace; cursor: pointer;
        }
        #shrine-pet .pet-actions button:hover, #shrine-pet .pet-actions button:focus-visible,
        #shrine-pet .pet-talk-options button:hover { border-color: var(--pet-cyan); color: var(--pet-cyan); }
        #shrine-pet .pet-talk { margin-top: 9px; padding-top: 8px; border-top: 1px dashed #514052; }
        #shrine-pet .pet-talk[hidden] { display: none; }
        #shrine-pet .pet-talk-title { margin-bottom: 6px; color: var(--pet-pink); font-weight: bold; }
        #shrine-pet .pet-talk-options { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
        #shrine-pet .pet-tools { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:9px; }
        #shrine-pet .pet-tools select, #shrine-pet .pet-tools button { min-width:0; padding:6px 4px; border:1px solid #66506a; background:#17121d; color:#eee; font:11px \"Courier New\",monospace; }
        #shrine-pet .pet-game { margin-top:8px; padding:8px; border:1px dashed #66506a; background:#0b0a10; }
        #shrine-pet .pet-game[hidden], #shrine-pet .pet-customize[hidden] { display:none; }
        #shrine-pet .pet-game-area { position:relative; height:105px; margin-top:6px; overflow:hidden; border:1px solid #44364b; background:#14101a; }
        #shrine-pet .pet-mouse { position:absolute; padding:3px 5px; border:1px solid var(--pet-pink); background:#281629; color:#fff; font:11px \"Courier New\",monospace; cursor:pointer; }
        #shrine-pet .pet-game button { padding:5px 7px; border:1px solid #8d4770; background:#211522; color:#fff; font:11px \"Courier New\",monospace; cursor:pointer; }
        #shrine-pet .pet-game button[data-memory] { width: 48px; height: 48px; padding: 0; font-size: 24px; }
        #shrine-pet .pet-game-status { min-height:28px; margin:5px 0 0; color:var(--pet-cyan); font-size:11px; }
        #shrine-pet .pet-mood-choices { display:flex; gap:5px; flex-wrap:wrap; margin-top:7px; }
        #shrine-pet .pet-caption { margin-top: 9px; color: #888; font-size: 10px; line-height: 1.4; }
        #shrine-pet .pet-hidden-toggle { display: none; position: fixed; right: 12px; bottom: 12px; z-index: 2147483000; padding: 7px 9px; border: 1px solid var(--pet-pink); background: #111016; color: var(--pet-cyan); font: 12px "Courier New", monospace; cursor: pointer; }
        @media (max-width: 600px) {
            #shrine-pet { width: 124px; }
            #shrine-pet .pet-character { width: 112px; height: 140px; }
            #shrine-pet .pet-svg { width: 112px; height: 112px; }
            #shrine-pet .pet-tag { font-size: 9px; }
            #shrine-pet .pet-panel { bottom: 144px; width: min(258px, calc(100vw - 24px)); }
            #shrine-pet .pet-img { width: 112px; height: 112px; }
        }
        @media (prefers-reduced-motion: reduce) { #shrine-pet .pet-body, #shrine-pet .pet-tail, #shrine-pet .pet-eyes { animation: none !important; } }
    `;
    document.head.appendChild(style);

    const pet = document.createElement('div');
    pet.id = 'shrine-pet';
    pet.innerHTML = `
        <section class="pet-panel" hidden aria-label="Pet menu">
            <div class="pet-panel-header"><span class="pet-name"></span><button class="pet-close" type="button" aria-label="Close pet menu">[x]</button></div>
            <p class="pet-moodline">mood: <span class="pet-mood-text">oddly content</span></p>
            <div class="pet-stat"><span>Hunger</span><div class="pet-track"><div class="pet-fill" data-stat="hunger"></div></div></div>
            <div class="pet-stat"><span>Happy</span><div class="pet-track"><div class="pet-fill" data-stat="happiness"></div></div></div>
            <div class="pet-stat"><span>Energy</span><div class="pet-track"><div class="pet-fill" data-stat="energy"></div></div></div>
            <div class="pet-section-label">DO SOMETHING</div>
            <div class="pet-actions">
                <button type="button" data-action="feed">[ feed ]</button>
                <button type="button" data-action="pet">[ pet ]</button>
                <button type="button" data-action="brush">[ brush ]</button>
                <button type="button" data-action="nap">[ nap ]</button>
                <button type="button" data-action="talk">[ talk ]</button>
                <button type="button" data-action="sing">[ sing ]</button>
            </div>
            <div class="pet-tools">
                <button type="button" data-open="customize">[ appearance ]</button>
                <button type="button" data-open="games">[ mini games ]</button>
            </div>
            <div class="pet-customize" hidden>
                <div class="pet-section-label">FUR COLOUR</div>
                <select class="pet-fur-select" aria-label="Misa's fur colour">
                    <option value="midnight">Midnight</option><option value="smoke">Smoke</option><option value="lavender">Lavender</option><option value="cream">Cream</option><option value="rose">Rose</option>
                </select>
                <div class="pet-section-label">ACCESSORY</div>
                <select class="pet-accessory-select" aria-label="Misa's accessory">
                    <option value="none">None</option><option value="bow">Pink bow</option><option value="hat">Tiny hat</option><option value="headphones">Headphones</option><option value="collar">Collar</option><option value="glasses">Glasses</option>
                </select>
            </div>
            <div class="pet-game" hidden>
                <div class="pet-talk-title">choose a game:</div>
                <button type="button" data-game="mouse">[ catch the mouse ]</button>
                <button type="button" data-game="mood">[ guess the mood ]</button>
                <button type="button" data-game="memory">[ memory.exe ]</button>
                <button type="button" data-game="snack">[ what does Misa want? ]</button>
                <div class="pet-game-status" aria-live="polite">Misa is ready.</div>
                <div class="pet-game-area" hidden></div>
            </div>
            <div class="pet-talk" hidden>
                <div class="pet-talk-title">say something:</div>
                <div class="pet-talk-options">
                    <button type="button" data-talk="How are you?">[ how are you? ]</button>
                    <button type="button" data-talk="Tell me a secret.">[ a secret? ]</button>
                    <button type="button" data-talk="Do you like music?">[ music? ]</button>
                    <button type="button" data-talk="What are you doing?">[ what now? ]</button>
                </div>
            </div>
            <div class="pet-caption">drag me anywhere. this is my corner now.</div>
        </section>
        
        <button class="pet-character" type="button" aria-label="Open Shrine Cat menu">
            <svg class="pet-svg" viewBox="0 0 32 32" role="img" aria-label="Pixel art black cat">
            
            
                    <img class="pet-img pet-body" src="images/gerard way (1).jpe" alt="Misa cat">
                    
                    
            <span class="pet-tag">MISA.EXE</span>
        </button>`;
    
    
    document.body.appendChild(pet);

    const character = pet.querySelector('.pet-character');
    const panel = pet.querySelector('.pet-panel');
    const bubble = document.createElement('div');
    bubble.className = 'shrine-pet-bubble';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    document.body.appendChild(bubble);
    const talkPanel = pet.querySelector('.pet-talk');
    const customizePanel = pet.querySelector('.pet-customize');
    const gamePanel = pet.querySelector('.pet-game');
    const gameArea = pet.querySelector('.pet-game-area');
    const gameStatus = pet.querySelector('.pet-game-status');
    let gameTimer = null, gameCount = 0, gameActive = false;
    let bubbleTimeout;
    let drag = null;
    let lastPage = location.pathname.toLowerCase();

    function save() {
        state.lastUpdate = Date.now();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn('Shrine Pet: could not save state.', error); }
    }

    function clampPosition(x, y) {
        const width = pet.offsetWidth || 176;
        const height = pet.offsetHeight || 200;
        return { x: Math.max(0, Math.min(window.innerWidth - width, x)), y: Math.max(0, Math.min(window.innerHeight - height, y)) };
    }

    function setPosition(x, y, persist = true) {
        const pos = clampPosition(x, y);
        pet.style.left = `${pos.x}px`; pet.style.top = `${pos.y}px`;
        if (persist) { state.x = pos.x; state.y = pos.y; save(); }
    }

    if (Number.isFinite(state.x) && Number.isFinite(state.y)) setPosition(state.x, state.y, false);
    else setPosition(window.innerWidth - 190, window.innerHeight - 220, false);

    function isNight() { const hour = new Date().getHours(); return hour >= 22 || hour < 6; }

    function moodName() {
        if (isNight() && state.energy < 65) return 'sleeping';
        if (state.energy < 18) return 'sleepy';
        if (state.hunger > 82) return 'hungry';
        if (state.happiness < 24) return 'grumpy';
        if (state.happiness > 82) return 'delighted';
        return 'oddly content';
    }

    function currentMood() {
        const mood = moodName();
        if (mood === 'sleeping') return 'sleeping';
        if (mood === 'sleepy') return 'sleepy';
        if (mood === 'hungry') return 'hungry';
        if (mood === 'grumpy') return 'sad';
        return pet.dataset.mood === 'happy' || pet.dataset.mood === 'playing' || pet.dataset.mood === 'curious' ? pet.dataset.mood : 'idle';
    }

    function updatePanel() {
        pet.dataset.mood = currentMood();
        pet.querySelector('.pet-name').textContent = state.name;
        pet.querySelector('.pet-mood-text').textContent = moodName();
        ['hunger', 'happiness', 'energy'].forEach(key => {
            const fill = pet.querySelector(`[data-stat="${key}"]`);
            const value = key === 'hunger' ? 100 - state[key] : state[key];
            fill.style.width = `${clamp(value)}%`;
            fill.style.background = value < 25 ? '#ff4d9d' : '#00eaff';
        });
    }

    function positionBubble() {
        const rect = character.getBoundingClientRect();
        const bubbleWidth = bubble.offsetWidth || 180;
        const bubbleHeight = bubble.offsetHeight || 42;
        const left = Math.max(8, Math.min(window.innerWidth - bubbleWidth - 8, rect.left + rect.width / 2 - bubbleWidth / 2));
        let top = rect.top - bubbleHeight - 12;
        if (top < 8) top = Math.min(window.innerHeight - bubbleHeight - 8, rect.bottom + 12);
        bubble.style.left = `${left}px`;
        bubble.style.top = `${top}px`;
    }

    function say(message, duration = 3600) {
        clearTimeout(bubbleTimeout);
        bubble.textContent = message;
        positionBubble();
        bubble.classList.add('visible');
        bubbleTimeout = setTimeout(() => bubble.classList.remove('visible'), duration);
    }

    function togglePanel(force) {
        const shouldOpen = typeof force === 'boolean' ? force : panel.hidden;
        panel.hidden = !shouldOpen;
        if (shouldOpen) updatePanel();
    }

    function updateAppearance() {
        const palettes = {
            midnight: ['#302b3a','#25202d','#494253'], smoke: ['#777783','#555560','#a4a3ad'],
            lavender: ['#665477','#493b5b','#927ba5'], cream: ['#b7a98d','#8f8069','#d8c9a9'],
            rose: ['#8b536d','#65394f','#b87991']
        };
        const colors = palettes[state.fur] || palettes.midnight;
        pet.style.setProperty('--fur', colors[0]);
        pet.style.setProperty('--fur-dark', colors[1]);
        pet.style.setProperty('--fur-light', colors[2]);
        pet.querySelector('.pet-fur-select').value = state.fur;
        pet.querySelector('.pet-accessory-select').value = state.accessory;

        const svg = pet.querySelector('.pet-svg');
        if (svg) {
            svg.querySelector('.pet-accessory')?.remove();
            const accessories = {
                bow: '<g class="pet-accessory"><rect x="10" y="3" width="3" height="3" fill="#ff4d9d"/><rect x="15" y="3" width="3" height="3" fill="#ff4d9d"/><rect x="13" y="4" width="2" height="2" fill="#ffd2e5"/></g>',
                hat: '<g class="pet-accessory"><rect x="10" y="1" width="12" height="2" fill="#7d5b9a"/><rect x="12" y="-2" width="8" height="4" fill="#b18acb"/><rect x="13" y="0" width="2" height="1" fill="#ff4d9d"/></g>',
                headphones: '<g class="pet-accessory"><path d="M8 11 V8 Q16 -1 24 8 V11" fill="none" stroke="#00eaff" stroke-width="2"/><rect x="7" y="10" width="3" height="5" fill="#00eaff"/><rect x="22" y="10" width="3" height="5" fill="#00eaff"/></g>',
                collar: '<g class="pet-accessory"><rect x="11" y="19" width="11" height="2" fill="#ff4d9d"/><rect x="15" y="20" width="3" height="2" fill="#ffe7a8"/></g>',
                glasses: '<g class="pet-accessory"><rect x="9" y="10" width="6" height="5" fill="none" stroke="#00eaff" stroke-width="1"/><rect x="18" y="10" width="6" height="5" fill="none" stroke="#00eaff" stroke-width="1"/><rect x="15" y="11" width="3" height="1" fill="#00eaff"/></g>'
            };
            if (accessories[state.accessory]) svg.insertAdjacentHTML('beforeend', accessories[state.accessory]);
        }

        save();
    }

    function endGame(message, won = false) {
        clearTimeout(gameTimer); gameTimer = null; gameActive = false;
        gameStatus.textContent = message;
        if (won) { state.gamesWon += 1; change('happiness', 10); change('affection', 1); }
        save();
    }

    function startMouseGame() {
        clearTimeout(gameTimer); gameActive = true; gameCount = 0;
        gameArea.hidden = false; gameArea.innerHTML = '<button class="pet-mouse" type="button">🐭 squeak!</button>';
        const mouse = gameArea.querySelector('.pet-mouse');
        const moveMouse = () => {
            mouse.style.left = `${Math.random() * Math.max(0, gameArea.clientWidth - 75)}px`;
            mouse.style.top = `${Math.random() * Math.max(0, gameArea.clientHeight - 28)}px`;
        };
        mouse.addEventListener('click', () => { if (!gameActive) return; gameCount++; gameStatus.textContent = `Caught: ${gameCount}/5`; if (gameCount >= 5) endGame('Misa caught the mouse! (you helped) + happiness', true); else moveMouse(); });
        moveMouse(); gameStatus.textContent = 'Catch the mouse 5 times before it escapes!';
        gameTimer = setTimeout(() => { if (gameActive) endGame(`Time is up! Misa caught ${gameCount}/5 mice.`); }, 12000);
    }

    function startMoodGame() {
        clearTimeout(gameTimer); gameActive = true; gameArea.hidden = false;
        const moods = [{name:'sleepy', emoji:'☾'},{name:'happy', emoji:'♥'},{name:'curious', emoji:'?' }];
        const answer = moods[Math.floor(Math.random() * moods.length)];
        pet.dataset.mood = answer.name === 'sleepy' ? 'sleepy' : answer.name;
        gameArea.innerHTML = `<div style="padding:8px;color:#eee">Look at Misa's face. What is the mood?</div><div class="pet-mood-choices">${moods.map(m => `<button type="button" data-mood-choice="${m.name}">${m.emoji} ${m.name}</button>`).join('')}</div>`;
        gameStatus.textContent = 'Guess Misa’s secret mood.';
        gameArea.querySelectorAll('[data-mood-choice]').forEach(button => button.addEventListener('click', () => {
            const correct = button.dataset.moodChoice === answer.name;
            endGame(correct ? 'Correct! Misa is impressed. + happiness' : `Not quite. Misa was ${answer.name}.`, correct);
        }));
        gameTimer = setTimeout(() => { if (gameActive) endGame(`Misa got bored. The answer was ${answer.name}.`); }, 15000);
    }

    function startMemoryGame() {
        clearTimeout(gameTimer);
        gameActive = true;

        const symbols = ['♥', '◆', '✦', '●'];
        const sequence = Array.from({ length: 4 }, () =>
            symbols[Math.floor(Math.random() * symbols.length)]
        );

        let progress = 0;

        gameArea.hidden = false;
        gameArea.innerHTML = '<div style="padding:8px;color:#eee">Memorize the sequence!</div>';
        gameStatus.textContent = sequence.join('  ');
        gameStatus.classList.add('memory-sequence');

        gameTimer = setTimeout(() => {
            if (!gameActive) return;

            gameStatus.classList.remove('memory-sequence');
            gameStatus.textContent = 'Now repeat the sequence!';
            gameArea.innerHTML = `
            <div class="pet-mood-choices">
                ${symbols.map(symbol =>
                `<button type="button" data-memory="${symbol}">${symbol}</button>`
            ).join('')}
            </div>
        `;

            gameArea.querySelectorAll('[data-memory]').forEach(button => {
                button.addEventListener('click', () => {
                    if (!gameActive) return;

                    const correct = button.dataset.memory === sequence[progress];

                    if (!correct) {
                        endGame('Wrong sequence! Misa has a better memory.');
                        gameStatus.classList.remove('memory-sequence');
                        return;
                    }

                    progress++;
                    gameStatus.textContent = `Correct! ${progress}/4`;

                    if (progress === 4) {
                        endGame('Perfect memory! Misa is impressed.', true);
                    }
                });
            });

            gameTimer = setTimeout(() => {
                if (gameActive) endGame('Too slow! Misa forgot everything.');
            }, 15000);
        }, 3000);
    }
    
    function startSnackGame() {
        clearTimeout(gameTimer);
        gameActive = true;
        gameArea.hidden = false;

        const snacks = [
            { name: 'fish', emoji: '🐟', hint: 'Something from the sea...' },
            { name: 'milk', emoji: '🥛', hint: 'Something white and drinkable...' },
            { name: 'cookie', emoji: '🍪', hint: 'Something crunchy and sweet...' }
        ];

        const answer = snacks[Math.floor(Math.random() * snacks.length)];

        gameStatus.textContent = answer.hint;
        gameArea.innerHTML = `
        <div style="padding:6px;color:#eee">What does Misa want?</div>
        <div class="pet-mood-choices">
            ${snacks.map(snack =>
            `<button type="button" data-snack="${snack.name}">
                    ${snack.emoji} ${snack.name}
                </button>`
        ).join('')}
        </div>
    `;

        gameArea.querySelectorAll('[data-snack]').forEach(button => {
            button.addEventListener('click', () => {
                if (!gameActive) return;

                const correct = button.dataset.snack === answer.name;

                if (correct) {
                    state.hunger = clamp(state.hunger - 12);
                    endGame(`YES! Misa wanted ${answer.name}!`, true);
                } else {
                    endGame(`Wrong! Misa wanted ${answer.name}.`);
                }
            });
        });

        gameTimer = setTimeout(() => {
            if (gameActive) endGame('Misa got impatient and left.');
        }, 12000);
    }


    function change(key, amount) { state[key] = clamp(state[key] + amount); updatePanel(); save(); }
    function interact() { state.lastInteraction = Date.now(); }

    function doAction(action) {
        interact();
        if (action === 'feed') {
            if (state.hunger < 8) say('i am full. for now.');
            else { change('hunger', -36); change('happiness', 5); change('affection', 1); state.fedToday += 1; pet.dataset.mood = 'happy'; say(['mrrp. suspiciously delicious.', 'i have never eaten before. this is new.', 'food acquired. excellent.', 'tiny meal. enormous feelings.', 'i would trade several secrets for this.', 'cronch.exe has started.'][Math.floor(Math.random() * 6)], 3800); }
        } else if (action === 'pet') {
            change('happiness', 12); change('affection', 3); pet.dataset.mood = 'happy'; say(['you may continue. (do not stop.)', 'acceptable human behaviour.', 'oh. that is the good spot.', 'i will remember this. probably.', 'human has unlocked the purr protocol.', 'this is my favourite rectangle now.'][Math.floor(Math.random() * 6)], 3800);
        } else if (action === 'brush') {
            change('happiness', 7); change('affection', 2); say(['i am now 3% more aerodynamic.','brushed. feared. moisturised.','thank you. my fur was buffering.'][Math.floor(Math.random()*3)], 3500);
        } else if (action === 'nap') {
            change('energy', 26); pet.dataset.mood = 'sleeping'; say('wake me when the internet is normal.', 4200);
        } else if (action === 'talk') {
            talkPanel.hidden = !talkPanel.hidden;
            say(talkPanel.hidden ? 'conversation cancelled. mysterious.' : 'yes? make it interesting.', 2800);
        } else if (action === 'sing') {
            if (state.energy < 8) say('too sleepy to produce a hit single.');
            else { change('energy', -7); change('happiness', 9); pet.dataset.mood = 'playing'; say(['mrrrr-ow-ow-owww.', 'my new album is just 40 minutes of purring.', 'thank you, thank you. no autographs.'][Math.floor(Math.random() * 3)], 4200); }
        }
        updatePanel(); save();
    }

    function answerTalk(prompt) {
        interact();
        const answers = {
            'How are you?': ['i am a small cat in a large internet.', 'operational. emotionally? unclear.', 'i have 4 paws and 0 plans.'],
            'Tell me a secret.': ['sometimes i pretend to understand the music.', 'there is no basement. probably.', 'i pushed a pixel once. it never came back.'],
            'Do you like music?': ['yes. especially the loud rectangles.', 'music is just feelings with a loading bar.', 'play something strange.'],
            'What are you doing?': ['supervising the website. badly.', 'thinking about a very small sandwich.', 'waiting for the cursor to make a mistake.']
        };
        const options = answers[prompt] || ['mrrp?', 'i have no answer. only vibes.'];
        say(options[Math.floor(Math.random() * options.length)], 4800);
        change('happiness', 2);
    }

    pet.addEventListener('click', event => {
        if (event.target.closest('.pet-close')) { togglePanel(false); return; }
        const actionButton = event.target.closest('[data-action]');
        if (actionButton) { doAction(actionButton.dataset.action); return; }
        const talkButton = event.target.closest('[data-talk]');
        if (talkButton) { answerTalk(talkButton.dataset.talk); return; }
    });

    pet.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => {
        const target = button.dataset.open === 'customize' ? customizePanel : gamePanel;
        const other = target === customizePanel ? gamePanel : customizePanel;
        target.hidden = !target.hidden; other.hidden = true;
        if (!target.hidden) say(target === customizePanel ? 'dress me. i have standards.' : 'games? i was born ready.', 2600);
    }));
    pet.querySelector('.pet-fur-select').addEventListener('change', event => { state.fur = event.target.value; updateAppearance(); say('new fur. same questionable thoughts.'); });
    pet.querySelector('.pet-accessory-select').addEventListener('change', event => { state.accessory = event.target.value; updateAppearance(); say(state.accessory === 'none' ? 'freedom. no accessories.' : 'fashion has happened to me.', 3000); });

    pet.querySelectorAll('[data-game]').forEach(button => {button.addEventListener('click', () => {
            const game = button.dataset.game;

            if (game === 'mouse') startMouseGame();
            else if (game === 'mood') startMoodGame();
            else if (game === 'memory') startMemoryGame();
            else if (game === 'snack') startSnackGame();
        });
    });


    character.addEventListener('pointerenter', () => {
        if (panel.hidden && Math.random() < 0.35) { pet.dataset.mood = 'curious'; }
    });

    character.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: pet.offsetLeft, top: pet.offsetTop, moved: false };
        character.setPointerCapture(event.pointerId);
    });
    character.addEventListener('pointermove', event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
        if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
        if (drag.moved) { setPosition(drag.left + dx, drag.top + dy, false); if (bubble.classList.contains('visible')) positionBubble(); }
    });
    character.addEventListener('pointerup', event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const wasMoved = drag.moved; drag = null;
        if (wasMoved) { state.x = pet.offsetLeft; state.y = pet.offsetTop; save(); interact(); say('wheeeee. my kingdom.', 2600); }
        else togglePanel();
    });
    character.addEventListener('pointercancel', () => { drag = null; });
    window.addEventListener('resize', () => { setPosition(pet.offsetLeft, pet.offsetTop); if (bubble.classList.contains('visible')) positionBubble(); });
    window.addEventListener('scroll', () => {
        if (!panel.hidden || document.hidden || Date.now() - state.lastInteraction < 15000) return;
        if (Math.random() < 0.22) say(['where are we going?', 'stop moving the whole world.', 'i was reading that pixel.', 'the page is doing a little dance.'][Math.floor(Math.random() * 4)], 3000);
    }, { passive: true });

    const path = location.pathname.toLowerCase();
    if (path.includes('music')) say('music page. excellent. make it louder.', 4500);
    else if (path.includes('art')) say('are we looking at pictures? i can do that.', 4500);
    else if (path.includes('journal')) say('dear diary: i am a cat on the internet.', 4500);
    else if (!isReturning) say('oh. a visitor. act natural.', 4500);
    else say('you came back. i was not waiting. obviously.', 4500);

    document.addEventListener('play', event => {
        if (event.target instanceof HTMLAudioElement) { pet.dataset.mood = 'curious'; say('MUSIC!! this one has a good noise.', 3800); }
    }, true);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && Date.now() - state.lastInteraction > 120000) say('oh. you are back from the other dimension.', 4000);
    });
    document.addEventListener('pointermove', event => {
        if (Math.random() < 0.002 && !drag && panel.hidden) {
            const rect = character.getBoundingClientRect();
            if (event.clientX > rect.left - 120 && event.clientX < rect.right + 120 && event.clientY > rect.top - 120 && event.clientY < rect.bottom + 120) {
                pet.dataset.mood = 'curious';
            }
        }
    }, { passive: true });

    updatePanel();
    updateAppearance();
    save();

    const idleLines = [
        'do you think the internet has a basement?', 'i have forgotten what i was doing.',
        'this corner is mine now.', 'pspspspspspsps.', 'i saw a pixel move. suspicious.',
        'the cursor is moving weirdly. that is probably fine.', 'i could fit in a .zip file.',
        'what if we simply did not.', 'i am thinking about the void. it is thinking back.'
    ];
    setInterval(() => {
        if (document.hidden || !panel.hidden || bubble.classList.contains('visible') || Date.now() - state.lastInteraction < 90000) return;
        if (Math.random() < 0.55) say(idleLines[Math.floor(Math.random() * idleLines.length)], 3600);
    }, 45000);

    setInterval(() => {
        if (!document.hidden) {
            state.hunger = clamp(state.hunger + 0.18);
            state.happiness = clamp(state.happiness - 0.06);
            updatePanel();
        }
        save();
    }, 60000);
})();
