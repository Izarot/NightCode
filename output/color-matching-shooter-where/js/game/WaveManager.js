import { Enemy } from '../entities/Enemy.js';
import { Vec2 } from '../utils/Vector.js';

export class WaveManager {
    constructor() {
        this.enemies = [];
        this.wave = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2;
        this.enemiesPerWave = 5;
        this.maxEnemies = 30;
        this.types = ['basic', 'basic', 'basic', 'fast', 'tank', 'chameleon'];
    }
    update(dt, playerPos, world) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.enemies.length < this.maxEnemies) {
            this.spawnWave();
            this.spawnTimer = this.spawnInterval;
        }
        // Update enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(dt, playerPos);
            // Remove if out of bounds (should not happen)
            if (enemy.pos.x < -50 || enemy.pos.x > world.width + 50 || enemy.pos.y < -50 || enemy.pos.y > world.height + 50) {
                this.enemies.splice(i, 1);
            }
        }
    }
    spawnWave() {
        this.wave++;
        const count = Math.min(this.enemiesPerWave + Math.floor(this.wave / 3), this.maxEnemies - this.enemies.length);
        for (let i = 0; i < count; i++) {
            const side = Math.floor(Math.random() * 4);
            let x, y;
            const margin = 50;
            switch (side) {
                case 0: x = Math.random() * 960; y = -margin; break;
                case 1: x = 960 + margin; y = Math.random() * 540; break;
                case 2: x = Math.random() * 960; y = 540 + margin; break;
                case 3: x = -margin; y = Math.random() * 540; break;
            }
            const colorIndex = Math.floor(Math.random() * 4);
            const type = this.types[Math.floor(Math.random() * this.types.length)];
            this.enemies.push(new Enemy(x, y, colorIndex, type));
        }
        // Increase difficulty
        this.spawnInterval = Math.max(0.5, 2 - this.wave * 0.05);
        this.enemiesPerWave = 5 + Math.floor(this.wave / 2);
    }
    getEnemies() { return this.enemies; }
    removeEnemy(index) { this.enemies.splice(index, 1); }
    clear() { this.enemies = []; this.wave = 0; this.spawnTimer = 0; }
}