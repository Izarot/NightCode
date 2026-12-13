export const Storage = {
  getHighScore() { return parseInt(localStorage.getItem('chromaHighScore') || '0', 10); },
  setHighScore(score) { localStorage.setItem('chromaHighScore', score.toString()); },
  getUnlockedColors() { return JSON.parse(localStorage.getItem('chromaColors') || '[]'); },
  unlockColor(index) { const arr = this.getUnlockedColors(); if (!arr.includes(index)) { arr.push(index); localStorage.setItem('chromaColors', JSON.stringify(arr)); } }
};