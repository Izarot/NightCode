export class Keyboard {
    constructor() {
        this.keys = {};
        this.pressed = {};
        this.released = {};
        window.addEventListener('keydown', e => {
            this.keys[e.code] = true;
            this.pressed[e.code] = true;
        });
        window.addEventListener('keyup', e => {
            this.keys[e.code] = false;
            this.released[e.code] = true;
        });
    }
    isDown(code) { return !!this.keys[code]; }
    wasPressed(code) { return !!this.pressed[code]; }
    wasReleased(code) { return !!this.released[code]; }
    clear() { this.pressed = {}; this.released = {}; }
    getMovementVector() {
        let x = 0, y = 0;
        if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
        if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
        if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
        if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
        return { x, y };
    }
    getColorSwitch() {
        if (this.wasPressed('Digit1')) return 0;
        if (this.wasPressed('Digit2')) return 1;
        if (this.wasPressed('Digit3')) return 2;
        if (this.wasPressed('Digit4')) return 3;
        return -1;
    }
}