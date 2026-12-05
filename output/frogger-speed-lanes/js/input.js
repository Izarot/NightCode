export class Input {
  constructor() {
    this.keys = new Set();
    this.keyMap = {
      'ArrowLeft': 'Left',
      'ArrowRight': 'Right',
      'KeyA': 'Left',
      'KeyD': 'Right',
      'Space': 'Jump',
      'ArrowUp': 'Jump',
      'KeyW': 'Jump'
    };

    window.addEventListener('keydown', (e) => {
      const action = this.keyMap[e.code];
      if (action) this.keys.add(action);
    });

    window.addEventListener('keyup', (e) => {
      const action = this.keyMap[e.code];
      if (action) this.keys.delete(action);
    });

    window.addEventListener('blur', () => this.keys.clear());
  }

  isPressed(action) {
    return this.keys.has(action);
  }
}
