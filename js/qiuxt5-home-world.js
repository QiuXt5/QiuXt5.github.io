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
    const gold = '#ffbe56';
    const ice = '#66eaff';
    const lavender = '#bea4ff';
    let time = 0;
    let night = Number(root.dataset.theme === 'dark');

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
        const letters = Array.from(heading.textContent.trim(), letter => alphabet[letter]);
        if (letters.includes(undefined)) return;
        const width = letters.reduce((total, glyph) => total + glyph[0].length + 1, 0);
        const title = surface(width * 2 + 4, 29);
        title.canvas.className = 'wordmark';
        const cells = [];
        let cursor = 3;
        for (const glyph of letters) {
            glyph.forEach((row, rowIndex) => {
                [...row].forEach((bit, column) => {
                    if (bit === '1') cells.push([cursor + column * 2, 2 + rowIndex * 2]);
                });
            });
            cursor += (glyph[0].length + 1) * 2;
        }
        title.fillStyle = '#090722';
        for (const [left, top] of cells) title.fillRect(left - 3, top - 2, 8, 9);
        for (const [left, top] of cells) {
            title.fillStyle = left < width ? '#a44550' : '#484896';
            title.fillRect(left, top + 2, 2, 2);
        }
        for (const [left, top] of cells) {
            title.fillStyle = left < width ? '#ffe2a4' : '#b6eaff';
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
        const light = night > .65 ? '#d390b0' : '#fff2bd';
        const shadow = night > .65 ? '#9e659f' : '#ffb18c';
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
        { band: .18, tilt: .22, roll: .1, spin: .126, period: 3.8, phase: .6, color: '#ffe5ac' },
        { band: .42, tilt: .94, roll: 1.43, spin: -.162, period: -5.1, phase: 2, color: lavender },
        { band: .68, tilt: 1.06, period: 6, color: gold },
        { band: .96, tilt: 1.02, period: -9, color: ice }
    ];
    const pointer = { x: 0, y: 0 };
    const view = { x: 0, y: 0 };
    let size, radius, frame, previous, worldFrame;
    let visible = true;
    const meetingPeriod = 18;
    const firstMeeting = 4;

    function projectOrbit(ring, index, meetingAngle, meetingRadius) {
        const inner = radius + size * .019;
        const reach = inner + (size * .461 - inner) * ring.band;
        const tilt = ring.tilt + .037 * sin(time * .45 + index) + .036 * view.y;
        const flatten = cos(tilt);
        const slope = sin(tilt);
        let rotation, phase;
        if (index < 2) {
            rotation = ring.roll + time * ring.spin + view.x * .12;
            phase = ring.phase + time * tau / ring.period;
        } else {
            const crossing = Math.asin(sqrt(1 - (meetingRadius / reach) ** 2) / slope);
            const start = index === 2 ? crossing : Math.PI - crossing;
            rotation = meetingAngle - Math.atan2(sin(start) * flatten, cos(start));
            phase = start + (time - firstMeeting) * tau / ring.period;
        }
        const horizontal = cos(rotation);
        const vertical = sin(rotation);
        const project = angle => {
            const along = cos(angle) * reach;
            const across = sin(angle) * reach * flatten;
            return {
                x: round(along * horizontal - across * vertical),
                y: round(along * vertical + across * horizontal),
                depth: sin(angle) * slope
            };
        };
        return { project, phase };
    }

    function track(ctx, project, start, color, near) {
        const steps = Math.ceil(size * 1.5);
        let last = project(start);
        ctx.beginPath();
        ctx.moveTo(last.x + .5, last.y + .5);
        for (let step = 1; step <= steps; step++) {
            const point = project(start + Math.PI * step / steps);
            if (last.x === point.x && last.y === point.y) continue;
            if (last.x !== point.x) ctx.lineTo(point.x + .5, last.y + .5);
            if (last.y !== point.y) ctx.lineTo(point.x + .5, point.y + .5);
            last = point;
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

    const starShape = [
        '......#......',
        '.....#+#.....',
        '.....#+#.....',
        '....#+++#....',
        '...#++*++#...',
        '.#+++***+++#.',
        '#+++*****+++#',
        '.#+++***+++#.',
        '...#++*++#...',
        '....#+++#....',
        '.....#+#.....',
        '.....#+#.....',
        '......#......'
    ];
    const dropShape = ['...#...','..#+#..','.#+*+#.','#+***+#','.#+*+#.','..#+#..','...#...'];
    const heartShape = [
        '..###...###..', '.#+++###+++#.', '#+**++#+++++#', '#+*+++++++++#',
        '#+++++++++++#', '.#+++++++++#.', '..#+++++++#..', '...#+++++#...',
        '....#+++#....', '.....#+#.....', '......#......'
    ];

    function stamp(ctx, pattern, left, top, color, unit, alpha, from = 0, to = pattern[0].length) {
        const originX = round(left - (pattern[0].length - 1) * unit / 2);
        const originY = round(top - (pattern.length - 1) * unit / 2);
        ctx.globalAlpha = alpha;
        pattern.forEach((row, rowIndex) => {
            for (let column = from; column < to; column++) {
                const cell = row[column];
                if (cell === '.') continue;
                ctx.fillStyle = cell === '#' ? ink : cell === '*' ? '#fffdec' : color;
                ctx.fillRect(originX + column * unit, originY + rowIndex * unit, unit, unit);
            }
        });
        ctx.globalAlpha = 1;
    }

    const starSprites = new Map(rings.map(({ color }) => {
        const sprite = surface(starShape[0].length, starShape.length);
        stamp(sprite, starShape, (sprite.canvas.width - 1) / 2, (sprite.canvas.height - 1) / 2, color, 1, 1);
        return [color, sprite.canvas];
    }));

    function smoothstep(value) {
        const progress = Math.max(0, Math.min(1, value));
        return progress * progress * (3 - 2 * progress);
    }

    function trail(project, ring, phase, primary, opacity) {
        const direction = Math.sign(ring.period);
        for (let step = 12; step > 0; step--) {
            const point = project(phase - direction * step * .034);
            const ctx = point.depth >= 0 ? front : back;
            const edge = Math.max(1, round((primary ? 5 : 3) * (1 - step / 13)));
            const left = point.x - Math.floor(edge / 2);
            const top = point.y - Math.floor(edge / 2);
            ctx.globalAlpha = (1 - step / 13) * (.9 + point.depth * .1);
            ctx.fillStyle = ink;
            ctx.fillRect(left - 1, top - 1, edge + 2, edge + 2);
            ctx.fillStyle = ring.color;
            ctx.fillRect(left, top, edge, edge);
            ctx.globalAlpha = 1;
        }
        const head = project(phase);
        const ctx = head.depth >= 0 ? front : back;
        const brightness = opacity * (.91 + head.depth * .09);
        if (!primary) {
            stamp(ctx, dropShape, head.x, head.y, ring.color, 1, brightness);
            return;
        }

        const sprite = starSprites.get(ring.color);
        const scale = 1 + (size / 360) * smoothstep((head.depth + .35) / 1.15);
        const width = round(sprite.width * scale);
        const offset = Math.floor(width / 2);
        ctx.globalAlpha = brightness;
        ctx.drawImage(sprite, head.x - offset, head.y - offset, width, width);

        const flash = Math.max(0, sin(phase * 3 + time * 2));
        const arm = round(scale * (6 + flash * 3));
        ctx.globalAlpha = brightness * flash;
        ctx.fillStyle = '#fff8dc';
        ctx.fillRect(head.x, head.y - arm, 1, arm * 2 + 1);
        ctx.fillRect(head.x - arm, head.y, arm * 2 + 1, 1);
        ctx.globalAlpha = 1;
    }

    function heart(age, angle, meetingRadius, paths) {
        if (age < -.38 || age > 1.55) return;
        const left = meetingRadius * cos(angle);
        const top = meetingRadius * sin(angle) - Math.max(age, 0) * 6;
        const unit = size > 210 ? 2 : 1;
        if (age < 0) {
            const warm = paths[2].project(paths[2].phase);
            const cool = paths[3].project(paths[3].phase);
            const alpha = Math.min(1, (age + .38) * 6);
            const warmLeft = warm.x < cool.x;
            const gap = Math.min(3 * unit, -age * 36);
            const offset = warmLeft ? gap : -gap;
            stamp(front, heartShape, warm.x + offset, warm.y, gold, unit, alpha, warmLeft ? 0 : 7, warmLeft ? 7 : 13);
            stamp(front, heartShape, cool.x - offset, cool.y, ice, unit, alpha, warmLeft ? 7 : 0, warmLeft ? 13 : 7);
        } else {
            const alpha = Math.min(1, Math.max(0, (1.08 - age) * 4));
            stamp(front, heartShape, left, top, '#ff617e', unit, alpha);
        }
        if (age < .77) return;
        const progress = (age - .77) / .78;
        for (let index = 0; index < 12; index++) {
            const ray = index * tau / 12;
            const reach = unit * (3 + 13 * progress);
            front.globalAlpha = 1 - progress;
            front.fillStyle = [gold, '#ff85ad', ice][index % 3];
            front.fillRect(round(left + cos(ray) * reach), round(top + sin(ray) * reach), unit, unit);
        }
        front.globalAlpha = 1;
    }

    const sparks = Array.from({ length: 39 }, (_, index) => ({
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

    function drawOrbits() {
        for (const ctx of [back, front]) ctx.clearRect(-size / 2, -size / 2, size, size);
        stardust();
        const angle = -.94 + .109 * time + view.x * .1;
        const age = (time - firstMeeting + meetingPeriod / 2) % meetingPeriod - meetingPeriod / 2;
        const meetingRadius = radius + size * .045;
        const paths = rings.map((ring, index) => projectOrbit(ring, index, angle, meetingRadius));
        paths.forEach(({ project }, index) => {
            track(back, project, Math.PI, rings[index].color, false);
            track(front, project, 0, rings[index].color, true);
        });
        paths.forEach(({ project, phase }, index) => {
            const ring = rings[index];
            const approach = Math.max(0, (-age - .19) * 6);
            const depart = Math.max(0, age * 5);
            const opacity = index < 2 ? 1 : Math.min(1, approach + depart);
            trail(project, ring, phase, true, opacity);
            trail(project, ring, phase + Math.PI + .12 * sin(time + index), false, 1);
        });
        heart(age, angle, meetingRadius, paths);
        front.globalCompositeOperation = 'destination-out';
        front.fillStyle = shield;
        front.fillRect(-radius, -radius, radius * 2, radius * 2);
        front.globalCompositeOperation = 'source-over';
    }

    let shield;
    function resize() {
        size = 2 * round(Math.min(360, host.clientWidth * .63) / 2);
        if (!size) return;
        radius = size * world.canvas.offsetWidth / host.clientWidth / 2;
        for (const ctx of [back, front]) {
            ctx.canvas.width = ctx.canvas.height = size;
            ctx.translate(size / 2, size / 2);
            ctx.lineCap = 'square';
            ctx.imageSmoothingEnabled = false;
        }
        shield = front.createRadialGradient(0, 0, radius * .76, 0, 0, radius * .97);
        shield.addColorStop(0, 'black');
        shield.addColorStop(1, 'transparent');
        sync();
    }

    function draw(now) {
        const delta = previous ? Math.min(.06, (now - previous) / 1000) : 0;
        previous = now;
        time += delta;
        const target = Number(root.dataset.theme === 'dark');
        const previousNight = night;
        if (motion.matches) {
            night = target;
        } else if (!root.classList.contains('theme-revealing')) {
            // Keep the sun and moon in place until the theme snapshots are gone.
            const change = delta / .92;
            night += Math.max(-change, Math.min(change, target - night));
        }
        const ease = 1 - Math.exp(-delta * 5);
        view.x += (pointer.x - view.x) * ease;
        view.y += (pointer.y - view.y) * ease;
        const tick = Math.floor(time * 14);
        if (worldFrame !== tick || night !== previousNight || motion.matches) {
            drawWorld();
            worldFrame = tick;
        }
        drawOrbits();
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
    dimensions.observe(host);
    dimensions.observe(world.canvas);
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    motion.addEventListener('change', sync);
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

