// Choices shown when making or editing a category

export const CATEGORY_COLORS = [
    '#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981', '#14B8A6',
    '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#64748B',
];

export const CATEGORY_ICONS = [
    'pricetag', 'cart', 'basket', 'bag-handle', 'fast-food', 'restaurant', 'cafe', 'pizza', 'ice-cream', 'wine', 'beer', 'nutrition',
    'car', 'bus', 'train', 'bicycle', 'airplane', 'boat', 'speedometer', 'map', 'bed', 'home', 'key', 'bulb',
    'water', 'flash', 'wifi', 'phone-portrait', 'call', 'tv', 'laptop', 'hardware-chip', 'print', 'receipt', 'card', 'wallet',
    'cash', 'trending-up', 'business', 'briefcase', 'construct', 'build', 'hammer', 'color-palette', 'medkit', 'fitness', 'heart', 'barbell',
    'school', 'book', 'library', 'pencil', 'musical-notes', 'film', 'camera', 'game-controller', 'ticket', 'football', 'trophy', 'gift',
    'shirt', 'cut', 'glasses', 'watch', 'diamond', 'flower', 'leaf', 'paw', 'people', 'person', 'happy', 'globe',
];

export const randomColor = () => CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)];

export const UNGROUPED = 'Other';

// [{ title, items }] with groups in name order and everything without a group at the end
export function byGroup<T extends { group?: string }>(items: T[]): { title: string; items: T[] }[] {
    const groups = new Map<string, T[]>();
    items.forEach((item) => {
        const title = item.group?.trim() || UNGROUPED;
        groups.set(title, [...(groups.get(title) || []), item]);
    });
    return [...groups]
        .map(([title, list]) => ({ title, items: list }))
        .sort((a, b) => Number(a.title === UNGROUPED) - Number(b.title === UNGROUPED) || a.title.localeCompare(b.title));
}
