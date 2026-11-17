import { MaterialSymbols_400Regular_Filled } from '@expo-google-fonts/material-symbols/400Regular_Filled';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

type Names = { ios: string; material: string };

/** App icon names → SF Symbols on iOS, Material Symbols on Android and the web. */
const ICONS: Record<string, Names> = {
  people: { ios: 'person.3.fill', material: 'groups' },
  hiking: { ios: 'figure.hiking', material: 'hiking' },
  binoculars: { ios: 'binoculars.fill', material: 'travel_explore' },
  magnifier: { ios: 'magnifyingglass', material: 'search' },
  sparkleMagnifier: { ios: 'sparkle.magnifyingglass', material: 'manage_search' },
  flag: { ios: 'flag.fill', material: 'flag' },
  grid: { ios: 'square.grid.2x2.fill', material: 'grid_view' },
  keyboard: { ios: 'keyboard.fill', material: 'keyboard' },
  map: { ios: 'map.fill', material: 'map' },
  checkeredFlag: { ios: 'flag.checkered', material: 'sports_score' },
  seal: { ios: 'checkmark.seal.fill', material: 'verified' },
  flame: { ios: 'flame.fill', material: 'local_fire_department' },
  crown: { ios: 'crown.fill', material: 'workspace_premium' },
  calendar: { ios: 'calendar', material: 'calendar_month' },
  globe: { ios: 'globe.europe.africa.fill', material: 'public' },
  books: { ios: 'books.vertical.fill', material: 'menu_book' },
  eye: { ios: 'eye.fill', material: 'visibility' },
  star: { ios: 'star', material: 'star' },
  starFilled: { ios: 'star.fill', material: 'star' },
  sparkles: { ios: 'sparkles', material: 'auto_awesome' },
  stack: { ios: 'square.stack.3d.up.fill', material: 'layers' },
  bolt: { ios: 'bolt.fill', material: 'bolt' },
  pin: { ios: 'mappin.and.ellipse', material: 'location_on' },
  cards: { ios: 'rectangle.on.rectangle.angled', material: 'style' },
  diamond: { ios: 'diamond.fill', material: 'diamond' },
  glasses: { ios: 'eyeglasses', material: 'eyeglasses' },
  lock: { ios: 'lock.fill', material: 'lock' },
  lockOpen: { ios: 'lock.open.fill', material: 'lock_open' },
  checkmarkCircle: { ios: 'checkmark.circle.fill', material: 'check_circle' },
  checkmarkCircleOutline: { ios: 'checkmark.circle', material: 'check_circle' },
  xmarkCircle: { ios: 'xmark.circle.fill', material: 'cancel' },
  xmark: { ios: 'xmark', material: 'close' },
  chevronRight: { ios: 'chevron.right', material: 'chevron_right' },
  gift: { ios: 'gift.fill', material: 'redeem' },
  share: { ios: 'square.and.arrow.up', material: 'ios_share' },
  ellipsis: { ios: 'ellipsis.circle', material: 'more_horiz' },
  info: { ios: 'info.circle', material: 'info' },
  lightbulb: { ios: 'lightbulb', material: 'lightbulb' },
  timer: { ios: 'timer', material: 'timer' },
  sun: { ios: 'sun.max.fill', material: 'light_mode' },
  plus: { ios: 'plus', material: 'add' },
  plusCircle: { ios: 'plus.circle', material: 'add_circle_outline' },
  minus: { ios: 'minus', material: 'remove' },
  reset: { ios: 'arrow.counterclockwise', material: 'restart_alt' },
  person: { ios: 'person.crop.circle', material: 'person' },
  gear: { ios: 'gearshape.fill', material: 'settings' },
  bell: { ios: 'bell.fill', material: 'notifications' },
  trash: { ios: 'trash', material: 'delete' },
  history: { ios: 'clock.arrow.circlepath', material: 'history' },
  trophy: { ios: 'trophy.fill', material: 'emoji_events' },
  camera: { ios: 'camera.fill', material: 'photo_camera' },
  photo: { ios: 'photo.on.rectangle', material: 'image' },
  locker: { ios: 'archivebox.fill', material: 'inventory_2' },
  location: { ios: 'location.fill', material: 'location_on' },
  question: { ios: 'questionmark', material: 'question_mark' },
  viewfinder: { ios: 'viewfinder', material: 'center_focus_weak' },
  flash: { ios: 'bolt.fill', material: 'flash_on' },
  flashOff: { ios: 'bolt.slash.fill', material: 'flash_off' },
  checkmark: { ios: 'checkmark', material: 'check' },
  shelf: { ios: 'heart.fill', material: 'favorite' },
  back: { ios: 'chevron.left', material: 'arrow_back' },
  chevronDown: { ios: 'chevron.down', material: 'expand_more' },
  chevronUp: { ios: 'chevron.up', material: 'expand_less' },
  learn: { ios: 'book.fill', material: 'school' },
  book: { ios: 'book', material: 'menu_book' },
  heart: { ios: 'heart', material: 'favorite_border' },
  heartFill: { ios: 'heart.fill', material: 'favorite' },
  flagOutline: { ios: 'flag', material: 'outlined_flag' },
  globeOutline: { ios: 'globe', material: 'public' },
  sliders: { ios: 'slider.horizontal.3', material: 'tune' },
  waves: { ios: 'water.waves', material: 'waves' },
  hourglass: { ios: 'hourglass', material: 'hourglass_empty' },
  peopleOutline: { ios: 'person.2', material: 'group' },
  buildings: { ios: 'building.2', material: 'location_city' },
  office: { ios: 'building', material: 'apartment' },
  columns: { ios: 'building.columns', material: 'account_balance' },
  crownOutline: { ios: 'crown', material: 'workspace_premium' },
  palette: { ios: 'paintpalette', material: 'palette' },
  check: { ios: 'checkmark', material: 'check' },
  play: { ios: 'play.fill', material: 'play_arrow' },
  puzzle: { ios: 'puzzlepiece.fill', material: 'extension' },
  personOutline: { ios: 'person', material: 'person_outline' },
  // Catalog section symbols (SF Symbol names from tools/catalog.json).
  'globe.europe.africa.fill': { ios: 'globe.europe.africa.fill', material: 'public' },
  'globe.americas.fill': { ios: 'globe.americas.fill', material: 'public' },
  'globe.asia.australia.fill': { ios: 'globe.asia.australia.fill', material: 'public' },
  'map.circle.fill': { ios: 'map.circle.fill', material: 'map' },
  'building.columns.fill': { ios: 'building.columns.fill', material: 'account_balance' },
  'crown.fill': { ios: 'crown.fill', material: 'military_tech' },
  'flag.2.crossed.fill': { ios: 'flag.2.crossed.fill', material: 'flag_circle' },
  'person.3.fill': { ios: 'person.3.fill', material: 'groups' },
  'square.grid.3x3.fill': { ios: 'square.grid.3x3.fill', material: 'grid_on' },
};

/**
 * Material Symbols come as one font per style. expo-symbols draws the outlined one, so on
 * Android and the web an icon that's filled on iOS (heart.fill, star.fill…) uses the filled
 * font, keeping pairs like ♥/♡ and ★/☆ apart.
 */
const FILLED_WEIGHT = { name: 'MaterialSymbols_400Regular_Filled', font: MaterialSymbols_400Regular_Filled };
const isFilled = (icon: Names) => /(^|\.)fill(\.|$)/.test(icon.ios);

export function Icon({ name, size = 20, color, style }: {
  name: string;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  const icon = ICONS[name] ?? ICONS.flag;
  return (
    <SymbolView
      name={{ ios: icon.ios as never, android: icon.material as never, web: icon.material as never } satisfies SymbolViewProps['name']}
      weight={isFilled(icon) ? ({ android: FILLED_WEIGHT } as SymbolViewProps['weight']) : undefined}
      size={size}
      tintColor={color}
      style={style}
    />
  );
}
