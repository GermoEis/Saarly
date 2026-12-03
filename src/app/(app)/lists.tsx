import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, useWindowDimensions, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { ThemeColors } from '@/theme';
import { AppIcon, AppIconName } from '@/components/AppIcon';
import { Button, Card, Page } from '@/components/ui';
import { formatEuros, settlementVisibleTo } from '@/data/settlements';
import { barEntryRemaining, barEntryVisibleTo, formatBarEuros } from '@/data/barLedger';
import { Item } from '@/types/domain';
import Svg, { Path } from 'react-native-svg';
import { departureTime } from '@/data/departures';
import { visibleShipLoads } from '@/data/shipLoads';

export default function ListsScreen() {
  const app = useApp(); const styles = makeStyles(app.themeColors);
  const [openedLoad, setOpenedLoad] = useState<string | null>(null);
  const settlements = app.state.settlements.filter((value) => app.currentUser && settlementVisibleTo(value, app.currentUser.id) && ['open', 'marked_paid'].includes(value.status));
  const iOwe = settlements.filter((value) => value.debtor_id === app.currentUser?.id).reduce((sum, value) => sum + Number(value.amount), 0);
  const owedToMe = settlements.filter((value) => value.creditor_id === app.currentUser?.id).reduce((sum, value) => sum + Number(value.amount), 0);
  const barEntries = app.state.barLedgerEntries.filter((entry) => app.currentUser && entry.status === 'open' && barEntryVisibleTo(app.state, entry, app.currentUser.id));
  const barTotal = barEntries.reduce((sum, entry) => sum + barEntryRemaining(app.state, entry), 0);
  const shipLoads = useMemo(() => visibleShipLoads(app.state.deliveries, app.state.deliveryItems, app.state.items), [app.state.deliveries, app.state.deliveryItems, app.state.items]);
  const selected = shipLoads.find((load) => load.key === openedLoad);
  const removeFromShip = (item: Item) => {
    const execute = () => { void app.removeFromDelivery(item.id); };
    if (Platform.OS === 'web') { if (window.confirm(`Kas eemaldada „${item.name}“ laevalt? Toode liigub tagasi ostetud asjade hulka.`)) execute(); }
    else Alert.alert('Eemalda laevalt?', `„${item.name}“ liigub tagasi ostetud asjade hulka.`, [{ text: 'Loobu', style: 'cancel' }, { text: 'Eemalda', style: 'destructive', onPress: execute }]);
  };
  const width = useWindowDimensions().width;
  const activeListIds = new Set(app.state.lists.filter(list => !list.archived_at && !list.deleted_at).map(list => list.id));
  const activeItems = app.state.items.filter(item => !item.deleted_at && activeListIds.has(item.list_id));
  const free = activeItems.filter(item => !item.assigned_to && item.status === 'unassigned').length;
  const waiting = activeItems.filter(item => item.assigned_to === app.currentUser?.id && ['assigned', 'accepted'].includes(item.status)).length;
  const latest = app.state.notifications.filter(n => n.user_id === app.currentUser?.id).sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,2);
  function tile(route: string, title: string, detail: string, icon: AppIconName, warm = false) {
    return <Pressable accessibilityRole="link" onPress={() => router.push(('/(app)/' + route) as never)} style={[styles.tile, width <= 420 && { flexDirection: 'column', alignItems: 'flex-start' }]}>
      <View style={[styles.tileIcon, warm && { backgroundColor: '#f6e9d8' }]}><AppIcon name={icon} color={warm ? '#77532b' : app.themeColors.primaryDark} /></View>
      <View style={{ flexShrink: 1 }}><Text style={styles.tileTitle}>{title}</Text><Text style={styles.tileDetail}>{detail}</Text></View>
    </Pressable>;
  }
  return <Page title={`Tere, ${app.currentUser?.display_name}!`}>
    {shipLoads.length ? <View style={styles.grid}>{shipLoads.map((load) => {
      const opened = openedLoad === load.key;
      const sailing = load.deliveries[0];
      const places = [...new Set(load.deliveries.map((delivery) => [delivery.port, delivery.handover_place].filter(Boolean).join(' · ')).filter(Boolean))];
      return <Pressable key={load.key} accessibilityRole="button" accessibilityState={{ expanded: opened }} onPress={() => setOpenedLoad(opened ? null : load.key)} style={styles.sailing}>
        <View pointerEvents="none" style={styles.map}><Svg width="100%" height="100%" viewBox="0 0 180 90" preserveAspectRatio="xMidYMid slice"><Path d="M70 -5L65 10L84 18L96 14L109 25L129 19L150 27L181 15V-5Z M12 95L32 76L51 70L64 57L88 66L99 62L126 95Z" fill="#3A6858" /><Path d="M8 55Q46 16 82 42T164 47" stroke="#9FBEA4" strokeDasharray="4 5" fill="none" /></Svg></View>
        <Text style={styles.shipDetail}>Laeval olevad asjad · {load.items.length}</Text>
        <View style={styles.sailingHead}><Text style={styles.shipName}>{load.ship}</Text><Text style={styles.shipTime}>{departureTime(sailing.departure_time)}</Text></View>
        <Text style={styles.shipDetail}>{[sailing.departure_date.split('-').reverse().join('.'), ...places].join(' · ')}</Text>
      </Pressable>;
    })}</View> : <View style={styles.sailing}><Text style={styles.shipDetail}>Laeval olevad asjad · 0</Text><Text style={styles.shipName}>Laeval kaupu ei ole</Text></View>}
    {selected ? <Card style={styles.itemCard}><Text style={styles.name}>{selected.ship}</Text><Text style={styles.desc}>Väljub {selected.departure}</Text>{selected.items.map((item) => <View key={item.id} style={styles.itemRow}><View style={styles.itemCopy}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.itemMeta}>{item.quantity} {item.unit ?? 'tk'}</Text></View>{item.assigned_to === app.currentUser?.id ? <Button label="Eemalda laevalt" variant="danger" onPress={() => removeFromShip(item)} /> : null}</View>)}</Card> : null}
    <Text style={styles.sectionTitle}>Ostunimekirjad</Text>
    <View style={styles.tileRow}>{tile('floating', 'Jooksev list', free + (free === 1 ? ' vaba toode' : ' vaba toodet'), 'list')}{tile('assigned', 'Minu asjad', waiting + ' ostmist ootamas', 'bag', true)}</View>
    <Text style={styles.sectionTitle}>Arvestus</Text>
    <View style={styles.tileRow}>{tile('settlements', 'Arveldused', `Mina võlgnen ${formatEuros(iOwe)} · Mulle ${formatEuros(owedToMe)}`, 'euro')}{tile('bar-ledger', 'Baarivihik', 'Kriipsude jääk ' + formatBarEuros(barTotal), 'notes', true)}</View>
    <Text style={styles.sectionTitle}>Viimased teavitused</Text>
    <Card>{latest.length ? latest.map(n => <Pressable accessibilityRole="link" key={n.id} style={{paddingVertical: 8}} onPress={() => router.push('/(app)/notifications' as never)}><Text style={styles.tileTitle}>{n.title}</Text><Text style={styles.tileDetail}>{n.body}</Text></Pressable>) : <Text style={styles.tileDetail}>Teavitusi pole.</Text>}</Card>
  </Page>;
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  tileRow: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tileIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.primarySoft },
  tileTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  tileDetail: { marginTop: 3, fontSize: 14, color: colors.muted },
  sailing: { backgroundColor: '#124c40', borderRadius: 21, paddingVertical: 13, paddingHorizontal: 16, gap: 3, overflow: 'hidden' },
  map: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '44%', opacity: 0.5 },
  sailingHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  shipName: { flex: 1, fontSize: 28, fontWeight: '700', color: '#FFFFFF' },
  shipTime: { fontSize: 24, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  shipDetail: { fontSize: 14, color: '#E2F1E8' },
  settlementCard: { flexDirection: 'row', alignItems: 'center', gap: 14 }, settlementIcon: { width: 46, height: 46, borderRadius: 10, backgroundColor: colors.subtle, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, sectionHead: { gap: 3, marginTop: 6 }, sectionTitle: { color: colors.ink, fontSize: 22, fontWeight: '700' }, sectionHint: { color: colors.muted, fontSize: 14, lineHeight: 20 }, grid: { gap: 10 }, shipCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, shipCardOpen: { borderColor: colors.accentBorder, backgroundColor: colors.accentSoft, gap: 12 }, shipIcon: { width: 42, height: 42, borderRadius: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, name: { color: colors.ink, fontSize: 19, fontWeight: '700' }, desc: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 3 }, itemCard: { gap: 10 }, itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, gap: 12 }, itemCopy: { flex: 1, gap: 2 }, itemName: { color: colors.ink, fontSize: 16, fontWeight: '600' }, itemMeta: { color: colors.muted, fontSize: 15 } });
