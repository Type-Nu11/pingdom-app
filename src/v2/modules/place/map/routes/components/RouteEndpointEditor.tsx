import { TranslationAttributionGroup, TranslationAttributionNotice } from '../../../../../shared/translation/TranslationAttributionGroup';
import TranslatedPlaceName from '../../../../../shared/translation/TranslatedPlaceName';
import Skeleton from '../../../../../shared/components/Skeleton';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from 'styled-components/native';
import { Text, TextInput } from '../../../../../shared/components/Typography';
import { useBookmarkedPlaces, usePlaceAutocomplete } from '../../../exploration';
import { toAutocompleteResults, toMarkerCategory } from '../../selection/model/mapDiscovery';
import { useRecentSearchStore } from '../../../search/store/recentSearchStore';
import { getRecentSearchOwnerKey, type RecentSearchOwner } from '../../../search/services/recentSearchStorage';
import GlassSurface from '../../presentation/components/GlassSurface';
import type { RouteDestination } from '../model/routeUi';
import { hasRouteDestinationCoordinates } from '../model/routeUi';
import type { EndpointRole } from './RouteEndpointRows';
import RouteHeader from './RouteHeader';
import RecentReservationPlaces from './RecentReservationPlaces';
import { formatDistance } from '../../../../../shared/i18n/formatters';
import OriginIcon from '../assets/origin.svg';
import DestinationIcon from '../assets/edit_destination.svg';
import StarIcon from '../assets/saved_star.svg';

type Props = {
  role: EndpointRole; origin: RouteDestination | null; destination: RouteDestination | null;
  bottomInset: number; maxHeight: number; recentSearchOwner?: RecentSearchOwner;
  onRole: (role: EndpointRole) => void; onClose: () => void; onShare: () => void;
  onSelect: (point: RouteDestination | null) => void; onMap: () => void; onRefreshLocation: () => void;
  onSelectDestination: (point: RouteDestination) => void;
};

