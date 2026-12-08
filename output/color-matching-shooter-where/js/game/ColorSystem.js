export const COLORS = ['#ff3333', '#3399ff', '#33ff33', '#ffff33'];
export const COLOR_NAMES = ['RED', 'BLUE', 'GREEN', 'YELLOW'];
export function getColor(index) { return COLORS[index % 4]; }
export function getName(index) { return COLOR_NAMES[index % 4]; }