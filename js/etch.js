/**
 * Etch-a-Sketch
 * Twin-knob drawing toy with canvas rendering, persistent sketch, and keyboard support
 */

class EtchASketch {
    //==========================================================================
    // CONSTANTS & CONFIG
    //==========================================================================
    static CONFIG = {
        COLS: 80,
        ROWS: 60,
        STORAGE_KEY: 'etchSketch',
        STEP_DEGREES: 15,
        FAST_STEP: 5,
        MAX_POINTS: 20000,
        SAVE_DELAY: 250,
        SHAKE_MS: 500,
        VERSION: 1
    };

    static COLORS = {
        line: '#4facfe',
        glow: '#00f2fe'
    };

    static KEY_DIRECTIONS = {
        ArrowLeft: { dx: -1, dy: 0, axis: 'x' },
        ArrowRight: { dx: 1, dy: 0, axis: 'x' },
        ArrowUp: { dx: 0, dy: -1, axis: 'y' },
        ArrowDown: { dx: 0, dy: 1, axis: 'y' }
    };

    //==========================================================================
    // CONSTRUCTOR
    //==========================================================================
    constructor() {
        this.points = [];
        this.cursor = this.centerPoint();
        this.knobAngles = { x: 0, y: 0 };
        this.drag = null;
        this.isShaking = false;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.saveTimer = null;
        this.shakeTimer = null;
        this.resizeFrame = null;
        this.limitAnnounced = false;
        this.metrics = { width: 0, height: 0, cellW: 1, cellH: 1, lineWidth: 2 };

        this.initElements();
        this.bindEvents();
        this.loadSketch();
        this.resizeCanvas();
        this.updateStatus();
        this.positionPenTip();
    }

    //==========================================================================
    // INITIALIZATION
    //==========================================================================
    initElements() {
        this.frame = document.getElementById('etchFrame');
        this.screen = document.getElementById('etchScreen');
        this.canvas = document.getElementById('etchCanvas');
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.penTip = document.getElementById('penTip');
        this.status = document.getElementById('etchStatus');
        this.liveResult = document.getElementById('liveResult');
        this.shakeBtn = document.getElementById('shakeBtn');
        this.horizontalKnob = document.getElementById('knobHorizontal');
        this.verticalKnob = document.getElementById('knobVertical');
        this.horizontalGrip = this.horizontalKnob
            ? this.horizontalKnob.querySelector('.knob-grip')
            : null;
        this.verticalGrip = this.verticalKnob
            ? this.verticalKnob.querySelector('.knob-grip')
            : null;
    }

