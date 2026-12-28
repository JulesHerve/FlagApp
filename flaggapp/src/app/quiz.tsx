import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FramedFlag } from '@/components/ColourField';
import { AnswerMotion, HuntBoard, QuizFlag, ResultBadge } from '@/components/QuizParts';
import { ShelfButton } from '@/components/ShelfButton';
import { Display, Mono } from '@/components/Specimen';
import { Icon } from '@/components/Icon';
import { NicheBadge, NicheSummary } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { Button, EmptyState, ProgressBar, StatTile } from '@/components/ui';
import { GlassSurface } from '@/components/Glass';
import { catalog, catalogEntry, entryLevel, type Region } from '@/data/catalog';
import { haptics } from '@/lib/haptics';
import {
  advance, answerChoice, answeredCount, answerTapped, answerTyped, correctCount, createQuiz, currentQuestion,
  answerHunt, finish, GAME_MODE_INFO, giveUp, hint, HUNT_TILES, huntSuggestions, huntTilesShown, isCorrectOutcome, isTypedAnswerExact,
  mistakes, nichestCorrect, quizProgress, tick, timeRemaining,
  type Outcome, type Question, type QuizState, type Review,
} from '@/lib/quiz';
import { recordResult, recordReview } from '@/services/activity';
import { submitDuelScore } from '@/services/social';
import { useLaunch, type QuizLaunch } from '@/state/launch';
import { statesForPack, useAppStore } from '@/state/store';
import { Fonts, MapPalette, usePalette, type Palette } from '@/theme';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { t } from '@/i18n';

/** Where a flag really lives: its own pack and ID, even in the daily challenge's mixed round. */
const sourceOf = (packID: string, region: Region) => ({
  packID: region.sourcePackID ?? packID,
  regionID: region.sourceRegionID ?? region.id,
});

function startQuiz(launch: QuizLaunch): QuizState {
  const states = statesForPack(useAppStore.getState().reviews, launch.pack.id);
  return createQuiz(launch.pack, launch.regions, launch.config, states);
}

