import { Vec2 } from '../utils/Vector.js';

export function checkPlayerEnemyCollision(player, enemies) {
    for (const enemy of enemies) {
        const dx = player.pos.x - enemy.pos.x;
        const dy = player.pos.y - enemy.pos.y;
        const distSq = dx * dx + dy * dy;
        const combinedRadius = player.radius + enemy.radius;
        if (distSq < combinedRadius * combinedRadius) {
            // Push player away
            const dist = Math.sqrt(distSq);
            if (dist > 0) {
                player.pos.x += (dx / dist) * (combinedRadius - dist) * 0.5;
                player.pos.y += (dy / dist) * (combinedRadius - dist) * 0.5;
            }
            return enemy;
        }
    }
    return null;
}
export function checkBulletEnemyCollision(bullet, enemies) {
    for (let i = 0; i enemies.length; i++) {
        const enemy = enemies[i];
        if (enemy.colorIndex === bullet.colorIndex) {
            const dx = enemy.pos.x - bullet.pos.x;
            const dy = enemy.pos.y - bullet.pos.y;
            const distSq = dx * dx + dy * dy;
            const combinedRadius = enemy.radius + bullet.radius;
            if (distSq < combinedRadius * combinedRadius) {
                return { enemy, index: i, pos: bullet.pos.clone() };
            }
        }
    }
    return null;
}
