import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  clearAuthError, createAccount, isAppleSignInAvailable, isExpoGo, isGoogleSignInAvailable, resetPassword, signInWithApple,
  signInWithEmail, signInWithGoogle, useAuth,
} from '@/services/auth';
import { usePalette, useScheme } from '@/theme';

import { showMessage } from '@/services/dialogs';
import { Button, Caption, Section, SegmentedControl } from './ui';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { t } from '@/i18n';

/** Sign in with Apple, email, or Google where it's set up. */
export function SignInSection({ initialMode = 'signIn' }: { initialMode?: 'signIn' | 'create' }) {
  const palette = usePalette();
  const scheme = useScheme();
  const { isConfigured, isBusy, errorMessage } = useAuth();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    void isAppleSignInAvailable().then(setAppleAvailable);
  }, []);

  useEffect(() => {
    if (errorMessage) {
      showMessage(t('Something went wrong'), errorMessage);
      clearAuthError();
    }
  }, [errorMessage]);

  if (!isConfigured) {
    return (
      <Section header={t('Account')}>
        <Text style={[styles.text, { color: palette.secondaryText }]}>{t('Sign-in isn’t set up yet. Add your Firebase keys to a .env file (see .env.example and the setup guide). Everything else works without an account.')}</Text>
      </Section>
    );
  }

  const inputStyle = [styles.input, { backgroundColor: palette.fill, color: palette.text }];

  return (
    <Section
      header={t('Sign in')}
      footer={t('Signing in keeps your progress, favourites and achievements in sync across your devices.')}>
      <View style={styles.body}>
        {appleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={scheme === 'dark' ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={{ height: 48 }}
            onPress={() => void signInWithApple()}
          />
        )}
        {isGoogleSignInAvailable() ? (
          <Button title={t('Sign in with Google')} kind="bordered" busy={isBusy} onPress={() => void signInWithGoogle()} />
        ) : isExpoGo ? (
          <Caption>{t('Google sign-in needs a development build (it isn’t in Expo Go).')}</Caption>
        ) : null}

        <SegmentedControl
          options={[{ value: 'signIn', label: t('Sign in') }, { value: 'create', label: t('Create account') }]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'create' && (
          <TextInput inputAccessoryViewID={KEYBOARD_BAR} value={name} onChangeText={setName} placeholder={t('Name (optional)')} placeholderTextColor={palette.secondaryText} style={inputStyle} textContentType="name" />
        )}
        <TextInput inputAccessoryViewID={KEYBOARD_BAR}
          value={email}
          onChangeText={setEmail}
          placeholder={t('Email')}
          placeholderTextColor={palette.secondaryText}
          style={inputStyle}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextInput inputAccessoryViewID={KEYBOARD_BAR}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Password')}
          placeholderTextColor={palette.secondaryText}
          style={inputStyle}
          secureTextEntry
          textContentType={mode === 'create' ? 'newPassword' : 'password'}
        />
        <Button
          title={mode === 'create' ? t('Create account') : t('Sign in')}
          busy={isBusy}
          disabled={!email.trim() || password.length === 0}
          onPress={() => void (mode === 'create' ? createAccount(name, email, password) : signInWithEmail(email, password))}
        />
        {mode === 'signIn' && (
          <Button
            title={t('Forgot password?')}
            kind="plain"
            size="small"
            disabled={!email.trim()}
            onPress={async () => {
              if (await resetPassword(email)) showMessage(t('Check your email'), t('We sent a password reset link to {email}.', { email: email.trim() }));
            }}
          />
        )}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, padding: 16 },
  body: { padding: 16, gap: 12 },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 17 },
});
