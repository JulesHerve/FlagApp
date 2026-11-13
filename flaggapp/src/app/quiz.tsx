import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShelfButton } from '@/components/ShelfButton';
import { FlagImage } from '@/components/FlagImage';
import { Icon } from '@/components/Icon';
import { NicheBadge, NicheSummary } from '@/components/NicheViews';
import { PackMap } from '@/components/PackMap';
import { Button, EmptyState, ProgressBar, StatTile } from '@/components/ui';
import { catalog, catalogEntry, entryLevel, type Region } from '@/data/catalog';
import { haptics } from '@/lib/haptics';
import {
  advance, answerChoice, answeredCount, answerTapped, answerTyped, correctCount, createQuiz, currentQuestion,
  finish, GAME_MODE_INFO, giveUp, hint, isCorrectOutcome, isTypedAnswerExact, mistakes, nichestCorrect, quizProgress, tick, timeRemaining,
  type Outcome, type Question, type QuizState, type Review,
} from '@/lib/quiz';
import { Mastery, MASTERY_COLORS } from '@/lib/srs';
import { recordResult, recordReview } from '@/services/activity';
import { useLaunch, type QuizLaunch } from '@/state/launch';
import { useIsLocked } from '@/state/hooks';
import { statesForPack, useAppStore } from '@/state/store';
import { MapPalette, usePalette, type Palette } from '@/theme';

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
  const launch = useLaunch((s) => s.quiz);
  const [state, setState] = useState<QuizState | null>(() => (launch ? startQuiz(launch) : null));
  const [savedRound, setSavedRound] = useState<QuizState | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Record each finished round once (a finished round's state doesn't change any more).
  if (state && state.isFinished && savedRound !== state && answeredCount(state) > 0) {
    setSavedRound(state);
  }
  useEffect(() => {
    if (!savedRound) return;
    recordResult({
      packID: savedRound.pack.id,
      mode: savedRound.config.mode,
      correct: correctCount(savedRound),
      total: answeredCount(savedRound),
      bestStreak: savedRound.bestStreak,
      isDaily: savedRound.config.isDaily,
      isSprint: savedRound.config.isSprint,
    });
  }, [savedRound]);

  // Move on by itself shortly after a correct answer.
  const outcome = state?.outcome;
  const index = state?.index;
  useEffect(() => {
    if (!outcome || !isCorrectOutcome(outcome)) return;
    const timer = setTimeout(() => setState((s) => (s && s.index === index && s.outcome ? advance(s) : s)), 900);
    return () => clearTimeout(timer);
  }, [outcome, index]);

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
    return <EmptyState icon="info" title="Nothing to play" message="Start a quiz from a pack." />;
  }

  const apply = ([next, review]: [QuizState, Review | null]) => {
    setState(next);
    if (review) {
      const source = sourceOf(next.pack.id, review.region);
      recordReview(source.packID, source.regionID, review.grade);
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

  const title = state.config.isDaily ? 'Daily Challenge' : GAME_MODE_INFO[state.config.mode].title;
  const question = currentQuestion(state);

  return (
    <>
      <Stack.Screen
        options={{
          title,
          headerLeft: () => (
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="End quiz" hitSlop={12}>
              <Icon name="xmark" size={20} color="#888" />
            </Pressable>
          ),
        }}
      />
      {state.isFinished ? (
        <QuizResults
          state={state}
          onPlayAgain={state.config.isDaily ? undefined : () => setState(startQuiz(launch))}
          onDone={() => router.back()}
        />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <QuizHeader state={state} now={now} />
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
                <ChoiceQuestion state={state} question={question} onChoose={(region) => apply(answerChoice(state, region))} />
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

function QuizHeader({ state, now }: { state: QuizState; now: number }) {
  const palette = usePalette();
  const remaining = Math.ceil((timeRemaining(state, now) ?? 0) / 1000);
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.inline} accessible accessibilityLabel={`${correctCount(state)} correct`}>
          <Icon name="checkmarkCircle" size={18} color={palette.success} />
          <Text style={[styles.headerText, { color: palette.success }]}>{correctCount(state)}</Text>
        </View>
        {state.config.isSprint ? (
          <View style={styles.inline}>
            <Icon name="timer" size={18} color={remaining <= 10 ? palette.danger : palette.text} />
            <Text style={[styles.headerText, { color: remaining <= 10 ? palette.danger : palette.text }]}>{remaining}s</Text>
          </View>
        ) : (
          <Text style={[styles.headerText, { color: palette.secondaryText }]}>
            {Math.min(state.index + 1, state.questions.length)} / {state.questions.length}
          </Text>
        )}
        <View style={styles.inline} accessible accessibilityLabel={`Streak ${state.streak}`}>
          <Icon name="flame" size={18} color={state.streak >= 3 ? '#F97316' : palette.secondaryText} />
          <Text style={[styles.headerText, { color: palette.text }]}>{state.streak}</Text>
        </View>
      </View>
      {!state.config.isSprint && <ProgressBar value={quizProgress(state)} color={MASTERY_COLORS[Mastery.Familiar]} />}
    </View>
  );
}

type OptionLook = 'idle' | 'correct' | 'wrong' | 'dimmed';

function optionLook(option: Region, question: Question, outcome: Outcome | null): OptionLook {
  if (!outcome) return 'idle';
  if (option.id === question.answer.id) return 'correct';
  if (outcome.kind === 'wrong' && outcome.given?.id === option.id) return 'wrong';
  return 'dimmed';
}

function optionStyle(look: OptionLook, palette: Palette) {
  return {
    backgroundColor: look === 'correct' ? `${palette.success}40` : look === 'wrong' ? `${palette.danger}40` : palette.card,
    borderColor: look === 'correct' ? palette.success : look === 'wrong' ? palette.danger : 'transparent',
    opacity: look === 'dimmed' ? 0.55 : 1,
  };
}

/** Name the Flag (flag → name) and Pick the Flag (name → flag). */
function ChoiceQuestion({ state, question, onChoose }: { state: QuizState; question: Question; onChoose: (region: Region) => void }) {
  const palette = usePalette();
  const pickFlag = state.config.mode === 'nameToFlag';
  return (
    <ScrollView contentContainerStyle={styles.question}>
      {pickFlag ? (
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={[styles.prompt, { color: palette.secondaryText }]}>Which flag belongs to</Text>
          <Text style={[styles.bigName, { color: palette.text }]} adjustsFontSizeToFit numberOfLines={2}>{question.answer.name}</Text>
          {question.answer.localName ? <Text style={{ color: palette.secondaryText, fontSize: 18 }}>{question.answer.localName}</Text> : null}
        </View>
      ) : (
        <>
          <FlagImage flag={question.answer.flag} width={320} height={210} cornerRadius={6} />
          <Text style={[styles.prompt, { color: palette.secondaryText }]}>Which flag is this?</Text>
        </>
      )}
      <View style={pickFlag ? styles.flagGrid : styles.nameList}>
        {question.options.map((option, i) => {
          const look = optionLook(option, question, state.outcome);
          return (
            <Pressable
              key={option.id}
              onPress={() => onChoose(option)}
              disabled={state.outcome != null}
              accessibilityRole="button"
              accessibilityLabel={pickFlag ? `Option ${i + 1}${state.outcome ? `, ${option.name}` : ''}` : option.name}
              style={({ pressed }) => [styles.option, pickFlag && styles.flagOption, optionStyle(look, palette), pressed && { transform: [{ scale: 0.97 }] }]}>
              {pickFlag ? (
                <>
                  <FlagImage flag={option.flag} width={140} height={90} />
                  {state.outcome && <Text style={{ color: palette.text, fontSize: 12 }} numberOfLines={1}>{option.name}</Text>}
                </>
              ) : (
                <Text style={{ color: palette.text, fontSize: 17, fontWeight: '500', textAlign: 'center' }}>{option.name}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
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
  const [text, setText] = useState('');
  const [hintText, setHintText] = useState<string | null>(null);
  const submit = () => {
    if (text.trim()) onSubmit(text);
  };
  // Accept the answer the moment it's typed correctly; no Check button needed.
  const change = (value: string) => {
    setText(value);
    if (isTypedAnswerExact(state, value)) onSubmit(value);
  };
  return (
    <ScrollView contentContainerStyle={styles.question} keyboardShouldPersistTaps="handled">
      <FlagImage flag={question.answer.flag} width={320} height={190} cornerRadius={6} />
      <Text style={[styles.prompt, { color: palette.secondaryText }]}>Name this flag</Text>
      <TextInput
        value={text}
        onChangeText={change}
        onSubmitEditing={submit}
        placeholder="Type the name…"
        placeholderTextColor={palette.secondaryText}
        autoFocus
        autoCorrect={false}
        autoCapitalize="words"
        returnKeyType="done"
        editable={state.outcome == null}
        accessibilityLabel="Your answer"
        style={[styles.input, { backgroundColor: palette.card, color: palette.text }]}
      />
      {hintText ? <Text style={{ color: palette.secondaryText, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) }}>{hintText}</Text> : null}
      {state.outcome == null && (
        <View style={styles.typeButtons}>
          <Button title="Hint" icon="lightbulb" kind="plain" size="small" onPress={() => setHintText(onHint())} />
          <View style={{ flex: 1 }} />
          <Button title="Give up" kind="bordered" size="small" onPress={onGiveUp} />
        </View>
      )}
    </ScrollView>
  );
}

function FindOnMapQuestion({ state, question, onTap }: { state: QuizState; question: Question; onTap: (region: Region | null) => void }) {
  const palette = usePalette();
  const outcome = state.outcome;
  // After a wrong tap, fly to the right answer.
  const focus = outcome && !isCorrectOutcome(outcome) ? question.answer : null;
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.mapPrompt}>
        <FlagImage flag={question.answer.flag} width={84} height={56} />
        <Text style={{ color: palette.text, fontSize: 17, fontWeight: '600', flex: 1 }}>Where does this flag belong?</Text>
      </View>
      <PackMap
        pack={state.pack}
        style={{ flex: 1 }}
        focus={focus}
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
  const title = outcome.kind === 'correct' ? 'Correct!' : outcome.kind === 'close' ? 'Close enough!' : 'Not quite';
  const detail = outcome.kind === 'correct'
    ? name
    : outcome.kind === 'close'
      ? `It's spelled ${outcome.spelling}.`
      : outcome.given
        ? `That's ${outcome.given.name}. The answer was ${name}.`
        : `The answer was ${name}.`;
  return (
    <View
      style={[styles.feedback, { backgroundColor: palette.card, paddingBottom: 14 + insets.bottom, borderTopColor: palette.separator }]}
      accessibilityLiveRegion="polite">
      <Icon name={correct ? 'checkmarkCircle' : 'xmarkCircle'} size={30} color={correct ? palette.success : palette.danger} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: palette.secondaryText, fontSize: 14 }}>{detail}</Text>
      </View>
      <ShelfButton packID={source.packID} regionID={source.regionID} />
      <Button title="Next" size="small" onPress={onNext} />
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
    ? "Time's up!"
    : state.config.isDaily && accuracy === 100
      ? 'Perfect daily!'
      : accuracy === 100 ? 'Perfect round!' : accuracy >= 80 ? 'Great work!' : accuracy >= 50 ? 'Getting there' : 'Keep practising';
  return (
    <ScrollView contentContainerStyle={styles.results}>
      <Text style={[styles.headline, { color: palette.text }]}>{headline}</Text>
      <View style={styles.tiles}>
        <StatTile title="Score" value={`${correct}/${answered}`} />
        <StatTile title="Accuracy" value={`${accuracy}%`} />
        <StatTile title="Best streak" value={String(state.bestStreak)} />
      </View>

      {nichest?.niche != null && (
        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text style={{ color: palette.text, fontSize: 18, fontWeight: '700' }}>Your nichest answer</Text>
          <View style={styles.inline}>
            <FlagImage flag={nichest.flag} width={60} height={40} />
            <Text style={{ color: palette.text, fontSize: 17, fontWeight: '600', flex: 1 }}>{nichest.name}</Text>
          </View>
          <NicheSummary score={nichest.niche} rank={nichest.nicheRank} total={catalog.rankedFlags} />
        </View>
      )}

      {state.config.isDaily && <DailyPacks state={state} />}

      {mistakes(state).length > 0 && (
        <View style={{ gap: 10, alignSelf: 'stretch' }}>
          <Text style={{ color: palette.text, fontSize: 18, fontWeight: '700' }}>Review these</Text>
          {mistakes(state).map((region) => (
            <View key={region.id} style={[styles.mistake, { backgroundColor: palette.card }]}>
              <FlagImage flag={region.flag} width={60} height={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontSize: 16, fontWeight: '600' }}>{region.name}</Text>
                {region.localName ? <Text style={{ color: palette.secondaryText }}>{region.localName}</Text> : null}
              </View>
              <ShelfButton {...sourceOf(state.pack.id, region)} />
            </View>
          ))}
        </View>
      )}

      <View style={{ gap: 10, alignSelf: 'stretch' }}>
        {onPlayAgain && <Button title="Play again" icon="reset" onPress={onPlayAgain} />}
        <Button title="Done" kind="bordered" onPress={onDone} />
      </View>
    </ScrollView>
  );
}

/**
 * After the daily challenge: today's flags grouped by the pack each comes from, with how
 * you did, and a way into each pack (Practise if you own it, Unlock if not).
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
      <Text style={{ color: palette.text, fontSize: 18, fontWeight: '700' }}>Today&apos;s flags by pack</Text>
      <Text style={{ color: palette.secondaryText, fontSize: 14, marginTop: -4 }}>
        Every flag came from a different corner of the catalogue. Practise the packs you liked.
      </Text>
      {[...groups].map(([packID, flags]) => <DailyPackRow key={packID} packID={packID} flags={flags} />)}
    </View>
  );
}

function DailyPackRow({ packID, flags }: { packID: string; flags: { region: Region; correct: boolean }[] }) {
  const palette = usePalette();
  const entry = catalogEntry(packID);
  const locked = useIsLocked(entry);
  if (!entry) return null;
  const level = entryLevel(entry);
  const open = () => {
    if (locked) {
      router.push({ pathname: '/paywall', params: { level: String(level) } });
    } else {
      router.back();
      router.push({ pathname: '/learn/pack/[id]', params: { id: packID } });
    }
  };
  return (
    <View style={[styles.card, { backgroundColor: palette.card, gap: 10 }]}>
      <View style={styles.inline}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: palette.text, fontSize: 16, fontWeight: '700' }} numberOfLines={2}>{entry.title}</Text>
          <View style={styles.inline}>
            <NicheBadge level={level} compact />
            <Text style={{ color: palette.secondaryText, fontSize: 12 }}>
              {flags.filter((f) => f.correct).length} of {flags.length} right
            </Text>
          </View>
        </View>
        <Button
          title={locked ? 'Unlock' : 'Practise'}
          icon={locked ? 'lock' : 'learn'}
          size="small"
          kind={locked ? 'bordered' : 'prominent'}
          onPress={open}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {flags.map(({ region, correct }) => (
          <View key={region.id} style={{ alignItems: 'center', gap: 4, width: 80 }} accessible accessibilityLabel={`${region.name}, ${correct ? 'right' : 'missed'}`}>
            <View>
              <FlagImage flag={region.flag} width={60} height={40} />
              <View style={{ position: 'absolute', right: -6, top: -6, backgroundColor: palette.card, borderRadius: 9 }}>
                <Icon name={correct ? 'checkmarkCircle' : 'xmarkCircle'} size={18} color={correct ? palette.success : palette.danger} />
              </View>
            </View>
            <Text style={{ color: palette.secondaryText, fontSize: 11, textAlign: 'center' }} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{region.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  question: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 16 },
  prompt: { fontSize: 17, fontWeight: '600' },
  bigName: { fontSize: 32, fontWeight: '800', textAlign: 'center' },
  nameList: { alignSelf: 'stretch', gap: 10 },
  flagGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  option: { borderRadius: 12, borderWidth: 2, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center' },
  flagOption: { width: 160, gap: 6, paddingVertical: 10 },
  input: { alignSelf: 'stretch', fontSize: 20, borderRadius: 12, padding: 14 },
  typeButtons: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  mapPrompt: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  results: { alignItems: 'center', gap: 24, padding: 16, paddingBottom: 48 },
  headline: { fontSize: 32, fontWeight: '800', marginTop: 16 },
  tiles: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  card: { alignSelf: 'stretch', gap: 12, padding: 14, borderRadius: 12 },
  mistake: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12 },
});
