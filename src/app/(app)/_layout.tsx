import { Redirect, Tabs, router, usePathname, useIsFocused } from 'expo-router';
import { ColorValue, Image, Platform, ScrollView, useWindowDimensions, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { AppIcon, AppIconName } from '@/components/AppIcon';
import { Avatar, Loading } from '@/components/ui';

const tabIcon = (name: AppIconName) => {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) { const { themeColors } = useApp(); return <View style={{ width: 42, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: focused ? themeColors.primarySoft : 'transparent' }}><AppIcon name={name} color={String(color)} size={focused ? 24 : 23} strokeWidth={focused ? 2.35 : 2} /></View>; }
  return TabIcon;
};

function GroupTitle({ name, colors }: { name: string; colors: ReturnType<typeof useApp>['themeColors'] }) {
  const isFocused = useIsFocused(); if (!isFocused) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Aktiivne grupp ${name}. Ava grupi valik.`} onPress={() => router.push('/(app)/settings' as never)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><View style={{ maxWidth: 230, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Image accessible={false} source={require('../../../assets/images/saarly-ship-icon.png')} style={{ width: 30, height: 30, borderRadius: 8 }} /><Text numberOfLines={1} style={{ flexShrink: 1, color: colors.ink, fontSize: 16, fontWeight: '700' }}>{name}</Text><AppIcon name="chevron-down" color={colors.muted} size={16} strokeWidth={2} /></View></Pressable>;
}

function SettingsButton() {
  const app = useApp(); const isFocused = useIsFocused(); if (!isFocused) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel="Ava kasutajad ja seaded" onPress={() => router.push('/(app)/settings' as never)} style={{ marginRight: 18 }}><Avatar name={app.currentUser!.display_name} color={app.currentUser!.avatar_color} /></Pressable>;
}

const destinations: [string, string, AppIconName][] = [
  ['lists', 'Pealeht', 'home'], ['assigned', 'Minu asjad', 'bag'], ['floating', 'Jooksev list', 'list'],
  ['notes', 'Märkmed', 'notes'], ['notifications', 'Teavitused', 'bell'],
  ['settlements', 'Arveldused', 'euro'], ['bar-ledger', 'Baarivihik', 'notes'],
  ['archived', 'Arhiiv', 'archive'], ['statistics', 'Statistika', 'chart'],
  ['trash', 'Prügikast', 'trash'], ['settings', 'Seaded', 'settings'],
];

function Sidebar({ unread }: { unread: number }) {
  const app = useApp();
  const colors = app.themeColors;
  const path = usePathname();
  return <View style={{ width: 220, paddingVertical: 24, paddingHorizontal: 16, backgroundColor: colors.surface, borderRightWidth: 1, borderColor: colors.border }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginBottom: 22 }}>
      <Image source={require('../../../assets/images/saarly-ship-icon.png')} style={{ width: 38, height: 38, borderRadius: 10 }} />
      <Text style={{ color: colors.ink, fontSize: 29, fontWeight: '800', letterSpacing: -1.7 }}>Saarly</Text>
    </View>
    <ScrollView style={{ flex: 1 }}>{destinations.map(([route, label, icon], index) => {
      const active = path === '/' + route;
      return <View key={route} style={index === 5 ? { borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, marginTop: 12 } : undefined}>
        <Pressable accessibilityRole="link" accessibilityState={{ selected: active }} onPress={() => router.navigate(('/(app)/' + route) as never)}
          style={{ flexDirection: 'row', gap: 12, padding: 12, alignItems: 'center', borderRadius: 10, backgroundColor: active ? colors.primarySoft : 'transparent' }}>
          <AppIcon name={icon} color={active ? colors.primaryDark : colors.muted} />
          <Text style={{ flex: 1, color: active ? colors.ink : colors.muted, fontWeight: active ? '700' : '600' }}>{label}</Text>
          {route === 'notifications' && unread > 0 && <Text style={{ color: colors.primaryDark }}>{unread}</Text>}
        </Pressable>
      </View>;
    })}</ScrollView>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 16, borderTopWidth: 1, borderColor: colors.border }}>
      <Avatar name={app.currentUser!.display_name} color={app.currentUser!.avatar_color} />
      <Text numberOfLines={2} style={{ color: colors.ink, flex: 1, fontWeight: '700' }}>{app.currentUser!.display_name}</Text>
    </View>
  </View>;
}

export default function AppLayout() {
  const app = useApp();
  const desktop = useWindowDimensions().width > 760;
  const { bottom } = useSafeAreaInsets();
  const tabBottomSpace = Platform.OS === 'web' ? Math.max(bottom, 20) : Math.max(bottom, 12);
  if (!app.ready) return <Loading />;
  if (!app.currentUser || !app.isMember) return <Redirect href="/" />;
  const unread = app.state.notifications.filter((value) => value.user_id === app.currentUser?.id && !value.read_at).length;
  const colors = app.themeColors;
  const groupName = app.state.groups[0]?.name ?? 'Vali grupp';
  return <View style={{ flex: 1, flexDirection: 'row' }}>{desktop && <Sidebar unread={unread} />}<View style={{ flex: 1, minWidth: 0 }}><Tabs screenOptions={{ headerShown: true, headerStyle: { backgroundColor: colors.surface }, headerShadowVisible: false, headerTitle: () => <GroupTitle name={groupName} colors={colors} />, headerRight: () => <SettingsButton />, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.tabInactive, tabBarStyle: { display: desktop ? 'none' : 'flex', height: 70 + tabBottomSpace, paddingTop: 8, paddingBottom: tabBottomSpace, backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, boxShadow: '0 -1px 2px rgba(20, 35, 28, .035)' }, tabBarItemStyle: { paddingTop: 2 }, tabBarIconStyle: { marginBottom: 1 }, tabBarLabelStyle: { fontSize: 11.5, lineHeight: 15, fontWeight: '600' } }}>
    <Tabs.Screen name="lists" options={{ title: 'Pealeht', tabBarIcon: tabIcon('home') }} />
    <Tabs.Screen name="assigned" options={{ title: 'Minu asjad', tabBarIcon: tabIcon('bag') }} />
    <Tabs.Screen name="floating" options={{ title: 'Jooksev list', tabBarIcon: tabIcon('list') }} />
    <Tabs.Screen name="notes" options={{ title: 'Märkmed', tabBarIcon: tabIcon('notes') }} />
    <Tabs.Screen name="notifications" options={{ title: 'Teavitused', tabBarIcon: tabIcon('bell'), tabBarBadge: unread || undefined, tabBarBadgeStyle: { backgroundColor: colors.danger, color: '#FFFFFF', fontWeight: '800', fontSize: 11 } }} />
    <Tabs.Screen name="list/[id]" options={{ href: null }} />
    <Tabs.Screen name="settings" options={{ href: null }} />
    <Tabs.Screen name="archived" options={{ href: null }} />
    <Tabs.Screen name="settlements" options={{ href: null, title: 'Arveldused' }} />
    <Tabs.Screen name="bar-ledger" options={{ href: null, title: 'Baarivihik' }} />
    <Tabs.Screen name="trash" options={{ href: null, title: 'Prügikast' }} />
    <Tabs.Screen name="statistics" options={{ href: null, title: 'Statistika' }} />
  </Tabs></View></View>;
}