/** A quiz round and its results. */
export default function QuizScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const launch = useLaunch((s) => s.quiz);
  const [state, setState] = useState<QuizState | null>(() => (launch ? startQuiz(launch) : null));
  const [savedRound, setSavedRound] = useState<QuizState | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Record each finished round once (a finished round's state doesn't change any more).
  if (state && state.isFinished && savedRound !== state && answeredCount(state) > 0) {
    setSavedRound(state);
  }
  // When the round started, for a duel's tie-break.
  const [startedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!savedRound) return;
    if (savedRound.config.duelID) {
      void submitDuelScore(savedRound.config.duelID, {
        correct: correctCount(savedRound), total: answeredCount(savedRound), time: Date.now() - startedAt,
      });
    }
    recordResult({
      packID: savedRound.pack.id,
      mode: savedRound.config.mode,
      correct: correctCount(savedRound),
      total: answeredCount(savedRound),
      bestStreak: savedRound.bestStreak,
      isDaily: savedRound.config.isDaily,
      ...(savedRound.config.isHard ? { isHard: true } : {}),
      isSprint: savedRound.config.isSprint,
    });
  }, [savedRound, startedAt]);

  // In a sprint, move on by itself shortly after a correct answer (the clock is running).
  // Otherwise stay on the answer, so there's time to read the name and favourite the flag.
  const outcome = state?.outcome;
  const index = state?.index;
  const isSprint = Boolean(state?.config.isSprint);
  useEffect(() => {
    if (!isSprint || !outcome || !isCorrectOutcome(outcome)) return;
    const timer = setTimeout(() => setState((s) => (s && s.index === index && s.outcome ? advance(s) : s)), 900);
    return () => clearTimeout(timer);
  }, [isSprint, outcome, index]);

  // Sprint clock.
  const isSprintRunning = Boolean(state?.config.isSprint && !state.isFinished);
  useEffect(() => {
    if (!isSprintRunning) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      setState((s) => (s ? tick(s, time) : s));
    }, 250);
    return () => clearInterval(timer);
  }, [isSprintRunning]);

  if (!launch || !state) {
    return <EmptyState icon="info" title={t('Nothing to play')} message={t('Start a quiz from a pack.')} />;
  }

  const apply = ([next, review]: [QuizState, Review | null]) => {
    setState(next);
    if (review) {
      const source = sourceOf(next.pack.id, review.region);
      recordReview(source.packID, source.regionID, review.grade, next.config.mode === 'typeName');
    }
    if (next.outcome) {
      if (isCorrectOutcome(next.outcome)) haptics.success();
      else haptics.error();
    }
  };

  const close = () => {
    if (!state.isFinished && answeredCount(state) > 0) setState(finish(state));
    else router.back();
  };

  const title = state.config.isDaily ? (state.config.isHard ? t('Daily challenge · Hard') : t('Daily challenge')) : GAME_MODE_INFO[state.config.mode].title;
  const question = currentQuestion(state);

  return (
    <>
      <Stack.Screen options={{ title, headerShown: false }} />
      <View style={{ height: insets.top, backgroundColor: palette.background }} />
      {state.isFinished ? (
        <QuizResults
          state={state}
          onPlayAgain={state.config.isDaily || state.config.duelID ? undefined : () => setState(startQuiz(launch))}
          onDone={() => router.back()}
        />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <QuizHeader state={state} now={now} onClose={close} />
          {question && (
            <View style={{ flex: 1 }}>
              {state.config.mode === 'findOnMap' ? (
                <FindOnMapQuestion state={state} question={question} onTap={(region) => apply(answerTapped(state, region))} />
              ) : state.config.mode === 'typeName' ? (
                <TypeNameQuestion
                  key={question.id}
                  state={state}
                  question={question}
                  onSubmit={(text) => apply(answerTyped(state, text))}
                  onGiveUp={() => apply(giveUp(state))}
                  onHint={() => {
                    const [next, text] = hint(state);
                    setState(next);
                    return text;
                  }}
                />
              ) : (
                state.config.mode === 'hunt' ? (
                  <HuntQuestion key={question.id} state={state} question={question} onGuess={(text) => apply(answerHunt(state, text))} />
                ) : (
                  <ChoiceQuestion state={state} question={question} onChoose={(region) => apply(answerChoice(state, region))} />
                )
              )}
              {state.outcome && (
                <FeedbackBar
                  outcome={state.outcome}
                  question={question}
                  packID={state.pack.id}
                  onNext={() => setState(advance(state))}
                />
              )}
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </>
  );
}


function QuizHeader({ state, now, onClose }: { state: QuizState; now: number; onClose: () => void }) {
  const palette = usePalette();
  const remaining = Math.ceil((timeRemaining(state, now) ?? 0) / 1000);
  const hot = state.streak > 0;
  const packTitle = state.pack.id === 'daily' ? t('Daily challenge') : state.pack.title;
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {/* The quiz's toolbar: Liquid Glass on iOS 26 and later, white pills elsewhere. */}
        <GlassSurface interactive style={styles.glassRound} fallbackStyle={[styles.bordered, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('End quiz')} hitSlop={8} style={styles.fill}>
            <Icon name="xmark" size={15} color={palette.text} />
          </Pressable>
        </GlassSurface>
        <GlassSurface style={styles.glassCounter} fallbackStyle={[styles.bordered, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <View style={styles.counterInner} accessible accessibilityLabel={t('{count} correct', { count: correctCount(state) })}>
            <Icon name="checkmark" size={14} color={palette.text} />
            <Text style={[styles.headerText, { color: palette.text }]}>{correctCount(state)}</Text>
          </View>
        </GlassSurface>
        <View style={{ flex: 1, alignItems: 'center' }}>
          {state.config.isSprint ? (
            <Text style={[styles.headerText, { color: remaining <= 10 ? palette.danger : palette.text }]}>{remaining}s</Text>
          ) : (
            <Text style={[styles.headerText, { color: palette.text }]}>
              {Math.min(state.index + 1, state.questions.length)} / {state.questions.length}
            </Text>
          )}
        </View>
        <GlassSurface
          style={styles.glassCounter}
          tintColor={hot ? palette.tintFill : undefined}
          fallbackStyle={[styles.bordered, { backgroundColor: hot ? palette.tintFill : palette.card, borderColor: hot ? palette.tintFill : palette.separator }]}>
          <View style={styles.counterInner} accessible accessibilityLabel={t('Streak {streak}', { streak: state.streak })}>
            <Icon name="flame" size={14} color={hot ? palette.onTint : palette.secondaryText} />
            <Text style={[styles.headerText, { color: hot ? palette.onTint : palette.text }]}>{state.streak}</Text>
          </View>
        </GlassSurface>
      </View>
      {!state.config.isSprint && <ProgressBar value={quizProgress(state)} color={palette.ink} height={6} />}
      <Text style={[styles.eyebrow, { color: palette.secondaryText }]} numberOfLines={1}>
        {GAME_MODE_INFO[state.config.mode].title} · {packTitle}
      </Text>
    </View>
  );
}

type OptionLook = 'idle' | 'correct' | 'wrong' | 'dimmed';

/** What a screen reader adds to an answered option. */
const lookLabel = (look: OptionLook) =>
  look === 'correct' ? `, ${t('right answer')}` : look === 'wrong' ? `, ${t('your answer, wrong')}` : '';

function optionLook(option: Region, question: Question, outcome: Outcome | null): OptionLook {
  if (!outcome) return 'idle';
  if (option.id === question.answer.id) return 'correct';
  if (outcome.kind === 'wrong' && outcome.given?.id === option.id) return 'wrong';
  return 'dimmed';
}

/** Idle: white with a hairline. Right: Or with a Sable edge. Wrong: Sable. The rest fade to paper. */
function optionStyle(look: OptionLook, palette: Palette) {
  return {
    backgroundColor: look === 'correct' ? '#FFD21E' : look === 'wrong' ? '#141312' : look === 'dimmed' ? palette.background : palette.card,
    borderColor: look === 'correct' ? '#141312' : look === 'wrong' ? '#141312' : palette.separator,
  };
}

function optionTextColour(look: OptionLook, palette: Palette) {
  return look === 'correct' ? '#141312' : look === 'wrong' ? '#FFFFFF' : look === 'dimmed' ? palette.tertiaryText : palette.text;
}

/** The multiple-choice modes: Name the Flag (flag → name) and Pick the Flag (name → flag). */
function ChoiceQuestion({ state, question, onChoose }: {
  state: QuizState;
  question: Question;
  onChoose: (region: Region) => void;
}) {
  const palette = usePalette();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 560) - 32;
  const mode = state.config.mode;
  const pickFlag = mode === 'nameToFlag';
  const tileWidth = (width - 12) / 2;

  return (
    <ScrollView contentContainerStyle={styles.question}>
      {pickFlag ? (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Mono style={{ fontSize: 14 }}>{t('Which flag belongs to')}</Mono>
          <Display style={styles.bigName} adjustsFontSizeToFit numberOfLines={2}>{question.answer.name}</Display>
          {question.answer.localName ? <Text style={[styles.subName, { color: palette.secondaryText }]}>{question.answer.localName}</Text> : null}
        </View>
      ) : (
        <>
          <QuizFlag flag={question.answer.flag} width={width} />
          <Text style={[styles.prompt, { color: palette.text }]}>{t('What is this flag called?')}</Text>
        </>
      )}
      <View style={pickFlag ? styles.flagGrid : styles.nameList}>
        {question.options.map((option, i) => {
          const look = optionLook(option, question, state.outcome);
          const marked = look === 'correct' || look === 'wrong';
          return (
            <AnswerMotion key={option.id} look={look} style={pickFlag ? { width: tileWidth } : undefined}>
              <Pressable
                onPress={() => onChoose(option)}
                disabled={state.outcome != null}
                accessibilityRole="button"
                accessibilityLabel={pickFlag
                  ? `${t('Option {number}', { number: i + 1 })}${state.outcome ? `, ${option.name}${lookLabel(look)}` : ''}`
                  : `${option.name}${lookLabel(look)}`}
                style={({ pressed }) => [styles.option, pickFlag && styles.flagOption, optionStyle(look, palette), pressed && { transform: [{ scale: 0.97 }] }]}>
                {pickFlag ? (
                  <>
                    <FramedFlag flag={option.flag} maxWidth={tileWidth - 28} maxHeight={tileWidth * 0.6} />
                    {state.outcome && <Text style={[styles.optionCaption, { color: optionTextColour(look, palette) }]} numberOfLines={2}>{option.name}</Text>}
                  </>
                ) : (
                  <View style={styles.optionRow}>
                    <Text style={[styles.optionText, { color: optionTextColour(look, palette) }]}>{option.name}</Text>
                    {marked && <ResultBadge correct={look === 'correct'} size={26} onOption />}
                  </View>
                )}
                {marked && pickFlag && <ResultBadge correct={look === 'correct'} size={26} onOption style={styles.badge} />}
              </Pressable>
            </AnswerMotion>
          );
        })}
      </View>
    </ScrollView>
  );
}

/**
 * Flag Hunt: the flag under six tiles. Type a guess (or tap a suggestion); each wrong guess
 * turns over another tile, until you name it or the whole flag is showing.
 */
function HuntQuestion({ state, question, onGuess }: { state: QuizState; question: Question; onGuess: (text: string) => void }) {
  const palette = usePalette();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 560) - 32;
  const [text, setText] = useState('');
  const shown = huntTilesShown(state);
  const suggestions = state.outcome ? [] : huntSuggestions(state, text);
  const guess = (value: string) => {
    if (!value.trim()) return;
    onGuess(value);
    setText('');
  };
  return (
    <ScrollView contentContainerStyle={styles.question} keyboardShouldPersistTaps="handled">
      <HuntBoard flag={question.answer.flag} order={question.tileOrder} shown={shown} width={width} />
      <View style={styles.huntStatus}>
        <Text style={[styles.prompt, { color: palette.text, textAlign: 'left', flex: 1 }]}>{t('Whose flag is this?')}</Text>
        <View style={[styles.counter, { backgroundColor: palette.card, borderColor: palette.separator }]}>
          <Icon name="grid" size={13} color={palette.text} />
          <Text style={[styles.headerText, { color: palette.text }]}>{shown}/{HUNT_TILES}</Text>
        </View>
      </View>
      {state.guesses.length > 0 && (
        <View style={styles.guesses} accessibilityLabel={t('Wrong guesses: {names}', { names: state.guesses.join(', ') })}>
          {state.guesses.map((g, i) => (
            <View key={`${g}-${i}`} style={[styles.guess, { backgroundColor: palette.ink }]}>
              <Icon name="xmark" size={10} color={palette.onInk} />
              <Text style={{ fontFamily: Fonts.semibold, fontSize: 14, color: palette.onInk }}>{g}</Text>
            </View>
          ))}
        </View>
      )}
      {state.outcome == null && (
        <>
          <View style={styles.huntInputRow}>
            <TextInput inputAccessoryViewID={KEYBOARD_BAR}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => guess(text)}
              placeholder={t('Guess {number} of {total}…', { number: state.guesses.length + 1, total: HUNT_TILES })}
              placeholderTextColor={palette.secondaryText}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              textContentType="none"
              autoCapitalize="words"
              returnKeyType="go"
              accessibilityLabel={t('Your guess')}
              style={[styles.input, { flex: 1, minWidth: 0, backgroundColor: palette.card, color: palette.text, borderColor: palette.separator }]}
            />
            <Button title={t('Guess')} size="small" onPress={() => guess(text)} disabled={!text.trim()} style={{ alignSelf: 'stretch', justifyContent: 'center' }} />
          </View>
          {suggestions.length > 0 && (
            <View style={[styles.suggestions, { backgroundColor: palette.card, borderColor: palette.separator }]}>
              {suggestions.map((name, i) => (
                <Pressable
                  key={name}
                  onPress={() => guess(name)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.suggestion, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.separator }, pressed && { backgroundColor: palette.fill }]}>
                  <Text style={{ fontFamily: Fonts.semibold, fontSize: 16, color: palette.text }}>{name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

function TypeNameQuestion({ state, question, onSubmit, onGiveUp, onHint }: {
  state: QuizState;
  question: Question;
  onSubmit: (text: string) => void;
  onGiveUp: () => void;
  onHint: () => string | null;
}) {
  const palette = usePalette();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 560) - 32;
  const [text, setText] = useState('');
  const [hintText, setHintText] = useState<string | null>(null);
  const submit = () => {
    if (text.trim()) onSubmit(text);
  };
  // The whole name, typed out, is accepted at once; anything shorter waits for Check.
  const change = (value: string) => {
    setText(value);
    if (isTypedAnswerExact(state, value)) onSubmit(value);
  };
  const look: OptionLook = !state.outcome ? 'idle' : isCorrectOutcome(state.outcome) ? 'correct' : 'wrong';
  return (
    <ScrollView contentContainerStyle={styles.question} keyboardShouldPersistTaps="handled">
      <QuizFlag flag={question.answer.flag} width={width} height={width * 0.56} />
      <Text style={[styles.prompt, { color: palette.text }]}>{t('What is this flag called?')}</Text>
      <AnswerMotion look={look} style={{ alignSelf: 'stretch' }}>
        <TextInput inputAccessoryViewID={KEYBOARD_BAR}
          value={text}
          onChangeText={change}
          onSubmitEditing={submit}
          placeholder={t('Type the name…')}
          placeholderTextColor={palette.secondaryText}
          autoFocus
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          textContentType="none"
          autoCapitalize="words"
          returnKeyType="done"
          editable={state.outcome == null}
          accessibilityLabel={t('Your answer')}
          style={[styles.input, { backgroundColor: palette.card, color: palette.text, borderColor: look === 'correct' ? palette.success : look === 'wrong' ? palette.danger : palette.card }]}
        />
      </AnswerMotion>
      {hintText ? <Text style={[styles.hint, { color: palette.secondaryText }]}>{hintText}</Text> : null}
      {state.outcome == null && (
        <View style={styles.typeButtons}>
          <Button title={t('Hint')} icon="lightbulb" kind="plain" size="small" onPress={() => setHintText(onHint())} />
          <View style={{ flex: 1 }} />
          <Button title={t('Give up')} kind="bordered" size="small" onPress={onGiveUp} />
          <Button title={t('Check')} size="small" onPress={submit} disabled={!text.trim()} />
        </View>
      )}
    </ScrollView>
  );
}

function FindOnMapQuestion({ state, question, onTap }: { state: QuizState; question: Question; onTap: (region: Region | null) => void }) {
  const palette = usePalette();
  const outcome = state.outcome;
  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.mapPrompt, { backgroundColor: palette.card }]}>
        <FramedFlag flag={question.answer.flag} maxWidth={84} maxHeight={56} />
        <Text style={{ color: palette.text, fontFamily: Fonts.displayBold, fontSize: 18, flex: 1 }}>{t('Where does this flag belong?')}</Text>
      </View>
      <PackMap
        pack={state.pack}
        style={{ flex: 1 }}
        onTapRegion={(region) => {
          if (!state.outcome) onTap(region);
        }}
        fill={(region) => {
          if (!outcome) return MapPalette.region;
          if (region.id === question.answer.id) return MapPalette.correct;
          if (outcome.kind === 'wrong' && outcome.given?.id === region.id) return MapPalette.wrong;
          return MapPalette.region;
        }}
      />
    </View>
  );
}

function FeedbackBar({ outcome, question, packID, onNext }: { outcome: Outcome; question: Question; packID: string; onNext: () => void }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const answer = question.answer;
  const source = sourceOf(packID, answer);
  const name = answer.localName ? `${answer.name} (${answer.localName})` : answer.name;
  const correct = isCorrectOutcome(outcome);
  const title = outcome.kind === 'correct' ? t('Correct!') : outcome.kind === 'close' ? t('Close enough!') : t('Not quite');
  const detail = outcome.kind === 'correct'
    ? name
    : outcome.kind === 'close'
      ? t('It\'s spelled {spelling}.', { spelling: outcome.spelling })
      : outcome.given
        ? t('That\'s {given}. The answer was {name}.', { given: outcome.given.name, name })
        : t('The answer was {name}.', { name });
  return (
    <View
      style={[styles.feedback, { backgroundColor: palette.card, paddingBottom: 14 + insets.bottom, borderColor: correct ? palette.tintFill : palette.ink }]}
      accessibilityLiveRegion="polite">
      <ResultBadge correct={correct} size={30} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 }}>{title}</Text>
        <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14 }}>{detail}</Text>
      </View>
      <View style={[styles.heartButton, { backgroundColor: palette.fill }]}>
        <ShelfButton packID={source.packID} regionID={source.regionID} size={20} />
      </View>
      <Button title={t('Next')} size="small" onPress={onNext} style={{ paddingHorizontal: 22 }} />
    </View>
  );
}

function QuizResults({ state, onPlayAgain, onDone }: { state: QuizState; onPlayAgain?: () => void; onDone: () => void }) {
  const palette = usePalette();
  const answered = answeredCount(state);
  const correct = correctCount(state);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const nichest = nichestCorrect(state);
  const headline = state.config.isSprint
    ? t('Time\'s up!')
    : state.config.isDaily && accuracy === 100
      ? t('Perfect daily!')
      : accuracy === 100 ? t('Perfect round!') : accuracy >= 80 ? t('Great work!') : accuracy >= 50 ? t('Getting there') : t('Keep practising');
  return (
    <ScrollView contentContainerStyle={styles.results}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Mono style={{ fontSize: 14 }}>{state.config.isDaily ? (state.config.isHard ? t('Daily challenge · Hard') : t('Daily challenge')) : state.config.duelID ? t('Duel') : GAME_MODE_INFO[state.config.mode].title}</Mono>
        <Display style={styles.headline}>{headline}</Display>
      </View>
      <View style={styles.tiles}>
        <StatTile title={t('Score')} value={`${correct}/${answered}`} />
        <StatTile title={t('Accuracy')} value={`${accuracy}%`} />
        <StatTile title={t('Best streak')} value={String(state.bestStreak)} />
      </View>

      {nichest?.niche != null && (
        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>{t('Your nichest answer')}</Text>
          <View style={styles.inline}>
            <FramedFlag flag={nichest.flag} maxWidth={60} maxHeight={40} />
            <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 17, flex: 1 }}>{nichest.name}</Text>
          </View>
          <NicheSummary score={nichest.niche} rank={nichest.nicheRank} total={catalog.rankedFlags} />
        </View>
      )}

      {state.config.isDaily && <DailyPacks state={state} />}

      {mistakes(state).length > 0 && (
        <View style={{ gap: 10, alignSelf: 'stretch' }}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>{t('Review these')}</Text>
          {mistakes(state).map((region) => (
            <View key={region.id} style={[styles.mistake, { backgroundColor: palette.card }]}>
              <FramedFlag flag={region.flag} maxWidth={60} maxHeight={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontFamily: Fonts.semibold, fontSize: 16 }}>{region.name}</Text>
                {region.localName ? <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body }}>{region.localName}</Text> : null}
              </View>
              <ShelfButton {...sourceOf(state.pack.id, region)} />
            </View>
          ))}
        </View>
      )}

      <View style={{ gap: 10, alignSelf: 'stretch' }}>
        {onPlayAgain && <Button title={t('Play again')} icon="reset" onPress={onPlayAgain} />}
        <Button title={t('Done')} kind="bordered" onPress={onDone} />
      </View>
    </ScrollView>
  );
}

