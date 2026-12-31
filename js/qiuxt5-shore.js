(() => {
    const shores = document.querySelectorAll('.pixel-shore');
    if (!shores.length || !window.IntersectionObserver) return;

    // All detail positions use the original 640 × 60 sprite grid.
    const stars = [
        [24, 2, 1], [74, 10, 2], [164, 14, 1], [214, 24, 1], [265, 30, 2],
        [375, 30, 1], [426, 17, 2], [492, 10, 1], [530, 3, 2], [601, 5, 1]
    ];
    const windows = [
        [446, 33], [462, 30], [483, 22], [486, 31], [496, 32], [515, 29],
        [518, 35], [537, 20], [534, 32], [549, 19], [552, 22], [563, 23],
        [575, 27], [581, 34], [592, 23], [605, 18], [608, 15], [620, 26]
    ];
    const towers = [[483, 12], [515, 19], [549, 3], [591, 9], [605, 2], [623, 8]];
    const flock = [[0, 0, 1], [-17, 6, 1], [-29, -3, .8]];
    const birdWidth = 15;
    const birdHeight = 11;
    const flapFrames = [2, 3, 2, 1, 0, 1];
    const wingPoses = [
        [ // Lifted wing.
            '....oo.........',
            '....owo........',
            '.....owo.......',
            '......owo......',
            '.......owo.oog.',
            '.oo...oowoowwo.',
            '..oosoooowwwoo.',
            '...ooossssoo...',
            '......oooo.....',
        ],
        [ // Feather tips sweep behind the shoulder.
            '', '',
            '...oo..........',
            '....owoo.......',
            '.....owwwo.oog.',
            '.oo...oswoowwo.',
            '..oosoooowwwoo.',
            '...ooossssoo...',
            '......oooo.....',
        ],
        [ // Wings outstretched, also used for gliding.
            '', '', '',
            '..ooo..........',
            '...owwooo..oog.',
            '.oo.oswwwoowwo.',
            '..oosoooowwwoo.',
            '...ooossssoo...',
            '......oooo.....',
        ],
        [ // Downstroke.
            '', '', '', '',
            '...........oog.',
            '.oo...ooooowwo.',
            '..oosowwsswwoo.',
            '...oooswwooo...',
            '.....oswo......',
            '....oswo.......',
            '....oo.........',
        ],
    ];
    const birdPalette = { o: '#352744', w: '#ffefcc', s: '#ce8c92', g: '#ffba73' };
    const image = new Image();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    function buildBirdAtlas() {
        const atlas = document.createElement('canvas');
        atlas.width = birdWidth * wingPoses.length;
        atlas.height = birdHeight;
        const ctx = atlas.getContext('2d');
        wingPoses.forEach((rows, pose) => rows.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) {
                const color = birdPalette[row[x]];
                if (!color) continue;
                ctx.fillStyle = color;
                ctx.fillRect(pose * birdWidth + x, y, 1, 1);
            }
        }));
        return atlas;
    }

    const birds = buildBirdAtlas();

    function draw(ctx, time, night, scene) {
        const hero = ctx.canvas.parentElement.id === 'home-head';
        const sky = hero ? 1 : night;
        const starlight = themeTint([113, 97, 206], [255, 249, 219], sky);
        const smoke = themeTint([150, 125, 165], [255, 223, 207], sky);
        function box(x, y, width, height, color, opacity = 1) {
            ctx.globalAlpha = opacity;
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(x), Math.round(y), width, height);
        }

        ctx.clearRect(0, 0, image.width, image.height);
        ctx.globalAlpha = 1;
        ctx.drawImage(image, 0, 0);

        // Small bands of cloud drift above the ridge. Clear sky returns as night falls.
        for (let i = 0; i < 3; i++) {
            const drift = (time * (.027 + .006 * i) + i / 3) % 1;
            const x = 149 + drift * 273;
            const y = 4 + i * 4;
            const opacity = (1 - night) * Math.sin(drift * Math.PI) * (hero ? .31 : .6);
            const rim = hero ? '#e8bad2' : '#998ec4';
            box(x + 4, y - 2, 11 + i * 4, 2, rim, opacity * .65);
            box(x, y, 22 + i * 7, 2, rim, opacity);
            box(x + 2, y + 2, 14 + i * 5, 1, '#cf9dbb', opacity * .6);
        }

        // Dim the existing stars individually, extending their tips at peak brightness.
        stars.forEach(([x, y, radius], i) => {
            const pulse = .5 + .5 * Math.cos(time * (1.4 + i % 4 * .32) + i * 3.8);
            const size = radius * 2 + 1;
            ctx.clearRect(x - radius, y - radius, size, size);
            ctx.globalAlpha = .52 + .48 * pulse;
            ctx.drawImage(image, x - radius, y - radius, size, size, x - radius, y - radius, size, size);
            if (pulse > .8) {
                const glow = (pulse - .8) * 4;
                box(x, y - radius - 1, 1, size + 2, starlight, glow * .6);
                box(x - radius - 1, y, size + 2, 1, starlight, glow * .6);
            }
        });

        // Replace the painted smoke puff with wisps drifting from the chimney.
        ctx.clearRect(129, 14, 2, 1);
        for (let i = 0; i < 4; i++) {
            const age = (time * .24 + i / 4) % 1;
            const x = 127 + age * 10 + Math.sin(age * 9 + time) * 1.6;
            const y = 19 - age * 19;
            const opacity = .88 * (1 - age * age);
            box(x, y, 2 + Math.floor(age * 4), 2, smoke, opacity);
            box(x + 1, y - 1, 2, 1, smoke, opacity * .65);
        }
        [106, 113, 126, 132].forEach((x, i) => {
            const warmth = .28 + .24 * Math.sin(time * 1.6 + i * 1.8);
            box(x, 37, 3, 2, '#ed763c', warmth);
            box(x, 40, 3, 1, '#fff9bb', .65 - warmth);
            box(x - 2, 46 + i % 2, 4, 1, '#ffad63', sky * warmth * .8);
        });

        // Warm points rise and wink out close to the trees as the night deepens.
        for (let i = 0; i < 8; i++) {
            const age = (time * (.16 + i % 3 * .04) + i * .37) % 1;
            const x = 55 + i * 19 + 4 * Math.cos(age * 6 + i);
            const y = 47 - age * (8 + i % 3 * 4) + i % 4;
            const light = sky * Math.sin(age * Math.PI) ** 3;
            box(x - 1, y, 3, 1, '#ffb86b', light * .38);
            box(x, y, 1, 1, '#fff1a4', light);
        }

        windows.forEach(([x, y], i) => {
            const light = .5 + .5 * Math.sin(time * (.74 + i % 3 * .2) + i * 2.3);
            box(x, y, 2, 1, i % 3 ? '#89f4ff' : '#ffd18e', light * light);
        });
        towers.forEach(([x, y], i) => {
            const beacon = (.5 + .5 * Math.cos(time * 2.8 + i * 2)) ** 5;
            box(x - 1, y - 1, 3, 3, '#ff629b', .45 * beacon);
            box(x, y, 1, 1, '#ffedd0', beacon);
        });

        // Paired lights trace the river road under the buildings in both directions.
        for (let i = 0; i < 3; i++) {
            const trip = (time * (.13 + i * .017) + i * .34) % 1;
            const direction = i % 2 ? -1 : 1;
            const x = 417 + (direction === 1 ? trip : 1 - trip) * 218;
            const y = 49 - (x - 417) * .041 + i % 2;
            const visible = Math.min(1, trip * 13, (1 - trip) * 13);
            box(x - 2, y, 6, 2, '#201a44', visible);
            box(x + 3 * direction, y, 2, 1, '#defdff', visible);
            box(x - 2 * direction, y + 1, 1, 1, '#ff8aa7', visible);
            box(x + direction, y + 3, 3, 1, '#6fd4f9', visible * sky * .4);
        }

        for (let i = 0; i < 18; i++) {
            const wave = time * (1.3 + i % 3 * .23) + i * 3.7;
            const x = 237 + (i * 47) % 157 + 6 * Math.sin(wave * .5);
            const shimmer = (.5 + .5 * Math.cos(wave)) ** 2;
            box(x, 50 + i % 8, 2 + i % 6, 1, x > 316 ? '#86ccff' : '#ffbf89', shimmer * .65);
        }

        const crossing = ((time - scene.start + 5) % 19) / 16;
        if (crossing < 1) {
            const x = 241 + crossing * 150;
            const y = 51 + Math.round(Math.sin(time * 2.4) * .55);
            const visible = Math.min(1, crossing * 12, (1 - crossing) * 12);
            box(x - 5, y - 1, 11, 1, '#ffd19b', visible);
            box(x - 4, y, 9, 2, '#7b4a75', visible);
            box(x - 3, y + 2, 7, 1, '#392958', visible);
            box(x - 2, y - 4, 5, 3, '#694366', visible);
            box(x - 1, y - 3, 3, 2, '#ffdb92', visible * (.52 + sky * .48));
            box(x - 3, y + 4, 5, 1, '#fcb074', visible * sky * .48);
            for (let i = 0; i < 3; i++) {
                const wake = (time * .48 + i / 3) % 1;
                box(x - 8 - wake * 16, y + 1 + i, 3 + i, 1, '#a0d7ff', visible * (1 - wake) * .64);
            }
        }

        const meteor = ((time - scene.nightStart + 10) % 12) / 1.5;
        const secondMeteor = ((time - scene.nightStart + 5) % 19) / 1.6;
        if (night > 0) {
            shootingStar(meteor, 408, 1, 108, 35, '#a1dbff');
            shootingStar(secondMeteor, 277, -5, 85, 27, '#b9a8ff');
        }
        function shootingStar(age, startX, startY, dx, dy, tail) {
            if (age >= 1) return;
            const x = startX - age * dx;
            const y = startY + age * dy;
            const light = night * Math.sin(age * Math.PI);
            for (let i = 1; i <= 18; i++) {
                box(x + i * 2, y - i * dy / dx * 2, 2, 1, tail, light * (1 - i / 19) ** 2);
            }
            box(x - 1, y, 4, 1, '#ffe1ab', light);
            box(x, y - 1, 2, 3, '#fff4d5', light);
        }

        if (night < 1) {
            const skyTime = time - scene.dayStart;
            const flight = ((skyTime + 3.2) % 18) / 13.6;
            if (flight >= 1) return;
            ctx.globalAlpha = (1 - night) * Math.min(1, flight * 12, (1 - flight) * 10);
            flock.forEach(([dx, dy, scale], i) => {
                const rhythm = (skyTime + i * .29) % 3.6;
                const gliding = rhythm >= 2.24;
                const flex = (rhythm / .56) % 1;
                const pose = gliding ? 2 : flapFrames[Math.floor(flex * flapFrames.length)];
                const x = 142 + flight * 303 + dx + 3 * Math.sin(flight * 12 + i);
                const y = 13 + 5 * Math.cos(flight * 6) + dy + 2 * Math.sin(skyTime * 1.8 + i) +
                    (gliding ? 2 * Math.sin((rhythm - 2.24) / 1.36 * Math.PI) : Math.sin(flex * Math.PI * 2));
                ctx.drawImage(birds, pose * birdWidth, 0, birdWidth, birdHeight,
                    Math.round(x), Math.round(y), Math.round(birdWidth * scale), Math.round(birdHeight * scale));
            });
        }
    }

    image.onload = () => {
        const visible = new Map();
        let timer;
        function paint() {
            const time = performance.now() / 1000;
            const night = themeNightLevel();
            for (const [ctx, scene] of visible) {
                // Keep the outgoing flight moving until it has faded away.
                if (night === 0) scene.nightStart = time;
                if (night === 1) scene.dayStart = time;
                draw(ctx, time, night, scene);
            }
        }

        function sync() {
            clearInterval(timer);
            if (reduced.matches) {
                for (const canvas of shores) {
                    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
                    canvas.classList.remove('is-animated');
                }
                return;
            }
            if (!visible.size || document.hidden) return;
            paint();
            for (const ctx of visible.keys()) ctx.canvas.classList.add('is-animated');
            timer = setInterval(paint, 40);
        }

        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                const ctx = entry.target.getContext('2d');
                if (!ctx) continue;
                const start = performance.now() / 1000;
                if (entry.isIntersecting) {
                    ctx.imageSmoothingEnabled = false;
                    visible.set(ctx, { start, dayStart: start, nightStart: start });
                } else {
                    visible.delete(ctx);
                }
            }
            sync();
        });
        for (const canvas of shores) observer.observe(canvas);
        document.addEventListener('visibilitychange', sync);
        reduced.addEventListener('change', sync);
    };
    image.src = new URL('../images/orbit-shore.png', document.currentScript.src);
})();
