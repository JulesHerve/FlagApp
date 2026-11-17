'use no memo';
import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { FlagWidgetData } from './data';
import { WidgetFonts, type HexColor } from './theme';

/**
 * Flag of the Day for the Android home screen, after the iPhone widget: the flag on its
 * colour field, its depth ladder and its name; the wide size adds its depth score, level and
 * how niche it is. Tapping opens the flag's page in the app.
 */
export function FlagOfTheDayWidget({ data, image, ratio, width, height }: {
  data: FlagWidgetData | null;
  image: number | undefined;
  /** The flag's width ÷ height. */
  ratio: number;
  width: number;
  height: number;
}) {
  if (!data || image == null) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...frame, backgroundColor: '#141312', justifyContent: 'center' }}>
        <TextWidget text="Open Flag Hunter to load today's flag." style={{ ...text(13, WidgetFonts.semibold), color: '#FFFFFF' }} />
      </FlexWidget>
    );
  }
  const colour = data.text as HexColor;
  const wide = width >= 250;
  // The flag fills the space it's given without being cropped.
  const boxWidth = wide ? width * 0.5 - 24 : width - 32;
  const boxHeight = Math.max(40, (wide ? height - 60 : height - 80));
  const flagWidth = Math.round(Math.min(boxWidth, boxHeight * ratio));
  const flagHeight = Math.round(flagWidth / ratio);
  const flag = (
    <ImageWidget
      image={image as never}
      imageWidth={flagWidth}
      imageHeight={flagHeight}
      style={{ borderWidth: 1.5, borderColor: '#FFFFFF' }}
    />
  );
  const name = (
    <TextWidget text={data.name} maxLines={1} truncate="END" style={{ ...text(wide ? 20 : 18, WidgetFonts.heavy), color: colour }} />
  );

  // (Widgets are built by calling these functions directly: no fragments or `false` children.)
  const children = wide
    ? [
      <FlexWidget key="left" style={{ flex: 1, height: 'match_parent', justifyContent: 'space-between' }}>
        {flag}
        {name}
      </FlexWidget>,
      <FlexWidget key="right" style={{ width: 140, height: 'match_parent', marginLeft: 16, justifyContent: 'center', flexGap: 4 }}>
        {[
          <FlexWidget key="head" style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TextWidget text="Depth" style={{ ...text(12, WidgetFonts.semibold), color: colour }} />
            <LevelTag title={data.levelTitle} colour={colour} />
          </FlexWidget>,
          <TextWidget key="depth" text={String(data.depth)} style={{ ...text(50, WidgetFonts.heavy), color: colour }} />,
          <DepthLadder key="ladder" steps={data.ladderSteps} colour={colour} width={140} />,
          ...(data.percentile > 0
            ? [<TextWidget key="pct" text={`More niche than ${data.percentile}%`} maxLines={1} style={{ ...text(11, WidgetFonts.medium), color: colour }} />]
            : []),
        ]}
      </FlexWidget>,
    ]
    : [
      <FlexWidget key="flag" style={{ flex: 1, width: 'match_parent', justifyContent: 'center' }}>{flag}</FlexWidget>,
      <DepthLadder key="ladder" steps={data.ladderSteps} colour={colour} width={width - 32} />,
      <FlexWidget key="gap" style={{ height: 8 }} />,
      name,
    ];

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: data.uri }}
      style={{ ...frame, backgroundColor: data.background as HexColor, flexDirection: wide ? 'row' : 'column' }}>
      {children}
    </FlexWidget>
  );
}

/** Five dashes, filled up to the flag's level. */
function DepthLadder({ steps, colour, width }: { steps: number; colour: HexColor; width: number }) {
  const gap = 4;
  const dash = Math.max(8, Math.floor((width - gap * 4) / 5));
  return (
    <FlexWidget style={{ flexDirection: 'row', flexGap: gap }}>
      {Array.from({ length: 5 }, (_, step) => (
        <FlexWidget
          key={step}
          style={{ width: dash, height: 4, borderRadius: 2, backgroundColor: step < steps ? colour : (`${colour}4D` as HexColor) }}
        />
      ))}
    </FlexWidget>
  );
}

function LevelTag({ title, colour }: { title: string; colour: HexColor }) {
  return (
    <FlexWidget style={{ backgroundColor: colour, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2 }}>
      <TextWidget
        text={title.toUpperCase()}
        style={{ ...text(9, WidgetFonts.heavy), color: colour === '#FFFFFF' ? '#141312' : '#FFFFFF', letterSpacing: 0.08 }}
      />
    </FlexWidget>
  );
}

const frame = {
  width: 'match_parent' as const,
  height: 'match_parent' as const,
  padding: 16,
  borderRadius: 22,
};

const text = (fontSize: number, fontFamily: string) => ({ fontSize, fontFamily });