/**
 * After the daily challenge: today's flags grouped by the pack each comes from, with how
 * you did, and a way into each pack (Practise).
 */
function DailyPacks({ state }: { state: QuizState }) {
  const palette = usePalette();
  const groups = new Map<string, { region: Region; correct: boolean }[]>();
  for (const entry of state.log) {
    if (entry.isRetry) continue;
    const { packID } = sourceOf(state.pack.id, entry.region);
    groups.set(packID, [...(groups.get(packID) ?? []), { region: entry.region, correct: isCorrectOutcome(entry.outcome) }]);
  }
  if (groups.size === 0) return null;
  return (
    <View style={{ gap: 10, alignSelf: 'stretch' }}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>{t('Today\'s flags by pack')}</Text>
      <Text style={{ color: palette.secondaryText, fontFamily: Fonts.body, fontSize: 14, marginTop: -4 }}>{t('Every flag came from a different corner of the catalogue. Practise the packs you liked.')}</Text>
      {[...groups].map(([packID, flags]) => <DailyPackRow key={packID} packID={packID} flags={flags} />)}
    </View>
  );
}

function DailyPackRow({ packID, flags }: { packID: string; flags: { region: Region; correct: boolean }[] }) {
  const palette = usePalette();
  const entry = catalogEntry(packID);
  if (!entry) return null;
  const open = () => {
    router.back();
    router.push({ pathname: '/learn/pack/[id]', params: { id: packID } });
  };
  return (
    <View style={[styles.card, { backgroundColor: palette.card, gap: 10 }]}>
      <View style={styles.inline}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: palette.text, fontFamily: Fonts.displayBold, fontSize: 17 }} numberOfLines={2}>{entry.title}</Text>
          <View style={styles.inline}>
            <NicheBadge level={entryLevel(entry)} compact />
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.mono, fontSize: 11 }}>{t('{correct} of {total} right', { correct: flags.filter((f) => f.correct).length, total: flags.length })}</Text>
          </View>
        </View>
        <Button title={t('Practise')} icon="learn" size="small" onPress={open} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {flags.map(({ region, correct }) => (
          <View key={region.id} style={{ alignItems: 'center', gap: 4, width: 80 }} accessible accessibilityLabel={`${region.name}, ${correct ? 'right' : 'missed'}`}>
            <View>
              <FramedFlag flag={region.flag} maxWidth={60} maxHeight={40} />
              <ResultBadge correct={correct} size={18} style={{ position: 'absolute', right: -6, top: -6 }} />
            </View>
            <Text style={{ color: palette.secondaryText, fontFamily: Fonts.medium, fontSize: 11, textAlign: 'center' }} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{region.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerText: { fontFamily: Fonts.bold, fontSize: 16, fontVariant: ['tabular-nums'] },
  roundButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, height: 40 },
  glassRound: { width: 40, height: 40, borderRadius: 20 },
  glassCounter: { height: 40, borderRadius: 20 },
  counterInner: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 40 },
  bordered: { borderWidth: 1 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontFamily: Fonts.semibold, fontSize: 13, textAlign: 'center' },
  prompt: { fontFamily: Fonts.bold, fontSize: 24, letterSpacing: -0.5, textAlign: 'center' },
  optionRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 10 },
  heartButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  huntStatus: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 10 },
  guesses: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignSelf: 'stretch' },
  guess: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  huntInputRow: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  suggestions: { alignSelf: 'stretch', borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginTop: -6 },
  suggestion: { paddingHorizontal: 16, paddingVertical: 13 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  question: { flexGrow: 1, alignItems: 'center', gap: 16, padding: 16, paddingTop: 8 },
  bigName: { fontSize: 34, lineHeight: 38, textAlign: 'center' },
  subName: { fontFamily: Fonts.body, fontSize: 18 },
  nameList: { alignSelf: 'stretch', gap: 10 },
  flagGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, alignSelf: 'stretch' },
  option: { borderRadius: 14, borderWidth: 1.5, paddingVertical: 15, paddingHorizontal: 18, alignItems: 'flex-start', justifyContent: 'center', minHeight: 56 },
  optionText: { flex: 1, fontFamily: Fonts.semibold, fontSize: 18 },
  optionCaption: { fontFamily: Fonts.semibold, fontSize: 13, textAlign: 'center' },
  flagOption: { gap: 8, paddingVertical: 14, minHeight: 110, alignItems: 'center' },
  badge: { position: 'absolute', top: -8, right: -8 },
  input: { alignSelf: 'stretch', fontFamily: Fonts.semibold, fontSize: 20, borderRadius: 14, borderWidth: 1.5, padding: 16 },
  hint: { fontFamily: Fonts.mono, fontSize: 15, letterSpacing: 1 },
  typeButtons: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  mapPrompt: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 10, padding: 12, borderRadius: 18 },
  feedback: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 16,
    borderTopWidth: 3, borderLeftWidth: 1, borderRightWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24,
  },
  results: { alignItems: 'center', gap: 24, padding: 16, paddingBottom: 48 },
  headline: { fontSize: 36, lineHeight: 40, textAlign: 'center' },
  sectionTitle: { fontFamily: Fonts.displayBold, fontSize: 20 },
  tiles: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  card: { alignSelf: 'stretch', gap: 12, padding: 16, borderRadius: 22 },
  mistake: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18 },
});