/** Figma 8892:11110. Saved places and reservations use the signed-in account. */
export default function RouteEndpointEditor(props: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [showAll, setShowAll] = useState(false);
  const saved = useBookmarkedPlaces();
  const recent = useRecentSearchStore();
  const ownerKey = props.recentSearchOwner ? getRecentSearchOwnerKey(props.recentSearchOwner) : undefined;
  useEffect(() => {
    if (props.recentSearchOwner) void useRecentSearchStore.getState().activateOwner(props.recentSearchOwner);
  }, [ownerKey]);
  useEffect(() => { setQuery(''); setKeyword(''); }, [props.role]);
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const search = usePlaceAutocomplete({ keyword, limit: 20 }, { enabled: keyword.length > 0 });
  const results = keyword === query.trim() ? toAutocompleteResults(search.data) : [];
  const ink = theme.colors.textStrong, muted = theme.colors.textSecondary;
  const raised = theme.colorScheme === 'dark' ? 'rgba(52,52,58,0.70)' : 'rgba(255,255,255,0.56)';
  const select = (point: RouteDestination | null) => {
    if (point && !hasRouteDestinationCoordinates(point)) return;
    if (point && props.recentSearchOwner) void recent.recordSearch({ query: point.name, address: point.address ?? undefined, category: point.category === 'game' ? 'etc' : point.category ?? 'etc' }, props.recentSearchOwner);
    Keyboard.dismiss(); props.onSelect(point);
  };
  function button(label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 16, backgroundColor: theme.colors.surfaceMuted }}>
      <Text style={{ fontSize: 14, fontWeight: '500', color: muted }}>{label}</Text>
    </Pressable>;
  }
  const savedPlaces = saved.places.filter(hasRouteDestinationCoordinates);
  const savedCard = (p: typeof savedPlaces[number], fill = false) => (
    <TranslatedPlaceName key={p.id} placeId={p.id} name={p.name}>{(name, actions) => (
      <Pressable {...actions} accessibilityRole="button" accessibilityLabel={name}
        testID={`route-saved-place-${p.id}`}
        onPress={() => select({ placeId: p.id, name: p.name, address: p.address, latitude: p.latitude, longitude: p.longitude, category: toMarkerCategory(p.category) })}
        style={{ width: fill ? undefined : 150, flex: fill ? 1 : undefined, minWidth: 0, minHeight: 112,
          padding: 12, borderRadius: 12, gap: 6, backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1, borderColor: theme.colors.border, boxShadow: `0px 4px 12px 0px ${theme.colors.shadowFloat}` }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: theme.colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}><StarIcon /></View>
          {typeof p.distanceMeters === 'number' && Number.isFinite(p.distanceMeters) && p.distanceMeters >= 0 && <Text numberOfLines={1} style={{ flexShrink: 1, color: theme.colors.labelAssistive, fontSize: 12 }}>{formatDistance(p.distanceMeters, i18n.resolvedLanguage ?? 'en')}</Text>}
        </View>
        <Text numberOfLines={1} style={{ color: ink, fontSize: 16, fontWeight: '500' }}>{name}</Text>
        {p.category ? <Text numberOfLines={1} style={{ color: muted, fontSize: 12 }}>{t(`map.categories.${toMarkerCategory(p.category)}`)}</Text>
          : <TranslatedPlaceName placeId={p.id} field="ADDRESS" name={p.address ?? ''}>{address => (
            <Text numberOfLines={1} style={{ color: muted, fontSize: 12 }}>{address}</Text>
          )}</TranslatedPlaceName>}
      </Pressable>
    )}</TranslatedPlaceName>
  );
  return <TranslationAttributionGroup><View testID="route-endpoint-editor" style={{ position: 'absolute', left: 8, right: 8, bottom: Math.max(8, props.bottomInset), height: Math.min(558, props.maxHeight), boxShadow: theme.liquidGlass.sheet.shadow }}>
    <GlassSurface material={Platform.OS === 'ios' ? 'frosted' : 'liquid'} backdropBlurEnabled={Platform.OS !== 'ios'}
      tintColor={Platform.OS === 'ios' ? theme.colors.backgroundAssistive : theme.liquidGlass.sheet.tint} androidTintColor={theme.liquidGlass.sheet.tint}
      style={{ flex: 1, borderTopLeftRadius: 36, borderTopRightRadius: 36, borderBottomLeftRadius: 48, borderBottomRightRadius: 48, overflow: 'hidden', borderWidth: 1, borderColor: theme.liquidGlass.sheet.rim }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" bounces={false}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 16, paddingHorizontal: 16, gap: 12 }}>
        <View accessible={false} style={{ width: 56, height: 5, borderRadius: 7, backgroundColor: theme.colors.secondaryNormal, alignSelf: 'center' }} />
        <RouteHeader editing onShare={props.onShare} onClose={() => { Keyboard.dismiss(); props.onClose(); }} />
        <TranslationAttributionNotice />
        <View style={{ borderRadius: 20, backgroundColor: raised }}>
          {(['origin', 'destination'] as const).map(role => {
            const point = role === 'origin' ? props.origin : props.destination;
            return role === props.role ? <View key={role} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10, backgroundColor: theme.colors.background, borderColor: theme.colors.selectedBorder, borderWidth: 1.5, borderRadius: 16 }}>
              {role === 'origin' ? <View style={{ width: 28, alignItems: 'center' }}><OriginIcon /></View> : <DestinationIcon />}
              <View style={{ flex: 1, paddingVertical: 5 }}>
                <Text style={{ color: muted, fontSize: 12, fontWeight: '500' }}>{t(`routes.${role}`)}</Text>
                <TextInput testID="route-endpoint-search" accessibilityLabel={t('routes.editor.search')} placeholder={t('routes.editor.search')}
                  placeholderTextColor={muted} selectionColor={theme.colors.primary} value={query} onChangeText={setQuery}
                  autoCorrect={false} returnKeyType="search" onSubmitEditing={() => setKeyword(query.trim())}
                  style={{ color: ink, fontSize: 16, fontWeight: '500', padding: 0, minHeight: 24 }} />
              </View>
            </View> : <Pressable key={role} accessibilityRole="button" accessibilityLabel={t('routes.editor.editEndpoint', { role: t(`routes.${role}`), name: point?.name ?? t(role === 'origin' ? 'routes.setOrigin' : 'routes.setDestination') })}
              onPress={() => props.onRole(role)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 12 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>{role === 'origin' ? <OriginIcon /> : <DestinationIcon />}</View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text numberOfLines={1} style={{ color: ink, fontSize: 16, fontWeight: '500' }}>{point?.name ?? t(role === 'origin' ? 'routes.setOrigin' : 'routes.setDestination')}</Text>
                <TranslatedPlaceName placeId={point?.placeId} field="ADDRESS" name={point?.address ?? ''}>
                  {address => <Text numberOfLines={1} style={{ color: muted, fontSize: 12 }}>{address || t(`routes.${role}`)}</Text>}
                </TranslatedPlaceName></View>
            </Pressable>;
          })}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {button(t('routes.currentLocation'), () => { if (props.origin?.isCurrentLocation || props.destination?.isCurrentLocation) select(null); else { props.onRefreshLocation(); select(null); } })}
          {button(t('routes.editor.map'), () => { Keyboard.dismiss(); props.onMap(); })}
        </View>
        {query.trim() ? <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={{ color: ink, fontSize: 18, fontWeight: '700' }}>{t('routes.editor.results')}</Text>
          {query.trim() !== keyword || search.isLoading ? <Skeleton accessibilityLabel={t('routes.editor.loading')} />
            : search.isError ? <View>{button(t('routes.editor.retry'), () => { void search.refetch(); })}<Text style={{ color: muted }}>{t('routes.editor.searchFailed')}</Text></View>
              : !results.length ? <Text style={{ color: muted }}>{t('routes.editor.emptySearch')}</Text>
                : results.map(p => (
                  <TranslatedPlaceName key={p.id} placeId={p.id} name={p.name}>{(name, actions) => (
                    <Pressable {...actions} accessibilityRole="button"
                      onPress={() => select({ placeId: p.id, name: p.name, address: p.address, latitude: p.coordinate.lat, longitude: p.coordinate.lng, category: toMarkerCategory(p.category) })}
                      style={{ minHeight: 60, paddingVertical: 12, borderBottomWidth: 1, borderColor: theme.colors.border }}>
                      <Text numberOfLines={1} style={{ color: ink, fontSize: 16, fontWeight: '500' }}>{name}</Text>
                      <TranslatedPlaceName placeId={p.id} field="ADDRESS" name={p.address ?? ""}>
                        {address => <Text numberOfLines={1} style={{ color: muted, fontSize: 12 }}>{address}</Text>}
                      </TranslatedPlaceName>
                    </Pressable>
                  )}</TranslatedPlaceName>
                ))}
        </View> : <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ color: ink, fontSize: 18, fontWeight: '700' }}>{t('routes.editor.saved')}</Text>
            <Pressable accessibilityRole="button" onPress={() => { setShowAll(true); if (saved.hasNextPage && !saved.isFetchingNextPage) void saved.fetchNextPage(); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: muted, fontSize: 12 }}>{t('routes.editor.all')}</Text></Pressable>
          </View>
          {saved.isLoading ? <Skeleton count={2} accessibilityLabel={t('routes.editor.loading')} /> : saved.isError ? button(t('routes.editor.retrySaved'), () => { void saved.refetch(); }) : !savedPlaces.length ? <Text style={{ color: muted }}>{t('routes.editor.emptySaved')}</Text> :
            showAll ? <View style={{ gap: 12, paddingVertical: 10 }} testID="route-saved-place-grid">
              {Array.from({ length: Math.ceil(savedPlaces.length / 2) }, (_, index) => <View key={index} style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
                {savedPlaces.slice(index * 2, index * 2 + 2).map(p => savedCard(p, true))}
                {index * 2 + 1 >= savedPlaces.length ? <View style={{ flex: 1 }} /> : null}
              </View>)}
              {saved.hasNextPage && button(t('routes.editor.more'), () => { if (!saved.isFetchingNextPage) void saved.fetchNextPage(); })}
            </View> : <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -8 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 8, paddingVertical: 10 }} testID="route-saved-place-rail">
              {savedPlaces.map(p => savedCard(p))}
            </ScrollView>}
          <RecentReservationPlaces owner={props.recentSearchOwner} onSelect={point => { Keyboard.dismiss(); props.onSelectDestination(point); }} />
        </>}
      </ScrollView>
    </GlassSurface>
  </View></TranslationAttributionGroup>;
}
