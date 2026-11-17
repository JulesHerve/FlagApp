'use no memo';
import { FlexWidget, IconWidget, TextWidget } from 'react-native-android-widget';

import type { StreakWidgetData } from './data';
import { OR, SABLE, SYMBOL_FONT, Symbols, WidgetFonts, type HexColor } from './theme';

/**
 * Daily Streak for the Android home screen, after the iPhone widget: your streak on the app's
 * yellow, whether you've practised today and, in the wide size, the last seven days and the
 * next streak goal. Tapping opens the app.
 * (Widgets are built by calling these functions directly: no fragments or `false` children.)
 */
export function DailyStreakWidget({ data, width }: { data: StreakWidgetData; width: number }) {
  const wide = width >= 250;
  if (!data.started) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...frame, justifyContent: 'space-between' }}>
        <FlameBadge />
        <TextWidget text="Open Flag Hunter to start your streak." maxLines={3} style={label(13)} />
      </FlexWidget>
    );
  }
  const number = (
    <TextWidget key="number" text={String(data.current)} style={{ fontSize: wide ? 60 : 54, fontFamily: WidgetFonts.heavy, color: SABLE }} />
  );
  if (!wide) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...frame, justifyContent: 'space-between' }}>
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <FlameBadge />
          <StreakTag text={data.practisedToday ? 'DONE' : 'NOT YET'} filled={data.practisedToday} />
        </FlexWidget>
        <FlexWidget>
          {number}
          <TextWidget text="Day streak" style={label(13)} />
        </FlexWidget>
      </FlexWidget>
    );
  }
  const done = data.week.filter(Boolean).length;
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...frame, flexDirection: 'row' }}>
      <FlexWidget style={{ flex: 1, height: 'match_parent', justifyContent: 'space-between' }}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 8 }}>
          <FlameBadge />
          <TextWidget text="Day streak" style={label(13)} />
        </FlexWidget>
        {number}
      </FlexWidget>
      <FlexWidget style={{ width: 160, height: 'match_parent', marginLeft: 12, justifyContent: 'space-between' }}>
        {[
          <FlexWidget key="head" style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
            <TextWidget text="Last 7 days" style={label(12)} />
            <TextWidget text={`${done}/7`} style={{ ...label(12), fontFamily: WidgetFonts.heavy }} />
          </FlexWidget>,
          <WeekDots key="week" data={data} />,
          ...(data.nextGoal ? [<TextWidget key="goal" text={data.nextGoal} maxLines={1} truncate="END" style={label(12)} />] : []),
          <StreakTag key="tag" text={data.practisedToday ? 'PRACTISED TODAY' : 'PRACTISE TODAY'} filled={data.practisedToday} />,
        ]}
      </FlexWidget>
    </FlexWidget>
  );
}

/** The flame in a Sable circle. */
function FlameBadge() {
  return (
    <FlexWidget style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: SABLE, justifyContent: 'center', alignItems: 'center' }}>
      <IconWidget icon={Symbols.flame} font={SYMBOL_FONT} size={17} style={{ color: OR }} />
    </FlexWidget>
  );
}

/** "DONE" on Sable once you've practised today, "NOT YET" on white until then. */
function StreakTag({ text, filled }: { text: string; filled: boolean }) {
  return (
    <FlexWidget style={{ backgroundColor: filled ? SABLE : '#FFFFFF', borderRadius: 3, paddingHorizontal: 7, paddingVertical: 3 }}>
      <TextWidget text={text} style={{ fontSize: 10, fontFamily: WidgetFonts.heavy, color: filled ? '#FFFFFF' : SABLE, letterSpacing: 0.08 }} />
    </FlexWidget>
  );
}

function WeekDots({ data }: { data: StreakWidgetData }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', flexGap: 6 }}>
      {data.week.map((practised, i) => {
        const today = i === 6;
        return (
          <FlexWidget key={i} style={{ alignItems: 'center', flexGap: 2 }}>
            <FlexWidget
              style={{
                width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center',
                backgroundColor: practised ? SABLE : (`${OR}00` as HexColor),
                borderWidth: today ? 2 : practised ? 0 : 1.5,
                borderColor: (today ? SABLE : `${SABLE}99`) as HexColor,
              }}>
              <IconWidget icon={practised ? Symbols.check : ' '} font={SYMBOL_FONT} size={11} style={{ color: '#FFFFFF' }} />
            </FlexWidget>
            <TextWidget text={data.weekLetters[i]} style={{ fontSize: 9, fontFamily: today ? WidgetFonts.heavy : WidgetFonts.semibold, color: SABLE }} />
          </FlexWidget>
        );
      })}
    </FlexWidget>
  );
}

const frame = {
  width: 'match_parent' as const,
  height: 'match_parent' as const,
  padding: 16,
  borderRadius: 22,
  backgroundColor: OR as HexColor,
};

const label = (fontSize: number) => ({ fontSize, fontFamily: WidgetFonts.semibold, color: SABLE as HexColor });
