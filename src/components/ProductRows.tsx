import { Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { Item } from '@/types/domain';
import { categoryNameForItem, normalizeCategoryName } from '@/data/itemCategories';
import { ItemCard } from './ItemCard';

export function ProductRows({ items, grouped, selectedIds, onToggle }: {
  items: Item[];
  grouped: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}) {
  const { state, themeColors: colors } = useApp();
  const groups: { name: string; key: string; items: Item[] }[] = [];
  for (const item of items) {
    const name = grouped ? categoryNameForItem(state, item) : '';
    const key = normalizeCategoryName(name);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(item);
    else groups.push({ name, key, items: [item] });
  }
  return <View style={{ gap: 18 }}>{groups.map(group => <View key={group.items[0].id} style={{ gap: 8 }}>
    {grouped && <Text accessibilityRole="header" style={{ color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -.7 }}>{group.name}</Text>}
    <View style={{ borderColor: colors.border, borderWidth: 1, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.surface }}>
      {group.items.map(item => <ItemCard key={item.id} item={item} listRow showCategory={!grouped}
        selection={onToggle ? { selected: selectedIds.includes(item.id), onToggle: () => onToggle(item.id) } : undefined} />)}
    </View>
  </View>)}</View>;
}
