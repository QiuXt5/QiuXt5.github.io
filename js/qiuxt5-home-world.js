(() => {
    const host = document.getElementById('home-info');
    if (!host) return;
    const heading = host.querySelector('h1');
    const back = host.querySelector('#home-orbit-canvas-back').getContext('2d');
    const front = host.querySelector('#home-orbit-canvas-front').getContext('2d');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const tau = 2 * Math.PI;
    const { sin, cos, round, sqrt } = Math;
    const ink = '#100e29';
    const ice = '#66eaff';
    const lavender = '#bea4ff';
    const randomBinaryDelay = () => 2.5 + Math.random() * 2.5;
    let time = 0;
    let night = Number(root.dataset.theme === 'dark');
    let binaryFlipped = false;
    let nextBinarySwitch = randomBinaryDelay();

    function surface(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.setAttribute('aria-hidden', 'true');
        return canvas.getContext('2d');
    }

    const alphabet = {
        'Q': ['0111110','1100011','1100011','1100011','1100011','1101011','1100110','0111110','0000011'],
        'i': ['001100','001100','000000','011100','001100','001100','001100','001100','011110'],
        'u': ['0000000','0000000','0000000','1100011','1100011','1100011','1100011','1100011','0111111'],
        'X': ['1100011','1100011','0110110','0011100','0001000','0011100','0110110','1100011','1100011'],
        '0': ['0111110','1100011','1100011','1100111','1101011','1110011','1100011','1100011','0111110'],
        'x': ['0000000','0000000','0000000','1100011','0110110','0011100','0011100','0110110','1100011'],
        't': ['011000','011000','011000','111111','011000','011000','011000','011001','001110'],
        '5': ['1111111','1100000','1100000','1111110','0000011','0000011','0000011','1100011','0111110'],
        'B': ['1111110','1100011','1100011','1100011','1111110','1100011','1100011','1100011','1111110'],
        'l': ['1110','0110','0110','0110','0110','0110','0110','0110','1111'],
        'o': ['0000000','0000000','0000000','0111110','1100011','1100011','1100011','1100011','0111110'],
        'g': ['0000000','0000000','0000000','0111111','1100011','1100011','1100011','0111111','0000011','0000011','0111110'],
        ' ': ['000']
    };

    function wordmark() {
        const text = heading.textContent.trim();
        const wordEnd = text.indexOf(' ');
        const letters = Array.from(text, letter => alphabet[letter]);
        if (letters.includes(undefined)) return;
        const width = letters.reduce((total, glyph) => total + glyph[0].length + 1, 0);
        const title = surface(width * 2 + 4, 29);
        title.canvas.className = 'wordmark';
        const cells = [];
        let cursor = 3;
        for (const [index, glyph] of letters.entries()) {
            const warm = wordEnd < 0 || index < wordEnd;
            glyph.forEach((row, rowIndex) => {
                [...row].forEach((bit, column) => {
                    if (bit === '1') cells.push([cursor + column * 2, 2 + rowIndex * 2, warm]);
                });
            });
            cursor += (glyph[0].length + 1) * 2;
        }
        title.fillStyle = '#090722';
        for (const [left, top] of cells) title.fillRect(left - 3, top - 2, 8, 9);
        for (const [left, top, warm] of cells) {
            title.fillStyle = warm ? '#a44550' : '#484896';
            title.fillRect(left, top + 2, 2, 2);
        }
        for (const [left, top, warm] of cells) {
            title.fillStyle = warm ? '#ffe2a4' : '#b6eaff';
            title.fillRect(left, top, 2, 2);
            if (top < 13) {
                title.fillStyle = '#fffef4';
                title.fillRect(left, top, 2, 2);
            }
        }
        heading.appendChild(title.canvas);
    }
    wordmark();

    const world = surface(160, 160);
    world.canvas.className = 'planet';
    host.prepend(world.canvas);
    const rim = surface(160, 160);
    const globe = new Path2D();
    const speckle = (index) => {
        const seed = sin(index * 17.73 + 4.82) * 9734.48;
        return seed - Math.floor(seed);
    };
    for (let row = 0; row < 160; row++) {
        const half = round(sqrt(80 ** 2 - (row - 79.5) ** 2));
        globe.rect(80 - half, row, 2 * half, 1);
        for (let column = 80 - half; column < 80 + half; column++) {
            const distance = Math.hypot(column - 79.5, row - 79.5);
            const bright = row + column < 151;
            const dither = (column + row) % 2;
            let shade;
            if (distance > 78) shade = ink;
            else if (distance > 76.6) shade = column < 78 ? '#ffdb8e' : '#a5faff';
            else if (distance > 75) shade = bright ? '#fff8dca6' : '#6351b2';
            else if (distance > 72 + dither) shade = bright ? '#fff1ac52' : '#120b42aa';
            else if (distance > 67 + dither * 3) shade = bright ? '#ffecbf32' : '#110a406b';
            else if (distance > 60 + dither * 6 && !bright) shade = '#1d124a40';
            else continue;
            rim.fillStyle = shade;
            rim.fillRect(column, row, 1, 1);
        }
    }
    world.clip(globe);

    function box(left, top, width, height, color) {
        world.fillStyle = color;
        world.fillRect(round(left), round(top), width, height);
    }

    function disc(centerX, centerY, radius, color) {
        for (let row = -radius; row <= radius; row++) {
            const half = Math.floor(sqrt((radius + .3) ** 2 - row ** 2));
            box(centerX - half, centerY + row, half * 2 + 1, 1, color);
        }
    }

    function stroke(startX, startY, endX, endY, color, width = 1) {
        const steps = Math.max(Math.abs(startX - endX), Math.abs(startY - endY), 1);
        for (let step = 0; step <= steps; step++) {
            const ratio = step / steps;
            box(startX + (endX - startX) * ratio, startY + (endY - startY) * ratio, width, width, color);
        }
    }

    function sky(colors, nightColors) {
        colors.forEach((color, layer) => {
            const top = layer * 10;
            box(0, top, 160, 11, color);
            world.globalAlpha = night;
            box(0, top, 160, 11, nightColors[layer]);
            world.globalAlpha = 1;
        });
    }

    function ridge(points, base, edge) {
        for (let index = 1; index < points.length; index++) {
            const [start, startY] = points[index - 1];
            const [end, endY] = points[index];
            for (let column = start; column < end; column++) {
                const top = startY + (endY - startY) * (column - start) / (end - start);
                const offset = Math.floor(speckle(column + startY) * 2);
                box(column, top + offset, 1, 34, base);
                if (endY < startY) box(column, top + offset, 1, 1 + offset, edge);
            }
        }
    }

    function clouds(left, top, size) {
        const light = themeTint([255, 242, 189], [211, 144, 176], night);
        const shadow = themeTint([255, 177, 140], [158, 101, 159], night);
        box(left, top, size, 2, shadow);
        box(left + 4, top - 2, size - 8, 3, light);
        box(left + 8, top - 4, 8, 3, light);
        box(left - 4, top + 1, 8, 1, light);
        box(left + size - 6, top + 3, 11, 1, shadow);
    }

    function pine(left, base, height) {
        box(left, base - height, 1, height, '#29163b');
        for (let level = 1; level <= 3; level++) {
            const width = round(height * level / 12);
            for (let row = 1; row <= width; row++) {
                const top = base - height + level * height * .14 + row;
                box(left - row, top, row * 2 + 1, 2, '#2b1e46');
                box(left + row, top, 1, 1, '#d66e71');
            }
        }
    }

    function cottage(left) {
        const roof = '#4a244a';
        box(left - 2, 122, 22, 3, '#421b43');
        box(left, 113, 17, 10, '#9e454f');
        box(left + 9, 114, 8, 9, '#f89855');
        box(left + 3, 105, 3, 7, roof);
        for (let row = 0; row <= 6; row++) {
            box(left + 4 - row, 107 + row, 10 + row * 2, 1, roof);
            box(left + 12 - row, 108 + row, row * 2 + 1, 1, '#e36546');
            box(left + 12 - row, 107 + row, 2, 1, '#ffde84');
        }
        box(left, 114, 7, 1, '#551e3b');
        box(left + 10, 116, 4, 7, roof);
        box(left + 2, 116, 5, 4, '#ffcb54');
        box(left + 4, 116, 1, 4, roof);
        box(left + 2, 117, 5, 1, '#fff59f');
        box(left + 12, 111, 2, 2, '#fff7aa');
        for (let index = 0; index < 4; index++) {
            const rise = (time * 3 + index * 2) % 8;
            box(left + 4 + sin(rise * .76), 104 - rise, 2, 1, '#ffdbbe96');
        }
    }

    function cherryTree(left) {
        const sway = round(1.4 * sin(time * 1.4));
        const wood = '#361633';
        stroke(left, 125, left - 4, 112, wood, 4);
        stroke(left - 3, 114, left + 3, 98, wood, 3);
        stroke(left - 1, 112, left - 13, 105, wood, 2);
        stroke(left, 110, left + 10, 104, wood, 2);
        stroke(left + 1, 115, left + 3, 125, '#bf5756');
        const clusters = [[-10,101,7],[-4,96,8],[3,94,7],[10,99,6],[-3,103,7],[5,101,6],[14,102,4]];
        for (const [offset, top, radius] of clusters) {
            const center = left + offset + sway;
            disc(center, top + 2, radius, '#942f58');
            disc(center, top, radius, '#e64a68');
            disc(center + 1, top - 2, radius - 2, '#ff8377');
            for (let index = 0; index < 7; index++) {
                box(center + (speckle(index + top) - .4) * radius * 1.7, top + speckle(offset + index) * radius - radius, 2, 1, '#ffdda0');
            }
        }
        for (let index = 0; index < 6; index++) {
            const age = (index * .39 + time * .19) % 1;
            box(left + 4 + age * 24 + sin(age * 8 + index) * 4, 102 + age * 26, 2, 1, '#ff9f9a');
        }
    }

    function riverBoat() {
        const drift = (1 - cos(time * .36)) / 2;
        const left = 48 + drift * 9;
        const top = 129 + drift * 9 + sin(time * 1.4) * .7;
        const direction = sin(time * .36) >= 0 ? 1 : -1;
        for (let index = 0; index < 3; index++) {
            world.globalAlpha = (.45 - index * .12) * (.5 + .5 * sin(time * 2 + index) ** 2);
            box(left - direction * (6 + index * 3), top + 3 + index, 3, 1, '#fff1ae');
        }
        world.globalAlpha = 1;
        box(left - 5, top, 11, 2, '#66334c');
        box(left - 4, top + 2, 8, 1, '#3a2449');
        box(left - 4, top, 9, 1, '#f8b76e');
        box(left - 1, top - 5, 1, 5, '#68364c');
        box(left - 1, top - 5, 3, 1, '#9c574d');
        box(left + 1, top - 4, 2, 2, '#fff0a1');
        box(left + 1, top + 4, 2, 1, '#ffe794');
    }

    function sunset(drift, descent) {
        sky(['#b65785','#e06679','#ff8271','#ffab66','#ffca76','#ffe698','#ffdc85'],
            ['#31265c','#5b357c','#914882','#bf547a','#ec7572','#f99c6a','#ffcc78']);
        const sunX = 54 + drift - 9 * descent ** 2;
        const sunY = 28 + 40 * descent;
        disc(sunX, sunY, 15, '#ffdb7457');
        disc(sunX, sunY, 12, '#ffe78e');
        disc(sunX, sunY, 10, '#fffec7');
        box(sunX - 13, sunY + 5, 18, 1, '#ffbe62');
        box(sunX - 5, sunY + 8, 17, 1, '#ffb556');
        clouds(21 + drift + 4 * sin(time * .2), 30, 25);
        clouds(64 + drift - 5 * sin(time * .25), 20, 21);
        clouds(67 + drift + 5 * sin(time * .33), 42, 28);
        for (let index = 0; index < 3; index++) {
            const birdX = 25 + (time * 3.8 + index * 5) % 54;
            const birdY = 36 - index * 3 + 2 * cos(time + index);
            const flap = round(sin(time * 5 + index));
            box(birdX, birdY, 1, 1, '#643350');
            box(birdX - 2, birdY - flap, 2, 1, '#643350');
            box(birdX + 1, birdY - flap, 2, 1, '#643350');
        }
        ridge([[0,46],[18,34],[28,43],[35,39],[50,55],[68,41],[83,50],[94,43],[112,58]], '#b45470', '#ffb77b');
        ridge([[0,40],[14,48],[21,43],[37,57],[46,52],[58,60],[81,48],[108,62]], '#6f3b69', '#e07674');
        ridge([[0,50],[17,55],[30,62],[45,60],[67,67],[104,56]], '#3b274e', '#9f4f71');
        for (let index = 0; index < 12; index++) pine(4 + index * 3, 63 + index * .5, 10 + round(9 * speckle(index)));
        box(0, 76, 100, 84, '#452244');
        box(0, 98, 84, 62, '#ed7760');
        for (let row = 99; row < 157; row++) {
            const shore = 60 - .8 * (row - 99) + 6 * sin(row * .34);
            box(0, row, round(shore), 1, row < 128 ? '#713550' : '#43224a');
            box(shore, row, 6, 1, '#ffa15c');
            box(shore + 6 + speckle(row) * 19 + sin(row + time * 2), row, 4, 1, '#ffe58d');
        }
        for (let index = 0; index < 12; index++) pine(6 + index * 5, 117 + sin(index) * 4, 11 + round(speckle(index + 5) * 11));
        cottage(34 + drift);
        world.save();
        world.translate(2, 4);
        cherryTree(18 + drift);
        world.restore();
        ridge([[0,115],[12,121],[25,123],[38,128],[50,139],[63,142],[80,155]], '#2b1941', '#cf5f69');
        riverBoat();
        for (let index = 0; index < 13; index++) {
            const left = 24 + speckle(index + 12) * 30 + sin(time * .8 + index) * 3;
            const top = 121 + speckle(index + 7) * 14 + sin(time * 2 + index);
            box(left, top, 1, 1, '#fff48a');
        }
    }

    function tower(left, top, width, near, seed) {
        const wall = near ? '#191739' : '#414481';
        const shade = near ? '#31336b' : '#6162a4';
        const neon = seed % 2 ? '#5adfff' : '#ff82bb';
        const base = near ? 110 : 78;
        box(left, top, width, base - top, wall);
        box(left, top, 2, base - top, shade);
        box(left, top, width, 1, neon);
        box(left + 1, top - 2, Math.max(1, width - 4), 2, shade);
        if (seed % 3 === 0) {
            box(left + 3, top - 9, 1, 9, shade);
            box(left + 3, top - 9, 1, 1, sin(time * 3 + seed) > 0 ? '#fff9bd' : '#ff508d');
        }
        for (let column = 2; column < width - 1; column += 3) {
            for (let row = top + 3; row < base; row += 4) {
                const chance = speckle(seed * 91 + row * 11 + column);
                if (chance < .36 + .5 * night) box(left + column, row, 1, 2, chance < .2 ? '#ffdca3' : neon);
            }
        }
    }

    function codeSign(left, top, rows, color) {
        rows.forEach((row, rowIndex) => {
            [...row].forEach((bit, column) => {
                if (bit === '1') box(left + column, top + rowIndex, 1, 1, color);
            });
        });
    }

    function skyline(drift, descent) {
        sky(['#17164a','#262069','#32328a','#474bbb','#6a63cf','#a77ee1','#df8fd1'],
            ['#090f32','#14174c','#202263','#28357e','#46439b','#634baf','#9d65c0']);
        for (let index = 0; index < 52; index++) {
            const left = 72 + 83 * speckle(index + 31) + drift;
            const top = 4 + 51 * speckle(index + 117);
            const pulse = sin(time * 2.3 + index * 4);
            world.globalAlpha = .58 + night * .15 + pulse * .27;
            box(left, top, 1, 1, '#e9feff');
            if (index % 8 === 0 && pulse > -.3) {
                box(left - 1, top, 3, 1, '#d3f8ff');
                box(left, top - 2, 1, 5, '#d3f8ff');
            }
        }
        world.globalAlpha = 1;
        const moonX = 112 + drift + 14 * descent ** 2;
        const moonY = 24 + 43 * descent;
        disc(moonX, moonY, 13, '#85dcff35');
        for (let row = -10; row <= 10; row++) {
            const half = Math.floor(sqrt(107 - row * row));
            const cut = 5 - Math.floor(sqrt(Math.max(0, 90 - (row + 3) ** 2)));
            box(moonX - half, moonY + row, half + Math.min(half + 1, cut), 1, '#c6fbff');
        }
        const meteor = time % 7;
        if (meteor < 1.05) {
            for (let step = 0; step < 16; step++) {
                world.globalAlpha = (1 - step / 16) * sin(meteor * 2.98);
                box(141 - 46 * meteor + step, 9 + 27 * meteor - step * .58, 2, 1, '#f9ffff');
            }
            world.globalAlpha = 1;
        }
        for (let index = 0; index < 14; index++) tower(76 + index * 6 + drift, 42 + round(speckle(index) * 15), 6, false, index);
        box(62, 70, 98, 90, '#121235');
        const towers = [[84,56,10],[96,42,9],[106,49,6],[113,54,10],[125,45,8],[134,37,9],[144,53,9],[154,47,7]];
        towers.forEach(([left, top, width], index) => tower(left + drift, top, width, true, index + 2));
        box(136 + drift, 40, 2, 18, '#57d5ff');
        for (let index = 0; index < 9; index++) {
            const left = 68 + index * 10 + drift;
            const base = 105 + round(speckle(index + 96) * 14);
            box(left, 98, 9, base - 98, '#2b2664');
            box(left, base, 9, 1, '#5b62bd');
            for (let row = 100; row < base; row += 3) {
                box(left + 2, row, 3, 1, '#807bdd');
                if (speckle(left + row) < .42 + night * .44) box(left + 6, row, 2, 1, ice);
            }
        }
        for (let index = 0; index < 7; index++) {
            const left = 67 + index * 5;
            const top = 146 - index * 4;
            const end = 99 + index * 7;
            const shade = index % 2 ? '#4f61a8' : '#304379';
            stroke(left - 12, top + 12, left, top, shade);
            box(left, top, end - left, 1, shade);
            stroke(end, top, end + 10, top - 10, shade);
            box(end + 9, top - 11, 3, 3, '#819cdd');
            box(left + (time * 9 + index * 6) % (end - left), top, 3, 1, ice);
        }
        box(81, 120, 37, 18, '#111335');
        box(84, 121, 31, 1, '#32497b');
        box(86, 136, 30, 1, '#32497b');
        codeSign(84, 124, [
            '00001100000110000110000',
            '00011000000110000011000',
            '00110000001100000001100',
            '01100000001100000000110',
            '11000000001100000000011',
            '01100000011000000000110',
            '00110000011000000001100',
            '00011000110000000011000',
            '00001100110000000110000'
        ], '#83ffff');
        if (sin(time * 5) > -.3) box(108, 131, 5, 2, '#ffbd78');
        codeSign(125, 110, ['011000110','010000010','110000011','010000010','011000110'], lavender);
    }

    function drawWorld() {
        const drift = round(3 * sin(time * .32));
        const sunsetProgress = night ** 2 * (3 - 2 * night);
        const boundary = row => 79 + round(20 * sin(row * tau / 160) + drift * sin(row * Math.PI / 160));
        sunset(drift, sunsetProgress);
        world.save();
        world.beginPath();
        for (let row = 0; row < 160; row++) world.rect(boundary(row), row, 100, 1);
        world.clip();
        skyline(drift, 1 - sunsetProgress);
        world.restore();
        for (let row = 0; row < 160; row++) {
            const left = boundary(row);
            const width = row > 100 ? 5 : 3;
            box(left - width, row, width * 2, 1, '#4a2d6585');
            box(left - 2, row, 2, 1, row < 90 ? '#ffe196' : '#ffb779');
            box(left, row, 2, 1, '#54cfee');
            box(left, row, 1, 1, '#f0ffff');
            if ((row + Math.floor(time * 14)) % 19 < 3) box(left - 1, row, 3, 1, '#ffffff');
        }
        for (let branch = 0; branch < 3; branch++) {
            const row = 117 + branch * 12;
            const left = boundary(row) + 1;
            const corner = 70 + branch * 4;
            const end = corner + 6;
            box(left, row, corner - left, 1, '#57b6e3');
            stroke(corner, row, end, row - 6, '#57b6e3');
            box(end - 1, row - 7, 3, 3, '#a2faff');
            box(end, row - 6, 1, 1, '#3a448c');
            box(left + (time * 8 + branch) % (corner - left), row, 2, 1, '#fbffff');
            const signal = (time - binaryRing.triggeredAt - branch * .16) / .84;
            if (signal < 0 || signal >= 1) continue;
            const distance = signal * (end - left);
            const x = left + distance;
            const y = row - Math.max(0, distance - (corner - left));
            const color = binaryFlipped ? '#ffd082' : '#96ffff';
            world.globalAlpha = 1 - smoothstep((signal - .8) / .2);
            box(x - 2, y, 5, 1, color);
            box(x, y - 1, 2, 3, '#fffce3');
            world.globalAlpha = 1;
        }
        for (let index = 0; index < 8; index++) {
            const age = (index / 8 + time * .125) % 1;
            const row = 110 + index * 4 + 4 * sin(age * tau + index);
            const left = boundary(row) + 22 - age * 40;
            const shade = age < .55 ? ice : index % 2 ? '#ffe67d' : '#ffa3ac';
            box(left, row, age > .6 ? 2 : 1, 1, shade);
        }
        for (let row = 49; row <= 113; row++) {
            const strength = Math.min(1, (row - 49) / 20, (113 - row) / 16);
            const inset = Math.max(0, row - 89) * 2;
            world.globalAlpha = strength * .84;
            box(inset, row, 160 - inset, 1, '#100e2f');
        }
        world.globalAlpha = 1;
        world.drawImage(rim.canvas, 0, 0);
        for (let side = 0; side < 2; side++) {
            const turn = time * .16 + side * Math.PI;
            for (let step = 0; step < 36; step++) {
                const angle = turn - step * .012;
                const reach = 74 - Math.floor(step / 18);
                world.globalAlpha = 1 - step / 36;
                box(79 + reach * cos(angle), 79 + reach * sin(angle), 2, 2, '#ffffff');
            }
        }
        world.globalAlpha = 1;
    }

    const rings = [
        { id: 'family', band: .18, tilt: .22, roll: .1, spin: .126, period: 17, phase: 1.09, color: '#ffb5b4' },
        { id: 'friends', band: .42, tilt: .94, roll: 1.43, spin: -.162, period: -5.1, phase: .05, color: '#a9dcff' },
        { id: 'binary', band: .61, tilt: 1.06, roll: -.82, spin: .109, period: 19, phase: .06, color: ice },
        { id: 'life', band: .79, tilt: 1.02, roll: .10, spin: .109, period: -21, phase: 3.25, color: '#9aeec6', label: '生活 · 茶杯冒热气' },
        { id: 'play', band: .96, tilt: 1.02, roll: 1.03, spin: .109, period: 23, phase: 2.65, color: '#ffb78c', label: '游戏娱乐 · 点亮手柄' }
    ];
    const binaryRing = rings.find(ring => ring.id === 'binary');
    const pointer = { x: 0, y: 0 };
    const view = { x: 0, y: 0 };
    let size, radius, pixelRatio, iconScale, frame, previous, worldFrame;
    let visible = true;
    let hoveredRing;

    function projectOrbit(ring, index) {
        // Use the published orbit's rotating ellipse and pixel grid for the tracks.
        const inner = radius + size * .019;
        const reach = inner + (size * .461 - inner) * ring.band;
        const tilt = ring.tilt + .037 * sin(ring.clock * .45 + index) + .036 * ring.viewY;
        const flatten = cos(tilt);
        const slope = sin(tilt);
        const rotation = ring.roll + ring.clock * ring.spin + ring.viewX * .12;
        const horizontal = cos(rotation);
        const vertical = sin(rotation);
        return angle => {
            const along = cos(angle) * reach;
            const across = sin(angle) * reach * flatten;
            return {
                x: along * horizontal - across * vertical,
                y: along * vertical + across * horizontal,
                depth: sin(angle) * slope
            };
        };
    }

    function track(ctx, project, start, color, near) {
        const steps = Math.ceil(size * 1.5);
        const first = project(start);
        let lastX = round(first.x);
        let lastY = round(first.y);
        ctx.beginPath();
        ctx.moveTo(lastX + .5, lastY + .5);
        for (let step = 1; step <= steps; step++) {
            const point = project(start + Math.PI * step / steps);
            const x = round(point.x);
            const y = round(point.y);
            if (x !== lastX) ctx.lineTo(x + .5, lastY + .5);
            if (y !== lastY) ctx.lineTo(x + .5, y + .5);
            lastX = x;
            lastY = y;
        }
        ctx.globalAlpha = near ? .66 : .46;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.25;
        ctx.stroke();
        ctx.globalAlpha = near ? .96 : .76;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    const dropShape = ['..#..','.#*#.','#*+*#','.#*#.','..#..'];
    const electronShape = ['....#....','....+....','...+*+...','..+***+..','#+*****+#','..+***+..','...+*+...','....+....','....#....'];

    function stamp(ctx, pattern, left, top, color, unit, alpha) {
        const originX = round(left - (pattern[0].length - 1) * unit / 2);
        const originY = round(top - (pattern.length - 1) * unit / 2);
        ctx.globalAlpha = alpha;
        pattern.forEach((row, rowIndex) => {
            for (let column = 0; column < row.length; column++) {
                const cell = row[column];
                if (cell === '.') continue;
                ctx.fillStyle = cell === '#' ? ink : cell === '*' ? '#fffdec' : color;
                ctx.fillRect(originX + column * unit, originY + rowIndex * unit, unit, unit);
            }
        });
        ctx.globalAlpha = 1;
    }

    // Each canvas pixel covers four source pixels. Larger tiles support two-tone dithering.
    function createReachArt() {
        const background = document.getElementById('home-background');
        if (!background?.style.backgroundImage.includes('/qiuxt5-pixel-reach.png')) return;

        const art = surface(418, 235);
        const pearl = ['#100e22', '#221c37', '#423452', '#685078', '#876697', '#b183aa', '#da9eb2', '#ffc4ae', '#ffdeae', '#fff0de'];
        const slate = ['#0c1024', '#191832', '#302e57', '#4b4886', '#6463aa', '#878bd2', '#96b6ed', '#97d6fa', '#b4eaff', '#e0f6ff'];
        const hair = [null, '#0f0f15', '#191924', '#28263b', '#3b3757', '#5e5682', '#9285b7', '#bdb2dc'];

        function tiles(left, top, palette, rows, unit = 2) {
            rows.forEach((row, y) => {
                for (const [x, cell] of [...row].entries()) {
                    if (cell === '.') continue;
                    const tileX = (left + x) * unit;
                    const tileY = (top + y) * unit;
                    const shade = 'abcdefg'.indexOf(cell) + 1;
                    art.fillStyle = palette[shade || Number(cell)];
                    art.fillRect(tileX, tileY, unit, unit);
                    if (shade && unit === 2) {
                        art.fillStyle = palette[shade + 1];
                        art.fillRect(tileX, tileY, 1, 1);
                        art.fillRect(tileX + 1, tileY + 1, 1, 1);
                    }
                }
            });
        }

        let compact;
        function paintHair() {
            if (compact) {
                // Taper the lock beside the ear, the loose strand and the fringe.
                tiles(85, 42, hair, [
                    '2', '32', '23', '.32', '.43', '.342', '..42', '..33',
                    '..342', '...43', '...343', '....54', '....442', '.....53',
                    '.....453', '......442', '.......53', '.......45', '.......34',
                    '........5', '........6', '........4', '.......45', '.......5',
                    '.......6', '......4', '......5', '.....6'
                ], 1);
                tiles(103, 53, hair, [
                    '..2', '..32', '..23', '..32', '..43', '..34', '...32', '...42',
                    '...43', '...34', '...432', '....43', '....43', '....34', '....45',
                    '....53', '....43', '....54', '....65', '....5', '...45', '...54',
                    '...6', '..45', '..6', '.5', '6'
                ], 1);
                tiles(164, 44, hair, [
                    '....3', '....32', '....43', '.....43', '.....33', '.....34',
                    '.....43', '.....44', '.....54', '.....43', '.....54', '....454',
                    '....54', '....64', '...45', '...54', '..45', '..6', '..5', '.5', '6'
                ], 1);
                return;
            }
            // Stepped tufts follow the silhouette of the ink drawing, from root to tip.
            tiles(30, 9, hair, [
                '.............2',
                '............23',
                '............31',
                '...........33.',
                '..........c31',
                '..........42',
                '.........d32',
                '........452..3',
                '.......4532.2',
                '......3532.3',
                '.....454323',
                '....454324..4',
                '..345d335',
                '.566544..6',
                '65..5',
                '..4'
            ]);
            tiles(42, 20, hair, [
                '.2',
                '.32',
                '.23',
                '.342',
                '..33',
                '..342',
                '..243.3',
                '...3c3',
                '....344',
                '....254',
                '....34.5',
                '.....54',
                '....46',
                '.....5',
                '....6',
                '...5'
            ]);
            tiles(50, 26, hair, [
                '..13', '..23', '...32', '..232', '...42', '...332', '....43',
                '....43', '....34.3', '...344', '....54', '...45.5', '...65', '...6', '..5', '.7'
            ]);
            tiles(81, 22, hair, [
                '...2', '...32', '....33', '....23', '....34', '....43',
                '....34', '...344', '...45', '...54', '..45.4', '..6', '.5', '7'
            ]);
        }

        // The globe's warm and cool halves meet in staggered pixels below the iris.
        const eyeShadow = [null, '#94385997', '#f36e7e', '#ffaf68', '#ffe196', '#242961', '#5052b9', '#54cfee', '#a2faff', '#9f84ea'];
        function paintEyes() {
            art.globalAlpha = .56;
            tiles(126, 40, eyeShadow, [
                '.........11',
                '..1....123.95.5',
                '.23...14...6..67.5',
                '1..............58'
            ], 1);
            art.globalAlpha = .9;
            tiles(127, 55, eyeShadow, [
                '.1.................655',
                '..12.............5677',
                '...232119.65..56788.6',
                '.....1433967476.9',
                '.......2.493.8'
            ], 1);
            if (!compact) {
                art.globalAlpha = .55;
                tiles(127, 58, eyeShadow, [
                    '...1..............5',
                    '....3.1....6...7',
                    '........2....6'
                ], 1);
            }
            art.globalAlpha = 1;
        }

        const pixels = surface(art.canvas.width, art.canvas.height);
        pixels.canvas.className = 'reach-pixels';
        background.appendChild(pixels.canvas);

        // Luminance of the illustrated fingers sampled on a 12px grid. Dots leave the ink untouched.
        const fingers = [
            // Raised finger
            [58, 1, pearl, [
                '....368763',
                '...28999973',
                '..169999995',
                '..399999998',
                '..599999999',
                '.2899999999',
                '.3999999999',
                '.59999999996',
                '.79999999997',
                '.89999999998',
                '.99999999999',
                '4999999999995',
                '4999999999997',
                '3999999999999',
                '28999999999994',
                '1699999999999',
                '1389999999999',
                '.159999999998',
                '.2259999999962',
                '.31259999999.31',
                '..2114899999772',
                '..3232699999883',
                '..4255589999895',
                '..5249989999995',
                '...4279999999942',
                '...4149999999963',
                '...4115999999994',
                '....222478999996',
                '....531246899996',
                '.....52224689984',
                '.....74322223344',
                '.....8865'
            ]],
            // Outstretched finger
            [27, 36, pearl, [
                '.........211',
                '...13356777766655555543213',
                '..358999999999999999999864434',
                '.2599999999999999999999999975445',
                '158899999999999999999999999997532346',
                '.786899999999999999999999999975542235',
                '.488878999999999999999999888897654247',
                '..598789999999999999999887658899764588',
                '...57987999999999999998796459888975688',
                '....34679999999999999867743698999964688',
                '......458999999999998667524..8765432357',
                '.......246999999999866752........1111246',
                '..........3568898877764..............113',
                '............13466765'
            ]],
            // Knuckle
            [73, 24, slate, [
                '1',
                '248',
                '32894',
                '.269941',
                '.26987311221235',
                '.359866454346899',
                '.46888775558999995',
                '.368987455698999863',
                '.6567864638779999974',
                '.99977555375999997455',
                '.889996444479999997446',
                '.998897322399999999934',
                '...9989521499999999982',
                '.....998315999999999952',
                '......79615999999999982',
                '.......4625999999999995',
                '.........2599999999998',
                '.........1479999999995',
                '..........25578999997',
                '...........354579998',
                '............24669974',
                '................542'
            ]],
            // Curled finger
            [90, 39, slate, [
                '......256',
                '......4996',
                '.....26999',
                '....249999',
                '....3899997',
                '...38999997',
                '...79999996',
                '..269999995',
                '..139999995',
                '..149999995',
                '..149999874',
                '..169999986',
                '..169999975',
                '..159999997',
                '..159999999',
                '..146899999',
                '..126999989',
                '.1149999976',
                '.1279999995',
                '.1599999999',
                '.2799999999',
                '.5999998799',
                '.6999987979',
                '.7999995598',
                '.7999999549',
                '.5999999946',
                '.4999999973',
                '.279999999',
                '..39999998',
                '...3999999'
            ]],
            // Lower joint
            [80, 46, slate, [
                '....221',
                '.2577621',
                '.68888523',
                '.788887335',
                '3888888634',
                '2788888853',
                '.3688888763',
                '..257887773',
                '..123578762',
                '....1246752',
                '......13442',
                '.........32'
            ]]
        ];

        const hand = surface(art.canvas.width, art.canvas.height);
        function fingerTile(x, y, shade, colors, distance) {
            if (distance < -5) return;
            const strength = 1 - Math.min(1, Math.max(0, distance) / 64);
            // Vary the coverage inside each cell without flicker when the viewport changes.
            const seed = x + y * hand.canvas.width;
            const grain = speckle(seed);
            if (grain > .1 + strength * 1.14) return;
            const side = 1 + round(2 * strength);
            const left = x + round(speckle(seed + 1) * (3 - side));
            const top = y + round(speckle(seed + 2) * (3 - side));
            // A few illuminated facets break up the flat white areas next to the globe.
            if (shade === 9 && grain < strength * .42) shade = grain < .12 ? 7 : 8;
            hand.globalAlpha = .18 + strength * .75;
            hand.fillStyle = colors[shade];
            hand.fillRect(left, top, side, side);
            if (side === 3 && grain > .55) {
                hand.fillStyle = colors[shade - 1];
                hand.fillRect(x, y, 1, 1);
                hand.fillRect(x + 1, y + 1, 1, 1);
            }
        }

        // At phone scale a full finger tile can span an entire crease. Follow the
        // two ink edges instead, shading in single pixels between the anchors.
        function shadeFineFingers(cx, cy, rim) {
            function facet(x, y, edge, colors) {
                const gap = Math.hypot(x - cx, y - cy) - rim;
                if (gap < -2 || gap >= 60) return;
                const light = 1 - Math.max(0, gap) / 60;
                // Dither the border at one pixel, then break the reflected light into two-pixel facets.
                const dither = (x + y) % 2;
                const grain = speckle(Math.floor(x / 2) + Math.floor(y / 2) * 209);
                if (edge > 3 && grain > light * 1.65) return;
                const band = round(gap / 9 + grain * 1.5);
                const depth = Math.min(1, (edge + dither) / 7);
                let shade = round(4 + depth * 5 - light * (1 - depth));
                if (depth === 1) shade = Math.min(9, 6 + band);
                if (edge === 2 && grain > .35) shade = 9;
                if (gap < 5 && edge > 3) shade = 9;
                else if (edge > 4 && grain < .18 && gap < 30) shade -= 1;
                hand.globalAlpha = light * (.95 - .08 * depth);
                hand.fillStyle = colors[shade];
                hand.fillRect(x, y, 1, 1);
            }

            function contour(colors, sections, horizontal = false) {
                for (let i = 1; i < sections.length; i++) {
                    const [start, left, right] = sections[i - 1];
                    const [end, nextLeft, nextRight] = sections[i];
                    for (let row = start; row < end; row++) {
                        const t = (row - start) / (end - start);
                        const low = round(left + (nextLeft - left) * t);
                        const high = round(right + (nextRight - right) * t);
                        for (let col = low; col <= high; col++) {
                            const edge = Math.min(col - low, high - col);
                            if (horizontal) facet(row, col, edge, colors);
                            else facet(col, row, edge, colors);
                        }
                    }
                }
            }
            // Each anchor gives the row and the two sides of that finger.
            contour(pearl, [
                [3, 190, 199], [8, 182, 205], [21, 178, 208], [35, 175, 210], [46, 176, 213], [51, 178, 213], [60, 186, 210],
                [66, 193, 214], [71, 195, 215]
            ]);
            contour(pearl, [
                [69, 186, 187], [71, 186, 215], [80, 191, 217], [84, 195, 218],
                [89, 201, 218], [93, 210, 215]
            ]);
            contour(pearl, [
                [84, 120, 125], [91, 115, 131], [105, 111, 140], [118, 111, 145],
                [132, 112, 147], [143, 112, 145], [155, 113, 134], [168, 117, 139]
            ], true);
            contour(slate, [
                [74, 222, 223], [83, 224, 233], [88, 225, 242], [96, 229, 237],
                [102, 238, 239]
            ]);
            contour(slate, [
                [85, 260, 264], [91, 248, 270], [99, 245, 273], [105, 249, 276],
                [112, 248, 281], [119, 248, 283], [125, 251, 278], [131, 258, 273],
                [135, 264, 268]
            ]);
            contour(slate, [
                [117, 291, 294], [122, 286, 299], [135, 277, 300], [143, 279, 300],
                [159, 278, 301], [170, 278, 302], [184, 272, 302], [197, 274, 300],
                [204, 280, 296], [208, 285, 292]
            ]);
            contour(slate, [
                [140, 249, 254], [148, 240, 262], [155, 243, 268], [165, 258, 267], [168, 263, 264]
            ]);
        }

        function shadeFingers() {
            const bounds = pixels.canvas.getBoundingClientRect();
            const planet = world.canvas.getBoundingClientRect();
            if (!bounds.width || !planet.width) return;
            const scale = hand.canvas.width / bounds.width;
            const cx = (planet.left + planet.width / 2 - bounds.left) * scale;
            const cy = (planet.top + planet.height / 2 - bounds.top) * scale;
            const rim = planet.width * scale / 2;
            hand.clearRect(0, 0, hand.canvas.width, hand.canvas.height);
            // Use the fine pattern when one coarse tile would cover less than 7.5 CSS pixels.
            const fine = bounds.width / hand.canvas.width < 2.5;
            if (fine !== compact) {
                compact = fine;
                art.clearRect(0, 0, art.canvas.width, art.canvas.height);
                art.globalAlpha = .65;
                paintHair();
                paintEyes();
            }
            if (fine) {
                shadeFineFingers(cx, cy, rim);
                return;
            }
            for (const [left, top, colors, rows] of fingers) {
                rows.forEach((row, j) => {
                    for (let i = 0; i < row.length; i++) {
                        if (row[i] === '.') continue;
                        const x = (left + i) * 3;
                        const y = (top + j) * 3;
                        const distance = Math.hypot(x + 1.5 - cx, y + 1.5 - cy) - rim;
                        fingerTile(x, y, Number(row[i]), colors, distance);
                    }
                });
            }
        }

        // A few small fragments drift just beyond the hair and fingertips.
        const trails = [
            [32, 22, -7, 3, hair], [53, 38, -4, 5, hair],
            [43, 60, -10, -3, pearl], [104, 16, 6, -4, pearl],
            [139, 100, -6, 5, slate]
        ];
        const shades = [4, 6, 5];
        function draw() {
            pixels.clearRect(0, 0, pixels.canvas.width, pixels.canvas.height);
            pixels.drawImage(hand.canvas, 0, 0);
            pixels.drawImage(art.canvas, 0, 0);
            const clock = motion.matches ? 0 : time;
            pixels.fillStyle = '#fff6c1';
            pixels.globalAlpha = .35 + .33 * sin(clock * 1.5);
            pixels.fillRect(133, 58, 1, 1);
            pixels.fillStyle = '#effdff';
            pixels.globalAlpha = .3 + .28 * sin(clock * 1.5 + 2);
            pixels.fillRect(144, 57, 1, 1);
            trails.forEach(([x, y, dx, dy, palette], group) => {
                shades.forEach((shade, i) => {
                    const seed = group * shades.length + i;
                    const age = (clock / (6 + speckle(seed) * 3) + (i + speckle(seed + 50)) / shades.length) % 1;
                    const pulse = sin(age * Math.PI);
                    const left = round(2 * (x + dx * age));
                    const top = round(2 * (y + dy * age) + (speckle(seed + 100) - .5) * 8 * pulse);
                    const side = i === 0 && !compact ? 2 : 1;
                    pixels.globalAlpha = pulse * (compact ? .29 : .46);
                    pixels.fillStyle = palette[shade];
                    pixels.fillRect(left, top, side, side);
                });
            });
            pixels.globalAlpha = 1;
        }
        return { background, shadeFingers, draw };
    }

    const reachArt = createReachArt();

    // Paint each sprite on its own pixel grid so the orbit can scale it uniformly.
    function sprite(width, height, paint) {
        const ctx = surface(width, height);
        paint((x, y, w, h, color) => {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
        });
        return ctx.canvas;
    }

    function houseSprite(windowLight) {
        return sprite(36, 34, rect => {
            rect(24, 2, 7, 12, ink);
            rect(26, 4, 3, 9, '#be6b66');
            rect(25, 3, 5, 2, '#ffc5a6');
            rect(5, 17, 26, 16, ink);
            rect(7, 18, 22, 13, '#e8ab81');
            rect(7, 21, 3, 10, '#ad6460');
            rect(27, 20, 2, 10, '#b77364');
            for (let row = 0; row < 15; row++) {
                rect(16 - row, 3 + row, 4 + row * 2, 3, ink);
            }
            for (let row = 0; row < 14; row++) {
                const y = row + 4;
                rect(16 - row, y, 4 + row * 2, 1, row % 4 < 2 ? '#df7562' : '#a34b55');
                rect(16 - row, y, 2, 1, '#ffc09a');
            }
            rect(2, 17, 32, 3, ink);
            rect(4, 17, 28, 1, '#f1a189');
            rect(15, 12, 6, 4, '#743b4d');
            rect(17, 13, 2, 2, '#ffe6a0');
            rect(10, 21, 10, 8, '#673750');
            rect(11, 22, 8, 6, windowLight);
            rect(14, 22, 1, 6, '#9c5054');
            rect(11, 24, 8, 1, '#a85956');
            rect(9, 28, 12, 2, '#ffd6ae');
            rect(22, 22, 5, 9, '#6d4656');
            rect(23, 23, 3, 7, '#a76b5e');
            rect(25, 27, 1, 1, '#fff1b5');
            rect(5, 31, 26, 2, '#4e3249');
            rect(8, 31, 19, 1, '#c9917b');
        });
    }

    function heartSprite(shadow, body, highlight) {
        return sprite(26, 22, rect => {
            const lobes = [[5,6], [3,9], [2,10], [1,12], [1,12], [0,13]];
            lobes.forEach(([left, span], y) => {
                rect(left, y, span, 1, ink);
                rect(26 - left - span, y, span, 1, ink);
                if (y < 2) return;
                rect(left + 2, y, span - 3, 1, body);
                rect(27 - left - span, y, span - 3, 1, body);
            });
            const sides = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
            sides.forEach((left, index) => {
                const y = index + 6;
                rect(left, y, 26 - left * 2, 1, ink);
                if (left < 11) rect(left + 2, y, 22 - left * 2, 1, shadow);
                if (left < 9) rect(left + 2, y, 19 - left * 2, 1, body);
            });
            rect(5, 4, 5, 2, highlight);
            rect(4, 6, 3, 4, highlight);
            rect(5, 5, 3, 2, '#fff3ec');
            rect(19, 4, 3, 1, highlight);
            rect(11, 15, 5, 1, shadow);
        });
    }

    function binarySprite(bits, lit) {
        return sprite(46, 23, rect => {
            rect(3, 1, 40, 21, ink);
            rect(1, 3, 44, 17, ink);
            rect(3, 4, 40, 15, '#27667a');
            rect(5, 5, 36, 13, '#122c44');
            rect(5, 3, 36, 1, '#7bcdda');
            rect(6, 19, 34, 1, '#438391');
            rect(3, 7, 2, 3, '#91f6ff');
            rect(41, 13, 2, 3, '#91f6ff');
            const digits = [['.###.','##.##','##.##','##.##','.###.'], ['..##.','.###.','..##.','..##.','.####']];
            bits.forEach((bit, index) => {
                digits[bit].forEach((row, y) => {
                    Array.from(row).forEach((pixel, x) => {
                        if (pixel === '#') rect(7 + index * 11 + x * 2, 6 + y * 2, 2, 2, lit ? '#fff0ab' : '#7debf2');
                    });
                });
            });
        });
    }

    const cup = sprite(35, 27, rect => {
        rect(5, 20, 24, 6, ink);
        rect(2, 21, 30, 4, ink);
        rect(4, 22, 26, 2, '#6b999a');
        rect(7, 21, 20, 2, '#d0efe1');
        rect(24, 6, 10, 12, ink);
        rect(25, 8, 7, 8, '#a2dfc9');
        rect(26, 10, 4, 4, ink);
        rect(1, 4, 27, 11, ink);
        rect(3, 15, 23, 4, ink);
        rect(6, 19, 17, 3, ink);
        rect(3, 6, 23, 9, '#6caf9d');
        rect(5, 14, 19, 4, '#629894');
        rect(7, 17, 15, 3, '#53838a');
        rect(5, 8, 5, 8, '#cce9d0');
        rect(11, 11, 2, 5, '#a4d3bc');
        rect(4, 3, 21, 3, ink);
        rect(3, 5, 23, 2, '#f2ead0');
        rect(6, 5, 17, 2, '#a66a59');
        rect(8, 5, 9, 1, '#efb087');
        rect(4, 7, 21, 1, '#e3ffe9');
        rect(18, 11, 3, 3, '#d9ecc5');
    });

    function bookSprite(turning) {
        return sprite(40, 29, rect => {
            rect(2, 6, 36, 18, ink);
            rect(1, 8, 38, 14, ink);
            rect(4, 7, 32, 15, '#5873a7');
            rect(17, 20, 6, 5, ink);
            rect(18, 21, 4, 2, '#809cde');
            rect(4, 5, 15, 15, '#bca8a9');
            rect(21, 5, 15, 15, '#a79eb0');
            rect(5, 4, 12, 14, '#fff1d6');
            rect(6, 3, 10, 2, '#fff1d6');
            rect(17, 5, 2, 14, '#efdbc5');
            rect(21, 5, 2, 14, '#cfc4be');
            rect(23, 4, 12, 14, '#ebdfd6');
            rect(24, 3, 10, 2, '#ebdfd6');
            for (const y of [7, 10, 13, 15]) {
                rect(7, y, y === 15 ? 5 : 8, 1, '#b49592');
                rect(25, y, y === 15 ? 5 : 8, 1, '#a69dae');
            }
            rect(28, 16, 4, 10, '#e19b67');
            rect(28, 25, 1, 2, '#e19b67');
            rect(31, 25, 1, 2, '#e19b67');
            rect(29, 17, 1, 8, '#ffe39e');
            if (turning) {
                rect(19, 4, 2, 14, '#817393');
                for (let column = 0; column < 8; column++) {
                    rect(21 + column, 4 - Math.floor(column / 3), 1, 14 - column, column < 3 ? '#dbcbce' : '#fff2da');
                }
                rect(23, 6, 4, 1, '#b49592');
            }
        });
    }

    function padSprite(warm, cool) {
        return sprite(42, 28, rect => {
            rect(8, 2, 26, 20, ink);
            rect(5, 4, 32, 17, ink);
            rect(3, 7, 36, 13, ink);
            rect(1, 12, 14, 12, ink);
            rect(27, 12, 14, 12, ink);
            rect(3, 23, 9, 3, ink);
            rect(30, 23, 9, 3, ink);
            rect(9, 4, 24, 14, '#ecc0ba');
            rect(6, 6, 30, 12, '#dba3ab');
            rect(4, 9, 34, 9, '#c389a0');
            rect(3, 15, 11, 8, '#b47695');
            rect(28, 15, 11, 8, '#b47695');
            rect(4, 19, 7, 5, '#936685');
            rect(31, 19, 7, 5, '#936685');
            rect(7, 7, 6, 2, '#ffe1cb');
            rect(23, 5, 7, 2, '#ffe1cb');
            rect(10, 8, 4, 11, '#523b60');
            rect(7, 11, 10, 4, '#523b60');
            rect(11, 9, 2, 7, '#866282');
            rect(8, 12, 7, 1, '#866282');
            rect(18, 15, 3, 2, '#7e567c');
            rect(22, 14, 3, 2, '#7e567c');
            rect(19, 7, 4, 2, '#fff0b9');
            for (const [x, y, color] of [[29,8,warm], [33,11,cool], [29,14,'#ab5c88'], [25,11,'#7766a5']]) {
                rect(x, y, 4, 4, '#663f62');
                rect(x, y, 3, 3, color);
                rect(x, y, 1, 1, '#fff4ea');
            }
        });
    }

    const sprites = {
        house: houseSprite('#fff0aa'),
        houseDim: houseSprite('#e6a161'),
        heartRose: heartSprite('#b84175', '#f475a5', '#ffbec8'),
        heartPink: heartSprite('#c5679b', '#ffb0ce', '#ffdbdf'),
        binary: [binarySprite([0, 1, 0], false), binarySprite([1, 0, 1], false)],
        binaryLit: [binarySprite([0, 1, 0], true), binarySprite([1, 0, 1], true)],
        cup,
        book: bookSprite(false),
        bookTurn: bookSprite(true),
        pad: padSprite('#ea7aa0', '#7ca5d4'),
        padWarm: padSprite('#fff2f5', '#7ca5d4'),
        padCool: padSprite('#ea7aa0', '#9bffff')
    };

    function placeIcon(ctx, sprite, point, width, alpha = 1, lift = 0) {
        const height = sprite.height * width / sprite.width;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, point.x - width / 2, point.y - height / 2 - lift, width, height);
        ctx.globalAlpha = 1;
    }

    function smoothstep(value) {
        const progress = Math.max(0, Math.min(1, value));
        return progress * progress * (3 - 2 * progress);
    }

    function orbitIconScale(point) {
        return iconScale * (.72 + .42 * smoothstep((point.depth + 1) / 2));
    }

    function orbitIconAlpha(point) {
        return .66 + .34 * smoothstep((point.depth + 1) / 2);
    }

    function closestOrbitControl(event, clickableOnly = false) {
        let closest;
        let distance = Infinity;
        for (const ring of rings) {
            if (!ring.control || ring.occluded || (clickableOnly && !ring.label)) continue;
            const bounds = ring.control.getBoundingClientRect();
            const x = event.clientX - bounds.left - bounds.width / 2;
            const y = event.clientY - bounds.top - bounds.height / 2;
            if (Math.abs(x) > bounds.width / 2 || Math.abs(y) > bounds.height / 2) continue;
            const squared = x * x + y * y;
            if (squared < distance) {
                distance = squared;
                closest = ring;
            }
        }
        return closest;
    }

    for (const ring of rings) {
        ring.clock = 0;
        ring.speed = 1;
        ring.viewX = 0;
        ring.viewY = 0;
        ring.triggeredAt = -Infinity;
        if (!ring.label && ring !== binaryRing) continue;

        const control = document.createElement(ring.label ? 'button' : 'span');
        control.className = 'home-orbit-control';
        control.dataset.orbit = ring.id;
        if (ring.label) {
            control.type = 'button';
            control.setAttribute('aria-label', ring.label);
        } else {
            control.setAttribute('aria-hidden', 'true');
        }
        control.addEventListener('click', event => {
            event.stopPropagation();
            if (!ring.label) return;
            const selected = event.detail > 0 ? closestOrbitControl(event, true) || ring : ring;
            selected.triggeredAt = time;
            if (motion.matches) {
                clearTimeout(selected.feedbackTimer);
                selected.feedbackTimer = setTimeout(() => {
                    selected.triggeredAt = -Infinity;
                    sync();
                }, 950);
                sync();
            }
        });
        ring.control = control;
        host.appendChild(control);
    }

    const updateHover = event => {
        if (event.pointerType !== 'mouse') return;
        hoveredRing = event.target.closest('.home-orbit-control') ? closestOrbitControl(event) : undefined;
    };
    host.addEventListener('pointermove', updateHover);
    host.addEventListener('pointerover', updateHover);
    host.addEventListener('pointerleave', () => { hoveredRing = undefined; });
    for (const event of ['focusin', 'focusout']) {
        host.addEventListener(event, () => {
            if (motion.matches) sync();
        });
    }

    function steam(ctx, point, age) {
        const active = age < 1.5;
        for (let index = 0; index < (active ? 6 : 2); index++) {
            const travel = ((active ? age : time) * (active ? 1.35 : .62) + index * .29) % 1;
            const x = point.x + ((index % 3 - 1) * 4 + sin(travel * 5 + index) * 2) * iconScale;
            const y = point.y - (8 + travel * (active ? 19 : 7)) * iconScale;
            ctx.globalAlpha = (1 - travel) * (active ? .9 : .5);
            ctx.fillStyle = active ? '#e3fff1' : '#b7f4e5';
            ctx.fillRect(round(x), round(y), 2 * iconScale, 2 * iconScale);
        }
        ctx.globalAlpha = 1;
    }

    function padSparks(ctx, point, progress) {
        for (let index = 0; index < 7; index++) {
            const angle = index * tau / 7 - .4;
            const reach = (12 + progress * 12) * iconScale;
            ctx.globalAlpha = 1 - progress;
            ctx.fillStyle = ['#ffdf9e', '#ffa8cd', '#8ef5ff'][index % 3];
            ctx.fillRect(round(point.x + cos(angle) * reach), round(point.y + sin(angle) * reach), 2 * iconScale, 2 * iconScale);
        }
        ctx.globalAlpha = 1;
    }

    function drawOrbitObject({ project, ring, phase, point, focused }) {
        const ctx = point.depth >= 0 || focused ? front : back;
        const scale = orbitIconScale(point);
        const age = time - ring.triggeredAt;
        const alpha = orbitIconAlpha(point);
        if (ring.id !== 'friends') trail(project, ring, phase, true);

        switch (ring.id) {
            case 'family': {
                const light = .55 + .45 * sin(time * 1.45);
                placeIcon(ctx, sprites.houseDim, point, 26 * scale, alpha);
                placeIcon(ctx, sprites.house, point, 26 * scale, light * alpha);
                heart(project, phase - 1.40, ring.clock);
                break;
            }
            case 'friends':
                electron(project, ring, phase, true);
                electron(project, ring, phase + Math.PI + .12 * sin(ring.clock * .7), false);
                break;
            case 'binary': {
                const displays = age < .6 ? sprites.binaryLit : sprites.binary;
                placeIcon(ctx, displays[Number(binaryFlipped)], point, 39 * scale, alpha);

                const bookPhase = (phase + Math.PI) % tau;
                const book = project(bookPhase);
                const bookLayer = book.depth >= 0 ? front : back;
                const turning = book.depth > .15 && bookPhase > .67 && bookPhase < 1.06;
                trail(project, ring, bookPhase, false);
                placeIcon(bookLayer, turning ? sprites.bookTurn : sprites.book, book,
                    30 * orbitIconScale(book), orbitIconAlpha(book));
                break;
            }
            case 'life':
                placeIcon(ctx, sprites.cup, point, 26 * scale, alpha);
                steam(ctx, point, age);
                break;
            case 'play': {
                const lap = ((phase - Math.PI / 2) % tau + tau) % tau;
                const feedback = Math.min(age, lap * ring.period / tau);
                const active = feedback < .85;
                const bounce = active ? round(4 * sin(Math.min(1, feedback / .42) * Math.PI)) : 0;
                const sprite = active ? (feedback < .35 ? sprites.padWarm : sprites.padCool) : sprites.pad;
                placeIcon(ctx, sprite, point, 30 * scale, alpha, bounce * iconScale);
                if (age < .85) padSparks(ctx, point, motion.matches ? .4 : age / .85);
                break;
            }
        }
    }

    function electron(project, ring, phase, primary) {
        const head = project(phase);
        const depth = smoothstep((head.depth + 1) / 2);
        trail(project, ring, phase, primary);
        const ctx = head.depth >= 0 ? front : back;
        const shape = primary ? electronShape : dropShape;
        const unit = 1 + .45 * depth;
        stamp(ctx, shape, head.x, head.y, ring.color, unit, .57 + .43 * depth);
    }

    function trail(project, ring, phase, primary) {
        const direction = Math.sign(ring.period);
        for (let step = 12; step > 0; step--) {
            const point = project(phase - direction * step * .034);
            const ctx = point.depth >= 0 ? front : back;
            const edge = Math.max(1, round((primary ? 5 : 3) * (1 - step / 13)));
            const left = round(point.x) - Math.floor(edge / 2);
            const top = round(point.y) - Math.floor(edge / 2);
            ctx.globalAlpha = (1 - step / 13) * (.9 + point.depth * .1);
            ctx.fillStyle = ink;
            ctx.fillRect(left - 1, top - 1, edge + 2, edge + 2);
            ctx.fillStyle = ring.color;
            ctx.fillRect(left, top, edge, edge);
            ctx.globalAlpha = 1;
        }
    }

    function heart(project, phase, clock) {
        const center = project(phase);
        const turn = clock * tau / 3.7 + .14;
        const scale = orbitIconScale(center);
        const separation = 13 * scale;
        const distance = Math.hypot(center.x, center.y);
        const radialX = center.x / distance;
        const radialY = center.y / distance;
        const tangent = cos(turn) * separation;
        const outward = sin(turn) * separation * .71;
        const offsetX = -radialY * tangent + radialX * outward;
        const offsetY = radialX * tangent + radialY * outward;
        const tilt = .42;
        const width = 17 * scale;

        const pair = [
            { x: center.x + offsetX, y: center.y + offsetY, depth: center.depth + sin(turn) * tilt, sprite: sprites.heartRose },
            { x: center.x - offsetX, y: center.y - offsetY, depth: center.depth - sin(turn) * tilt, sprite: sprites.heartPink }
        ];
        pair.sort((first, second) => first.depth - second.depth);
        for (const point of pair) {
            const ctx = point.depth >= 0 ? front : back;
            placeIcon(ctx, point.sprite, point, width, orbitIconAlpha(point));
        }
    }

    const sparks = Array.from({ length: 30 }, (_, index) => ({
        angle: index * 2.4,
        seed: speckle(index + 34),
        color: [ice, '#fff4bc', lavender][index % 3]
    }));

    function stardust() {
        sparks.forEach((star, index) => {
            const age = (star.seed + time * (.09 + .02 * (index % 4))) % 1;
            const angle = star.angle + age * .6;
            const reach = size * (.47 - .19 * age);
            const left = round(cos(angle) * reach);
            const top = round(sin(angle) * reach);
            const pulse = sin(age * Math.PI);
            const bloom = index % 4 === 0 ? smoothstep((pulse - .28) / .42) : 0;
            if (bloom > 0) stamp(back, dropShape, left, top, star.color, 1, pulse * bloom);
            if (bloom < 1) {
                back.globalAlpha = pulse * (1 - bloom);
                back.fillStyle = ink;
                back.fillRect(left - 1, top - 1, 3, 3);
                back.fillStyle = star.color;
                back.fillRect(left, top, 1, 1);
            }
        });
        back.globalAlpha = 1;
    }

    const titleAspect = .5;
    let shield;

    function fadeCenter(aspect) {
        front.save();
        front.scale(1, aspect);
        front.globalCompositeOperation = 'destination-out';
        front.fillStyle = shield;
        front.fillRect(-radius, -radius, radius * 2, radius * 2);
        front.restore();
    }

    function drawOrbits(delta) {
        for (const ctx of [back, front]) ctx.clearRect(-size / 2, -size / 2, size, size);
        stardust();
        const paths = rings.map((ring, index) => {
            const focused = ring.control?.matches(':focus-visible');
            const holding = hoveredRing === ring || focused;
            if (!motion.matches) {
                const targetSpeed = Number(!holding);
                const lastSpeed = ring.speed;
                ring.speed += (targetSpeed - lastSpeed) * (1 - Math.exp(-delta / (holding ? .09 : .15)));
                if (Math.abs(ring.speed - targetSpeed) < .008) ring.speed = targetSpeed;
                const elapsed = delta * (lastSpeed + ring.speed) / 2;
                ring.clock += elapsed;
                const ease = 1 - Math.exp(-elapsed * 8);
                ring.viewX += (view.x - ring.viewX) * ease;
                ring.viewY += (view.y - ring.viewY) * ease;
            }
            const project = projectOrbit(ring, index);
            const phase = ring.phase + ring.clock * tau / ring.period;
            track(back, project, Math.PI, ring.color, false);
            track(front, project, 0, ring.color, true);
            return { ring, project, phase, point: project(phase), focused };
        });
        fadeCenter(1);
        let focusedPath;
        for (const path of paths) {
            const { ring, point, focused } = path;
            if (ring.control) {
                const hidden = point.depth < 0
                    ? Math.hypot(point.x, point.y) < radius
                    : Math.hypot(point.x, point.y / titleAspect) < radius * .86;
                ring.occluded = !focused && hidden;
                ring.control.style.pointerEvents = ring.occluded ? 'none' : '';
                if (ring.occluded && hoveredRing === ring) hoveredRing = undefined;
                ring.control.style.transform = 'translate3d(' + round(point.x / pixelRatio) + 'px, ' + round(point.y / pixelRatio) + 'px, 0)';
            }
            if (focused) focusedPath = path;
            else drawOrbitObject(path);
        }
        // Leave the icons visible over the landscape, fading just behind the text.
        fadeCenter(titleAspect);
        if (focusedPath) drawOrbitObject(focusedPath);
    }

    function resize() {
        const stageWidth = back.canvas.getBoundingClientRect().width;
        size = 2 * round(Math.min(360, stageWidth * .63) / 2);
        if (!size) return;
        pixelRatio = size / stageWidth;
        radius = pixelRatio * world.canvas.offsetWidth / 2;
        iconScale = pixelRatio * Math.min(1.32, .7 + stageWidth / 1080, stageWidth / 385);
        // Two samples per orbit pixel retain the small sprite details on the original grid.
        for (const ctx of [back, front]) {
            ctx.canvas.width = ctx.canvas.height = size * 2;
            ctx.setTransform(2, 0, 0, 2, size, size);
            ctx.lineCap = 'square';
            ctx.imageSmoothingEnabled = false;
        }
        shield = front.createRadialGradient(0, 0, radius * .76, 0, 0, radius * .97);
        shield.addColorStop(0, 'black');
        shield.addColorStop(1, 'transparent');
        reachArt?.shadeFingers();
        worldFrame = undefined;
        sync();
    }

    function draw(now) {
        const delta = previous ? Math.min(.06, (now - previous) / 1000) : 0;
        previous = now;
        time += delta;
        if (!motion.matches && time >= nextBinarySwitch) {
            binaryFlipped = !binaryFlipped;
            binaryRing.triggeredAt = time;
            nextBinarySwitch = time + randomBinaryDelay();
        }
        const target = Number(root.dataset.theme === 'dark');
        const previousNight = night;
        if (motion.matches) {
            night = target;
        } else if (root.classList.contains('theme-revealing')) {
            night = themeNightLevel();
        } else {
            const change = delta / .92;
            night += Math.max(-change, Math.min(change, target - night));
        }
        const ease = 1 - Math.exp(-delta * 5);
        view.x += (pointer.x - view.x) * ease;
        view.y += (pointer.y - view.y) * ease;
        const tick = Math.floor(time * 14);
        if (worldFrame !== tick || motion.matches) reachArt?.draw();
        if (worldFrame !== tick || night !== previousNight || motion.matches) {
            drawWorld();
            worldFrame = tick;
        }
        drawOrbits(delta);
        if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    function sync() {
        cancelAnimationFrame(frame);
        previous = 0;
        if (size && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(host);
    const dimensions = new ResizeObserver(resize);
    dimensions.observe(back.canvas);
    dimensions.observe(world.canvas);
    if (reachArt) dimensions.observe(reachArt.background);
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    motion.addEventListener('change', () => {
        for (const ring of rings) {
            clearTimeout(ring.feedbackTimer);
            ring.triggeredAt = -Infinity;
        }
        sync();
    });
    document.addEventListener('visibilitychange', sync);
    host.parentElement.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        pointer.x = event.clientX / innerWidth * 2 - 1;
        pointer.y = event.clientY / innerHeight * 2 - 1;
    });
    host.parentElement.addEventListener('pointerleave', () => {
        pointer.x = pointer.y = 0;
    });
})();

