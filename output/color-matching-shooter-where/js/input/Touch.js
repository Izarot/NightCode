export class Touch {
    constructor(canvas) {
        this.joystick = { active: false, startX: 0, startY: 0, x: 0, y: 0 };
        this.fire = { active: false };
        this.canvas = canvas;
        canvas.addEventListener('touchstart', e => this.handleStart(e), { passive: false });
        canvas.addEventListener('touchmove', e => this.handleMove(e), { passive: false });
        canvas.addEventListener('touchend', e => this.handleEnd(e), { passive: false });
    }
    handleStart(e) { e.preventDefault();
        for (const touch of e.changedTouches) {
            const x = touch.clientX; const y = touch.clientY;
            const rect = this.canvas.getBoundingClientRect();
            const cx = x - rect.left; const cy = y - rect.top;
            if (cx < rect.width / 2) {
                this.joystick.active = true;
                this.joystick.startX = cx; this.joystick.startY = cy;
                this.joystick.x = 0; this.joystick.y = 0;
            } else {
                this.fire.active = true;
            }
        }
    }
    handleMove(e) { e.preventDefault();
        for (const touch of e.changedTouches) {
            const x = touch.clientX; const y = touch.clientY;
            const rect = this.canvas.getBoundingClientRect();
            const cx = x - rect.left; const cy = y - rect.top;
            if (this.joystick.active) {
                const dx = cx - this.joystick.startX;
                const dy = cy - this.joystick.startY;
                const dist = Math.hypot(dx, dy);
                const maxDist = 60;
                if (dist > maxDist) { this.joystick.x = dx / dist * maxDist; this.joystick.y = dy / dist * maxDist; }
                else { this.joystick.x = dx; this.joystick.y = dy; }
            }
        }
    }
    handleEnd(e) { e.preventDefault();
        for (const touch of e.changedTouches) {
            const x = touch.clientX; const y = touch.clientY;
            const rect = this.canvas.getBoundingClientRect();
            const cx = x - rect.left;
            if (cx < rect.width / 2) this.joystick.active = false;
            else this.fire.active = false;
        }
    }
    getMovementVector() {
        if (!this.joystick.active) return { x: 0, y: 0 };
        const maxDist = 60;
        return { x: this.joystick.x / maxDist, y: this.joystick.y / maxDist };
    }
    isFiring() { return this.fire.active; }
}