    bindEvents() {
        if (!this.canvas || !this.ctx) {
            console.error('Etch-a-Sketch: canvas not found');
            return;
        }

        if (this.shakeBtn) {
            this.shakeBtn.addEventListener('click', () => this.shake());
        }

        if (this.horizontalKnob) {
            this.bindKnob(this.horizontalKnob, 'x');
        }

        if (this.verticalKnob) {
            this.bindKnob(this.verticalKnob, 'y');
        }

        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
        window.addEventListener('blur', () => { this.drag = null; });
        window.addEventListener('pagehide', () => this.saveSketch());
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') this.saveSketch();
        });

        if ('ResizeObserver' in window && this.screen) {
            this.resizeObserver = new ResizeObserver(() => this.scheduleResize());
            this.resizeObserver.observe(this.screen);
        } else {
            window.addEventListener('resize', () => this.scheduleResize());
        }
    }

    //==========================================================================
    // KNOBS
    //==========================================================================
    bindKnob(knob, axis) {
        knob.addEventListener('pointerdown', (e) => {
            if (this.isShaking || this.drag) return;
            e.preventDefault();

            const rect = knob.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;

            knob.focus({ preventScroll: true });
            this.drag = {
                pointerId: e.pointerId,
                axis,
                cx,
                cy,
                lastAngle: Math.hypot(e.clientX - cx, e.clientY - cy) >= 10
                    ? Math.atan2(e.clientY - cy, e.clientX - cx)
                    : null,
                accumulated: 0
            };

            knob.setPointerCapture(e.pointerId);
        });

        knob.addEventListener('pointermove', (e) => {
            const drag = this.drag;
            if (!drag || drag.pointerId !== e.pointerId) return;
            e.preventDefault();
            this.turnKnob(drag, e.clientX, e.clientY);
        });

        const endDrag = (e) => {
            if (this.drag && this.drag.pointerId === e.pointerId) {
                this.drag = null;
            }
        };

        knob.addEventListener('pointerup', endDrag);
        knob.addEventListener('pointercancel', endDrag);
        knob.addEventListener('lostpointercapture', endDrag);
    }

    turnKnob(drag, clientX, clientY) {
        const dx = clientX - drag.cx;
        const dy = clientY - drag.cy;
        const distance = Math.hypot(dx, dy);
        if (distance === 0) return;

        const angle = Math.atan2(dy, dx);
        if (distance < 10 || drag.lastAngle === null) {
            drag.lastAngle = angle;
            return;
        }

        let delta = angle - drag.lastAngle;

        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        drag.lastAngle = angle;
        drag.accumulated += (delta * 180) / Math.PI;
        this.knobAngles[drag.axis] += (delta * 180) / Math.PI;

        const step = EtchASketch.CONFIG.STEP_DEGREES;
        while (Math.abs(drag.accumulated) >= step) {
            const direction = Math.sign(drag.accumulated);
            this.move(
                drag.axis === 'x' ? direction : 0,
                drag.axis === 'y' ? direction : 0
            );
            drag.accumulated -= direction * step;
        }

        this.applyKnobAngle(drag.axis);
    }

    applyKnobAngle(axis) {
        const grip = axis === 'x' ? this.horizontalGrip : this.verticalGrip;
        if (grip) {
            grip.style.transform = `rotate(${this.knobAngles[axis]}deg)`;
        }
    }

    //==========================================================================
    // DRAWING
    //==========================================================================
    centerPoint() {
        return {
            x: Math.floor(EtchASketch.CONFIG.COLS / 2),
            y: Math.floor(EtchASketch.CONFIG.ROWS / 2)
        };
    }

    move(dx, dy) {
        if (this.isShaking) return false;

        const { COLS, ROWS, MAX_POINTS } = EtchASketch.CONFIG;
        const nextX = Math.min(Math.max(this.cursor.x + dx, 0), COLS - 1);
        const nextY = Math.min(Math.max(this.cursor.y + dy, 0), ROWS - 1);

        if (nextX === this.cursor.x && nextY === this.cursor.y) return false;

        if (this.points.length >= MAX_POINTS) {
            if (!this.limitAnnounced) {
                this.limitAnnounced = true;
                this.announce('Sketch is full. Shake to start a new drawing.');
            }
            return false;
        }

        const previous = { ...this.cursor };
        this.cursor = { x: nextX, y: nextY };
        this.points.push({ x: nextX, y: nextY });

        this.drawSegment(previous, this.cursor);
        this.positionPenTip();
        this.updateStatus();
        this.scheduleSave();

        return true;
    }

    toCanvasPoint(point) {
        return {
            x: (point.x + 0.5) * this.metrics.cellW,
            y: (point.y + 0.5) * this.metrics.cellH
        };
    }

    drawSegment(from, to) {
        if (!this.ctx || this.metrics.width === 0) return;

        const start = this.toCanvasPoint(from);
        const end = this.toCanvasPoint(to);
        const ctx = this.ctx;

        ctx.save();
        ctx.strokeStyle = EtchASketch.COLORS.line;
        ctx.lineWidth = this.metrics.lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = EtchASketch.COLORS.glow;
        ctx.shadowBlur = Math.max(6, this.metrics.lineWidth * 3);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.restore();
    }

    renderAll() {
        if (!this.ctx) return;

        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.metrics.width, this.metrics.height);

        if (this.points.length < 2) return;

        const first = this.toCanvasPoint(this.points[0]);

        ctx.save();
        ctx.strokeStyle = EtchASketch.COLORS.line;
        ctx.lineWidth = this.metrics.lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = EtchASketch.COLORS.glow;
        ctx.shadowBlur = Math.max(6, this.metrics.lineWidth * 3);
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);

        for (let i = 1; i < this.points.length; i++) {
            const point = this.toCanvasPoint(this.points[i]);
            ctx.lineTo(point.x, point.y);
        }

        ctx.stroke();
        ctx.restore();
    }

    resizeCanvas() {
        if (!this.canvas || !this.ctx) return;

        const rect = this.canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const pixelWidth = Math.round(rect.width * dpr);
        const pixelHeight = Math.round(rect.height * dpr);

        if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
            this.canvas.width = pixelWidth;
            this.canvas.height = pixelHeight;
        }

        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cellW = rect.width / EtchASketch.CONFIG.COLS;
        const cellH = rect.height / EtchASketch.CONFIG.ROWS;

        this.metrics = {
            width: rect.width,
            height: rect.height,
            cellW,
            cellH,
            lineWidth: Math.max(1.5, Math.min(cellW, cellH) * 0.4)
        };

        this.renderAll();
        this.positionPenTip();
    }

    scheduleResize() {
        if (this.resizeFrame) return;
        this.resizeFrame = requestAnimationFrame(() => {
            this.resizeFrame = null;
            this.resizeCanvas();
        });
    }

    positionPenTip() {
        if (!this.penTip) return;

        const { COLS, ROWS } = EtchASketch.CONFIG;
        this.penTip.style.left = `${((this.cursor.x + 0.5) / COLS) * 100}%`;
        this.penTip.style.top = `${((this.cursor.y + 0.5) / ROWS) * 100}%`;
    }

    //==========================================================================
    // SHAKE & RESET
    //==========================================================================
    shake() {
        if (this.isShaking) return;

        this.isShaking = true;
        this.drag = null;
        if (this.shakeBtn) this.shakeBtn.disabled = true;
        this.announce('Shaking the screen.');

        const finish = () => {
            this.shakeTimer = null;
            if (this.frame) this.frame.classList.remove('shaking');

            this.points = [{ ...this.centerPoint() }];
            this.cursor = this.centerPoint();
            this.limitAnnounced = false;

            this.renderAll();
            this.positionPenTip();
            this.updateStatus();
            this.saveSketch();

            this.isShaking = false;
            if (this.shakeBtn) this.shakeBtn.disabled = false;
            this.announce('Screen cleared. Make your move.');
        };

        if (this.frame) {
            this.frame.classList.remove('shaking');
            void this.frame.offsetWidth;
            this.frame.classList.add('shaking');
        }

        if (this.reducedMotion) {
            finish();
        } else {
            this.shakeTimer = setTimeout(finish, EtchASketch.CONFIG.SHAKE_MS);
        }
    }

    //==========================================================================
    // KEYBOARD
    //==========================================================================
    handleKeyboard(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        const direction = EtchASketch.KEY_DIRECTIONS[e.key];

        if (direction) {
            e.preventDefault();

            const steps = e.shiftKey ? EtchASketch.CONFIG.FAST_STEP : 1;
            let moved = 0;

            for (let i = 0; i < steps; i++) {
                if (!this.move(direction.dx, direction.dy)) break;
                moved++;
            }

            if (moved > 0) {
                const sign = direction.dx || direction.dy;
                this.knobAngles[direction.axis] +=
                    moved * EtchASketch.CONFIG.STEP_DEGREES * sign;
                this.applyKnobAngle(direction.axis);
            }
            return;
        }

        if (e.key === 'e' || e.key === 'E' || e.key === 'Escape') {
            if (e.repeat) return;
            e.preventDefault();
            this.shake();
        }
    }

    //==========================================================================
    // DISPLAY
    //==========================================================================
    updateStatus() {
        if (this.status) {
            this.status.textContent = `X ${this.cursor.x} · Y ${this.cursor.y}`;
        }
    }

    announce(message) {
        if (this.liveResult) {
            this.liveResult.textContent = message;
        }
    }

    //==========================================================================
    // LOCAL STORAGE
    //==========================================================================
    saveSketch() {
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }

        try {
            localStorage.setItem(EtchASketch.CONFIG.STORAGE_KEY, JSON.stringify({
                v: EtchASketch.CONFIG.VERSION,
                points: this.points.map((point) => [point.x, point.y]),
                x: this.cursor.x,
                y: this.cursor.y
            }));
        } catch (e) {
            console.error('Failed to save sketch:', e);
        }
    }

    scheduleSave() {
        if (this.saveTimer) return;
        this.saveTimer = setTimeout(() => {
            this.saveTimer = null;
            this.saveSketch();
        }, EtchASketch.CONFIG.SAVE_DELAY);
    }

    loadSketch() {
        const fallback = () => {
            this.points = [{ ...this.centerPoint() }];
            this.cursor = this.centerPoint();
        };

        const { COLS, ROWS, MAX_POINTS, VERSION, STORAGE_KEY } = EtchASketch.CONFIG;

        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) {
                fallback();
                return;
            }

            const data = JSON.parse(saved);
            if (!data || data.v !== VERSION || !Array.isArray(data.points)) {
                fallback();
                return;
            }

            const points = [];

            for (const entry of data.points) {
                if (!Array.isArray(entry) || entry.length !== 2) {
                    fallback();
                    return;
                }

                const x = entry[0];
                const y = entry[1];
                const valid = Number.isInteger(x) && Number.isInteger(y) &&
                    x >= 0 && x < COLS && y >= 0 && y < ROWS;

                if (!valid) {
                    fallback();
                    return;
                }

                points.push({ x, y });
                if (points.length >= MAX_POINTS) break;
            }

            if (points.length === 0) {
                fallback();
                return;
            }

            const cursorValid = Number.isInteger(data.x) && Number.isInteger(data.y) &&
                data.x >= 0 && data.x < COLS && data.y >= 0 && data.y < ROWS;

            this.points = points;
            this.cursor = cursorValid
                ? { x: data.x, y: data.y }
                : { ...points[points.length - 1] };
        } catch (e) {
            console.error('Failed to load sketch:', e);
            fallback();
        }
    }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.etchSketch = new EtchASketch();
});
