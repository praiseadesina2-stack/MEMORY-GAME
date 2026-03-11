    // ============================================
    // IMAGE CARDS — place these .jpg files in the
    // SAME folder as this HTML file.
    // ============================================
    const cardImages = [
      './images/card1.jpg',
      './images/card2.jpg',
      './images/card3.jpg',
      './images/card4.jpg',
      './images/card5.jpg',
      './images/card6.jpg',
      './images/card7.jpg',
      './images/card8.jpg',
      './images/card9.jpg',
      './images/card10.jpg',
      './images/card11.jpg',
      './images/card12.jpg'
    ];

    // Emoji fallbacks shown if an image fails to load
    const fallbackEmojis = ['🚀','🎮','🎨','🎵','⚡','🔥','💎','🌟','🎯','🏆','🎪','🎭'];

    // ============================================
    // GAME STATE
    // ============================================
    let flippedCards = [];
    let matchedPairs = 0;
    let moves = 0;
    let gameStarted = false;
    let timer = 0;
    let timerInterval = null;
    let soundEnabled = true;
    let locked = false; // prevents clicking while checking

    // DOM refs
    const gameBoard      = document.getElementById('gameBoard');
    const movesDisplay   = document.getElementById('moves');
    const matchesDisplay = document.getElementById('matches');
    const timerDisplay   = document.getElementById('timer');
    const bestTimeDisplay= document.getElementById('bestTime');
    const gameStatus     = document.getElementById('gameStatus');
    const restartBtn     = document.getElementById('restartBtn');
    const soundToggle    = document.getElementById('soundToggle');
    const soundIcon      = document.getElementById('soundIcon');
    const victoryModal   = document.getElementById('victoryModal');
    const playAgainBtn   = document.getElementById('playAgainBtn');
    const finalTime      = document.getElementById('finalTime');
    const finalMoves     = document.getElementById('finalMoves');

    // ============================================
    // AUDIO
    // ============================================
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    function playSound(type) {
      if (!soundEnabled) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;

      switch (type) {
        case 'flip':
          osc.frequency.value = 800;
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
          osc.start(now); osc.stop(now + 0.1);
          break;
        case 'match':
          osc.frequency.value = 1200;
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
          osc.start(now); osc.stop(now + 0.3);
          break;
        case 'wrong':
          osc.frequency.value = 300;
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
          osc.start(now); osc.stop(now + 0.2);
          break;
        case 'win':
          [523, 659, 784, 1047].forEach((freq, i) => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.connect(g); g.connect(audioCtx.destination);
            o.frequency.value = freq;
            const t = now + i * 0.15;
            g.gain.setValueAtTime(0.2, t);
            g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
            o.start(t); o.stop(t + 0.3);
          });
          break;
      }
    }

    // ============================================
    // INIT GAME
    // ============================================
    function initGame() {
      flippedCards = [];
      matchedPairs = 0;
      moves = 0;
      gameStarted = false;
      locked = false;

      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      timer = 0;

      movesDisplay.textContent   = '0';
      matchesDisplay.textContent = '0/12';
      timerDisplay.textContent   = '0:00';
      gameStatus.textContent     = '';

      // Build 12 pairs
      const pairs = [...cardImages, ...cardImages];
      const shuffled = pairs.sort(() => Math.random() - 0.5);

      gameBoard.innerHTML = shuffled.map((img, i) => {
        const idx = cardImages.indexOf(img);
        const emoji = fallbackEmojis[idx];
        return `
          <div class="card-wrap">
            <div class="thecard" data-image="${img}" style="animation-delay:${i * 30}ms">
              <div class="thefront"></div>
              <div class="theback">
                <img src="${img}" alt="card" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
                <span class="emoji-fallback" style="display:none;font-size:clamp(2rem,4vw,3rem)">${emoji}</span>
              </div>
            </div>
          </div>`;
      }).join('');

      document.querySelectorAll('.thecard').forEach(card => {
        card.addEventListener('click', handleCardClick);
        card.addEventListener('animationend', () => card.classList.add('ready'), { once: true });
      });

      loadBestTime();
      gameStatus.textContent = '🎮 Click any card to begin!';
    }

    // ============================================
    // CARD CLICK
    // ============================================
    function handleCardClick(e) {
      const card = e.currentTarget;

      if (locked) return;
      if (card.classList.contains('flipped') || card.classList.contains('matched')) return;
      if (flippedCards.length >= 2) return;

      if (!gameStarted) {
        startTimer();
        gameStarted = true;
        gameStatus.textContent = '🧠 Match all pairs!';
      }

      if (audioCtx.state === 'suspended') audioCtx.resume();

      card.classList.add('flipped');
      playSound('flip');
      flippedCards.push(card);

      if (flippedCards.length === 2) {
        moves++;
        movesDisplay.textContent = moves;
        locked = true;
        checkForMatch();
      }
    }

    // ============================================
    // MATCH CHECK
    // ============================================
    function checkForMatch() {
      const [c1, c2] = flippedCards;
      const match = c1.dataset.image === c2.dataset.image;

      setTimeout(() => {
        if (match) {
          c1.classList.add('matched');
          c2.classList.add('matched');
          playSound('match');
          matchedPairs++;
          matchesDisplay.textContent = `${matchedPairs}/12`;
          gameStatus.textContent = '✅ Perfect Match!';
          flippedCards = [];
          locked = false;
          if (matchedPairs === 12) setTimeout(handleWin, 500);
        } else {
          c1.classList.add('shake');
          c2.classList.add('shake');
          playSound('wrong');
          gameStatus.textContent = '❌ Try Again!';
          setTimeout(() => {
            c1.classList.remove('flipped', 'shake');
            c2.classList.remove('flipped', 'shake');
            flippedCards = [];
            locked = false;
          }, 700);
        }
      }, 600);
    }

    // ============================================
    // TIMER
    // ============================================
    function startTimer() {
      timerInterval = setInterval(() => {
        timer++;
        const m = Math.floor(timer / 60);
        const s = timer % 60;
        timerDisplay.textContent = `${m}:${s.toString().padStart(2, '0')}`;
      }, 1000);
    }

    function stopTimer() {
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    }

    // ============================================
    // WIN
    // ============================================
    function handleWin() {
      stopTimer();
      playSound('win');

      const m = Math.floor(timer / 60);
      const s = timer % 60;
      const timeStr = `${m}:${s.toString().padStart(2, '0')}`;

      finalTime.textContent  = timeStr;
      finalMoves.textContent = moves;
      saveBestTime(timer);

      setTimeout(() => {
        victoryModal.classList.add('show');
        gameStatus.textContent = '🎉 YOU WIN! 🎉';
      }, 500);
    }

    // ============================================
    // BEST TIME
    // ============================================
    function saveBestTime(t) {
      const best = localStorage.getItem('memoryGameBestTime');
      if (!best || t < parseInt(best)) {
        localStorage.setItem('memoryGameBestTime', t.toString());
        loadBestTime();
      }
    }

    function loadBestTime() {
      const best = localStorage.getItem('memoryGameBestTime');
      if (best) {
        const m = Math.floor(best / 60);
        const s = best % 60;
        bestTimeDisplay.textContent = `${m}:${s.toString().padStart(2, '0')}`;
      } else {
        bestTimeDisplay.textContent = '--:--';
      }
    }

    // ============================================
    // CONTROLS
    // ============================================
    soundToggle.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
      if (soundEnabled && audioCtx.state === 'suspended') audioCtx.resume();
    });

    restartBtn.addEventListener('click', () => {
      playSound('flip');
      initGame();
    });

    playAgainBtn.addEventListener('click', () => {
      victoryModal.classList.remove('show');
      playSound('flip');
      initGame();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'r' || e.key === 'R') initGame();
      if (e.key === 'Escape' && victoryModal.classList.contains('show')) {
        victoryModal.classList.remove('show');
        initGame();
      }
    });

    // ============================================
    // START
    // ============================================
    initGame();