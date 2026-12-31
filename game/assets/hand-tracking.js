(() => {
    const handsAssets = new URL("./mediapipe-hands/", document.currentScript.src).href;
    const landmarkDistance = (a, b, aspect = 1) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const fingers = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

    function fingerIsStraight(points, [base, joint, lastJoint, tip], wasOpen) {
        const [a, b, c, d] = [points[base], points[joint], points[lastJoint], points[tip]];
        const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
        const first = distance(a, b);
        const last = distance(b, d);
        const reach = distance(a, d);
        const cosine = (reach ** 2 - first ** 2 - last ** 2) / (2 * first * last);
        return cosine > (wasOpen ? 0.20 : 0.36) &&
            reach > (wasOpen ? 0.76 : 0.81) * (first + distance(b, c) + distance(c, d));
    }

    class HandTracker {
        constructor() {
            this.nextId = 0;
            this.reset();
        }

        reset() {
            this.tracks = [];
            this.lastFrameAt = null;
            this.frameInterval = 0;
        }

        get grace() {
            return Math.min(380, Math.max(180, this.frameInterval * 1.6 + 20));
        }

        update(results, now, aspect) {
            const interval = this.lastFrameAt === null ? 0 : now - this.lastFrameAt;
            this.lastFrameAt = now;
            if (interval > 0 && interval <= 275) {
                this.frameInterval = Math.max(interval, this.frameInterval * 0.8 + interval * 0.2);
            }
            const tracks = this.tracks.filter((track) => now - track.seenAt <= this.grace);
            const hands = (results.multiHandLandmarks || []).slice(0, 2).map((raw, index) => ({
                raw,
                palm: Math.max(landmarkDistance(raw[0], raw[9], aspect),
                    landmarkDistance(raw[5], raw[17], aspect), 0.001),
                label: results.multiHandedness?.[index]?.label,
                world: results.multiHandWorldLandmarks?.[index]
            }));

            // Compare both assignments so a result-order swap cannot pull a track to the other hand.
            const costs = hands.map(({ raw, palm, label }) => tracks.map((track) => {
                const movement = (landmarkDistance(raw[0], track.raw[0], aspect) +
                    landmarkDistance(raw[9], track.raw[9], aspect)) / 2;
                const limit = Math.max(0.05, Math.max(palm, track.palm) * 1.25);
                if (movement > limit) return Infinity;
                return movement / limit + (label && track.label && label !== track.label ? 0.16 : 0);
            }));
            const choices = [-1, ...tracks.map((_, index) => index)];
            let best = [-1, -1];
            let bestCost = Infinity;
            for (const first of hands.length ? choices : [-1]) {
                for (const second of hands.length > 1 ? choices : [-1]) {
                    if (first !== -1 && first === second) continue;
                    const cost = (first < 0 ? 3 : costs[0][first]) + (second < 0 ? 3 : costs[1][second]);
                    if (cost < bestCost) {
                        bestCost = cost;
                        best = [first, second];
                    }
                }
            }

            const fresh = hands.map(({ raw, palm, world, label }, index) => {
                const previous = tracks[best[index]];
                const elapsed = previous ? now - previous.seenAt : Infinity;
                const geometry = (world || raw).map(({ x, y, z }) => ({
                    x: world ? x : x * aspect, y, z: (z || 0) * (world ? 1 : aspect * 0.7)
                }));
                const open = fingers.map((finger, i) => fingerIsStraight(geometry, finger, previous?.open[i]));
                const thumb = fingerIsStraight(geometry, [1, 2, 3, 4], previous?.thumb) &&
                    landmarkDistance(raw[4], raw[5], aspect) > palm * (previous?.thumb ? 0.32 : 0.40);
                const extended = open.filter(Boolean).length;
                const landmarks = elapsed > 110 ? raw : raw.map((point, i) => {
                    const old = previous.landmarks[i];
                    const movement = landmarkDistance(point, old, aspect) / palm;
                    const alpha = 1 - Math.exp(-Math.max(elapsed, 8) / (movement > 0.10 ? 12 : 27));
                    return {
                        x: old.x + (point.x - old.x) * alpha,
                        y: old.y + (point.y - old.y) * alpha,
                        z: (old.z || 0) + ((point.z || 0) - (old.z || 0)) * alpha
                    };
                });
                return { id: previous?.id ?? this.nextId++, key: previous?.key ?? {}, raw, landmarks,
                    palm, label: label || previous?.label, open, thumb,
                    openPalm: extended === 4 || (extended === 3 && thumb), seenAt: now };
            });
            this.tracks = [...fresh, ...tracks.filter((_, index) => !best.includes(index))].slice(0, 2);
            return fresh.sort((a, b) => a.id - b.id);
        }
    }

    function cameraError(error) {
        if (error.name === "NotAllowedError") return "摄像头权限未开启。请在地址栏允许访问后重试。";
        if (error.name === "NotFoundError") return "未找到摄像头，请检查设备是否连接。";
        if (error.name === "NotReadableError") return "摄像头暂时无法读取，请检查是否被其他应用占用。";
        return error.message || "无法启动摄像头";
    }

    let handsLoading;
    function loadHands() {
        if (typeof window.Hands === "function") return Promise.resolve();
        if (handsLoading) return handsLoading;
        handsLoading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            const finish = () => {
                clearTimeout(timeout);
                script.remove();
                if (typeof window.Hands === "function") resolve();
                else reject(new Error("手势识别组件加载失败，请刷新页面后重试。"));
            };
            const timeout = setTimeout(finish, 12000);
            script.src = handsAssets + "hands.js";
            script.onload = finish;
            script.onerror = finish;
            document.head.append(script);
        }).finally(() => { handsLoading = null; });
        return handsLoading;
    }

    class HandCamera {
        constructor(video, onResults, onError) {
            this.video = video;
            this.onResults = onResults;
            this.onError = onError;
            this.active = false;
            this.paused = false;
            this.frame = null;
            this.lastVideoTime = -1;
            this.failures = 0;
        }

        async start() {
            if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
                throw new Error("请用支持摄像头的浏览器，通过 HTTPS 或本地预览地址打开。");
            }
            this.active = true;
            await loadHands();
            if (!this.active) return;
            const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: {
                facingMode: { ideal: "user" },
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 30, max: 30 }
            }});
            if (!this.active) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            this.stream = stream;
            stream.getVideoTracks().forEach((track) => track.addEventListener("ended", () => {
                if (this.active) this.onError(new Error("摄像头连接已中断，请重新连接后重试。"));
            }));
            this.video.srcObject = stream;
            this.processor = new window.Hands({
                locateFile: (file) => handsAssets + file
            });
            this.processor.setOptions({
                maxNumHands: 2, modelComplexity: 1,
                minDetectionConfidence: 0.52, minTrackingConfidence: 0.50
            });
            this.processor.onResults((results) => {
                if (this.active && !this.paused && !this.discardResult) {
                    this.lastResultAt = performance.now();
                    this.onResults(results, this.lastResultAt);
                }
            });
            await this.setPaused(document.hidden);
        }

        cancelFrame() {
            if (this.frame === null) return;
            if (this.video.cancelVideoFrameCallback) this.video.cancelVideoFrameCallback(this.frame);
            else cancelAnimationFrame(this.frame);
            this.frame = null;
        }

        async setPaused(paused) {
            this.paused = paused;
            clearInterval(this.watchdog);
            if (paused) {
                this.discardResult = true;
                this.cancelFrame();
                this.video.pause();
            } else if (this.active && this.processor) {
                this.lastResultAt = performance.now();
                this.watchdog = setInterval(() => {
                    if (performance.now() - this.lastResultAt > 15000) {
                        this.onError(new Error("手势识别响应超时，请检查网络或摄像头后重试。"));
                    }
                }, 1000);
                await this.video.play();
                this.scheduleFrame();
            }
        }

        scheduleFrame() {
            if (!this.active || this.paused || this.inFlight || this.frame !== null) return;
            const send = () => {
                this.frame = null;
                if (!this.active || this.paused) return;
                const time = this.video.currentTime;
                if (this.video.readyState < 2 || time === this.lastVideoTime) {
                    this.scheduleFrame();
                    return;
                }
                this.lastVideoTime = time;
                this.discardResult = false;
                this.inFlight = this.sendFrame();
                this.inFlight.finally(() => {
                    this.inFlight = null;
                    this.scheduleFrame();
                });
            };
            this.frame = this.video.requestVideoFrameCallback
                ? this.video.requestVideoFrameCallback(send) : requestAnimationFrame(send);
        }

        async sendFrame() {
            try {
                await this.processor.send({ image: this.video });
                this.failures = 0;
            } catch {
                if (this.active && ++this.failures >= 3) {
                    this.onError(new Error("手势识别暂时不可用，请检查网络或摄像头后重试。"));
                }
            }
        }

        stop() {
            this.active = false;
            clearInterval(this.watchdog);
            this.cancelFrame();
            this.stream?.getTracks().forEach((track) => track.stop());
            if (this.video.srcObject === this.stream) this.video.srcObject = null;
            const processor = this.processor;
            this.processor = null;
            if (processor?.close) {
                Promise.resolve(this.inFlight).then(() => processor.close()).catch(() => {});
            }
        }
    }

    window.GameHandTracking = { HandTracker, HandCamera, cameraError, landmarkDistance };
})();
