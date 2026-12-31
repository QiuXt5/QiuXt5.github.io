(() => {
    const shoreURL = new URL(
        '../images/orbit-shore.png',
        document.currentScript.src
    );

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    function sprite(parent, name, rows) {
        const colors = {
            x: '#22213e',
            b: '#6bc9e8',
            c: '#b4f3ff',
            p: '#eb80a6',
            g: '#ffca78',
            w: '#fff1d8',
            d: '#a46750',
            s: '#79658a'
        };

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(...rows.map(row => row.length));
        canvas.height = rows.length;
        canvas.className = name;
        canvas.setAttribute('aria-hidden', 'true');

        const ctx = canvas.getContext('2d');

        rows.forEach((row, y) => {
            [...row].forEach((pixel, x) => {
                if (!colors[pixel]) return;
                ctx.fillStyle = colors[pixel];
                ctx.fillRect(x, y, 1, 1);
            });
        });

        parent.appendChild(canvas);
        return canvas;
    }

    const computer = [
        '.............xxxx...',
        '.............xpppx..',
        '.............xppppx.',
        '.............xpppx..',
        '..xxxxxxxxxxxxxxx...',
        '.xcccccccccccccccx..',
        '.xbxxxxxxxxxxxxxbx..',
        '.xbxcxxxxxxxxxxxbx..',
        '.xbxxcxxxxxxxxxxbx..',
        '.xbxcxxccccxxxxxbx..',
        '.xbxxxxxxxxxxxxxbx..',
        '.xbbbbbbbbbbbbbbbx..',
        '..xxxxxxxxxxxxxxx...',
        '.......xsssx........',
        '.....xxxxxxxxx......',
        '..xxxxxxxxxxxxxxx...',
        '.xwwwwwwwwwwwwwwwx..',
        '..xxxxxxxxxxxxxxx...'
    ];

    const cottage = [
        '.............xxx....',
        '........xx...xdx....',
        '.......xggx..xdx....',
        '......xgddgx.xdx....',
        '.....xgddddgxddx....',
        '....xgddddddgggx....',
        '...xgddddddddddgx...',
        '..xxxxxxxxxxxxxxxx..',
        '...xwwwwwwwwwwwwx...',
        '...xwxxxxwwwxxxwx...',
        '...xwxggxwwwxdxwx...',
        '...xwxggxwwwxdxwx...',
        '...xwxxxxwwwxdxwx...',
        '...xwwwwwwwwxdxwx...',
        '...xxxxxxxxxxxxxx...'
    ];

    const sparrow = [
        '......xxxxx.....',
        '.....xdddddxx...',
        '....xddwwwwdx...',
        '....xdwwxwwxx...',
        '....xdwwxwwxgg..',
        '...xxswwwwxx....',
        '..xddsswwwwx....',
        '.xdddddsswwx....',
        'xxddddsswwx.....',
        '..xxxxxxxx......',
        '....x..x........',
        '...xx..xx.......'
    ];

    function burst(button) {
        if (reduced.matches) return;

        const colors = ['#ffe69a', '#ffc66e', '#fff9d5'];

        for (let i = 0; i < 10; i++) {
            const spark = document.createElement('span');
            spark.className = 'read-spark';
            spark.setAttribute('aria-hidden', 'true');
            spark.style.background = colors[i % colors.length];
            button.appendChild(spark);

            const angle = i * Math.PI * 2 / 10;
            const x = Math.cos(angle) * 66;
            const y = Math.sin(angle) * 28;

            const animation = spark.animate([
                {
                    transform: `translate(${x * .7}px, ${y * .7}px)`,
                    opacity: 1
                },
                {
                    transform: `translate(${x * 1.4}px, ${y * 1.6}px)`,
                    opacity: 0
                }
            ], {
                duration: 380,
                easing: 'cubic-bezier(.15,.65,.3,1)'
            });

            animation.onfinish = () => spark.remove();
            animation.oncancel = () => spark.remove();
        }
    }

    function entrance(cards) {
        if (reduced.matches || !window.IntersectionObserver) return;

        const tile = document.createElement('canvas');
        tile.width = 288;
        tile.height = 192;
        const ctx = tile.getContext('2d');
        const masks = [];

        for (let step = 0; step < 8; step++) {
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 12; col++) {
                    const order = (row * 17 + col * 13 + row * col) % 8;
                    if (order <= step) {
                        ctx.fillRect(col * 24, row * 24, 24, 24);
                    }
                }
            }
            masks.push(`url(${tile.toDataURL()})`);
        }

        const applyMask = (card, value) => {
            card.style.maskImage = value;
            card.style.webkitMaskImage = value;
        };

        const clearMask = card => {
            card.style.removeProperty('mask-image');
            card.style.removeProperty('-webkit-mask-image');
        };

        cards.forEach(card => applyMask(card, masks[0]));

        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;

                const card = entry.target;
                observer.unobserve(card);

                if (reduced.matches || entry.boundingClientRect.top < 0) {
                    clearMask(card);
                    continue;
                }

                let frame = 1;
                const timer = setInterval(() => {
                    if (
                        frame === masks.length ||
                        reduced.matches ||
                        card.matches(':focus-within')
                    ) {
                        clearInterval(timer);
                        clearMask(card);
                        return;
                    }

                    applyMask(card, masks[frame++]);
                }, 42);
            }
        }, { threshold: .04 });

        cards.forEach(card => observer.observe(card));

        reduced.addEventListener('change', () => {
            if (!reduced.matches) return;
            observer.disconnect();
            cards.forEach(clearMask);
        });
    }

    function profileScene() {
        const profile = document.querySelector('#card-div');
        if (!profile) return;

        const shore = new Image();

        shore.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.className = 'profile-sky';
            canvas.width = 150;
            canvas.height = 62;
            canvas.setAttribute('aria-hidden', 'true');
            profile.prepend(canvas);
            profile.classList.add('has-sky');

            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;

            const box = (x, y, w, h, color) => {
                ctx.fillStyle = color;
                ctx.fillRect(Math.round(x), Math.round(y), w, h);
            };

            const daySky = [
                '#59519b', '#7765b5', '#ac75b6',
                '#dc85a1', '#ffad89', '#ffd393'
            ];

            const nightSky = [
                '#15163d', '#1e2156', '#292d71',
                '#393c88', '#514a99', '#8d638c'
            ];

            let timer;
            let visible = false;

            function draw() {
                const dark = document.documentElement.dataset.theme === 'dark';
                const t = reduced.matches ? 0 : performance.now() / 1000;
                const sky = dark ? nightSky : daySky;

                sky.forEach((color, i) => {
                    box(0, i * 11, 150, 11, color);
                });

                if (dark) {
                    for (let i = 0; i < 22; i++) {
                        const x = (i * 37 + 11) % 150;
                        const y = (i * 13 + 3) % 30;
                        ctx.globalAlpha = .57 + .4 * Math.sin(t * 1.4 + i);
                        box(x, y, 1, 1, '#d6f9ff');
                    }
                    ctx.globalAlpha = 1;
                }

                const sunY = 15 + Math.sin(t * .28);

                for (let y = -7; y <= 7; y++) {
                    for (let x = -7; x <= 7; x++) {
                        if (x*x + y*y > 52) continue;
                        if (dark && (x - 3)**2 + (y + 2)**2 < 44) continue;
                        box(118 + x, sunY + y, 1, 1,
                            dark ? '#b9edff' : '#ffefac');
                    }
                }

                for (let i = 0; i < 3; i++) {
                    const x = ((t * (1.2 + i * .5) + i * 58) % 190) - 30;
                    const y = 6 + i * 7;
                    const color = dark ? '#737bb7' : '#ffe1bf';
                    ctx.globalAlpha = dark ? .35 : .78;
                    box(x, y, 21, 2, color);
                    box(x + 4, y - 2, 13, 2, color);
                    box(x + 7, y - 4, 6, 2, color);
                }

                ctx.globalAlpha = 1;

                if (dark) {
                    const meteor = t % 13;
                    if (meteor < 1.2) {
                        for (let i = 0; i < 8; i++) {
                            ctx.globalAlpha = 1 - i / 8;
                            box(124 - meteor * 42 + i,
                                3 + meteor * 16 - i / 2,
                                1, 1, '#d3f9ff');
                        }
                    }
                } else {
                    const birdX = (t * 7) % 190 - 20;
                    const birdY = 14 + Math.sin(t * .6) * 3;
                    const flap = Math.sin(t * 5) > 0 ? 1 : -1;

                    box(birdX, birdY, 2, 1, '#453556');
                    box(birdX - 2, birdY + flap, 2, 1, '#453556');
                    box(birdX + 2, birdY + flap, 2, 1, '#453556');
                }

                ctx.globalAlpha = 1;
                ctx.drawImage(shore, 96, 0, 150, 60, 0, 2, 150, 60);

                for (const x of [10, 17, 30, 36]) {
                    ctx.globalAlpha = .55 + .3 * Math.sin(t * 1.6 + x);
                    box(x, 39, 3, 3, dark ? '#fff59a' : '#ffcf81');
                }

                for (let i = 0; i < 3; i++) {
                    const age = (t * .25 + i / 3) % 1;
                    ctx.globalAlpha = .55 * (1 - age);
                    box(31 + Math.sin(age * 5) * 2,
                        22 - age * 13, 2, 2, '#ffe9df');
                }

                ctx.globalAlpha = 1;
            }

            function sync() {
                clearInterval(timer);
                draw();

                if (visible && !document.hidden && !reduced.matches) {
                    timer = setInterval(draw, 125);
                }
            }

            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                sync();
            }).observe(canvas);

            new MutationObserver(draw).observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['data-theme']
            });

            document.addEventListener('visibilitychange', sync);
            reduced.addEventListener('change', sync);
            sync();
        };

        shore.src = shoreURL;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const cards = [...document.querySelectorAll('#home-posts .post')];

        cards.forEach(card => {
            const category = card.querySelector('.category a')
                ?.textContent.trim().toLowerCase();

            const edge = document.createElement('span');
            edge.className = 'post-edge';
            edge.setAttribute('aria-hidden', 'true');
            card.appendChild(edge);

            sprite(card, 'post-art', category === 'ctf' ? computer : cottage);

            const button = card.querySelector('.go-post');

            button?.addEventListener('pointerdown', event => {
                if (event.button === 0) burst(button);
            });

            button?.addEventListener('keydown', event => {
                if (event.key === 'Enter' && !event.repeat) burst(button);
            });
        });

        if (cards.length > 1) {
            const bird = document.createElement('span');
            bird.className = 'post-sparrow';
            bird.setAttribute('aria-hidden', 'true');
            cards[1].appendChild(bird);

            sprite(bird, 'sparrow-frame', sparrow);

            const eyelid = document.createElement('canvas');
            eyelid.className = 'sparrow-eyelid';
            eyelid.width = 16;
            eyelid.height = 12;
            eyelid.setAttribute('aria-hidden', 'true');
            const eyelidContext = eyelid.getContext('2d');
            eyelidContext.fillStyle = '#fff1d8';
            eyelidContext.fillRect(8, 3, 1, 1);
            eyelidContext.fillStyle = '#22213e';
            eyelidContext.fillRect(7, 4, 3, 1);
            bird.appendChild(eyelid);
        }

        entrance(cards);
        profileScene();
    }, { once: true });
})();
