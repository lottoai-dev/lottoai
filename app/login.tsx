// app/login.tsx
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as ExpoLinking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { Text, TextInput } from '../components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from '../lib/emblems';
import { softHaptic } from '../lib/haptics';
import { unregisterGuestPushToken } from '../lib/push-token';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/theme';

type Mode = 'login' | 'register' | 'forgot';

const GOOGLE_WEB_CLIENT_ID =
  '775120851198-fkplgqbpkljuf173g63d5ivpr6mt2c5o.apps.googleusercontent.com';
const GOOGLE_IOS_CLIENT_ID =
  '775120851198-e7vqla2tctm62lkccaiqtcir6sbm4ter.apps.googleusercontent.com';

const TERMS_URL = 'https://getlottoai.app/legal#terms';
const PRIVACY_URL = 'https://getlottoai.app/legal';

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ message?: string; mode?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  const [mode, setMode] = useState<Mode>(params.mode === 'register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      iosClientId: GOOGLE_IOS_CLIENT_ID,
      scopes: ['email', 'profile'],
    });
  }, []);

  useEffect(() => {
    // Apple girişi sadece iOS'ta ve native modül build'e dahilse kullanılabilir.
    // Bu kontrol sayesinde Android'de veya eski build'lerde buton hiç görünmez.
    if (Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync()
        .then(setAppleAvailable)
        .catch(() => setAppleAvailable(false));
    }
  }, []);

  useEffect(() => {
    const msg = typeof params.message === 'string' ? params.message : null;
    if (msg) setSuccessMessage(msg);
  }, [params.message]);

  const resetState = () => {
    setError(null);
    setSuccessMessage(null);
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;

      console.log('[GoogleSignIn] type:', userInfo.type);
      console.log('[GoogleSignIn] has idToken:', Boolean(idToken));
      console.log('[GoogleSignIn] user:', userInfo.data?.user?.email ?? null);

      if (!idToken) {
        console.warn('[GoogleSignIn] idToken missing:', JSON.stringify(userInfo));
        setError('Google girişi başarısız. Tekrar dene.');
        return;
      }

      // iOS native SDK id_token'a nonce koyar; custom nonce veremediğimiz için
      // Supabase Dashboard → Google → "Skip nonce checks" açık olmalı.
      await unregisterGuestPushToken();
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });

      if (error) {
        console.error('[GoogleSignIn] Supabase error:', error.message, error);
        setError('Google ile giriş yapılamadı. Tekrar dene.');
        return;
      }

      console.log('[GoogleSignIn] Supabase OK, user:', data.user?.id ?? null);
      router.canGoBack() ? router.back() : router.replace('/(tabs)/home');

    } catch (err: any) {
      console.error('[GoogleSignIn] catch:', err?.code ?? err?.name, err?.message ?? err);
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) {
          // kullanıcı iptal etti
        } else if (err.code === statusCodes.IN_PROGRESS) {
          setError('Giriş işlemi zaten devam ediyor.');
        } else if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setError('Google Play Servisleri kullanılamıyor.');
        } else {
          setError('Google ile giriş yapılamadı. Tekrar dene.');
        }
      } else {
        setError('Bir sorun oluştu. Tekrar dene.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setAppleLoading(true);
    setError(null);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        setError('Apple girişi başarısız. Tekrar dene.');
        return;
      }

      await unregisterGuestPushToken();
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
      });

      if (error) {
        setError('Apple ile giriş yapılamadı. Tekrar dene.');
        return;
      }

      router.canGoBack() ? router.back() : router.replace('/(tabs)/home');

    } catch (err: any) {
      if (err?.code === 'ERR_REQUEST_CANCELED') {
        // kullanıcı iptal etti — sessizce geç
      } else {
        setError('Apple ile giriş yapılamadı. Tekrar dene.');
      }
    } finally {
      setAppleLoading(false);
    }
  };

  const handleSubmit = async () => {
    resetState();

    if (!email.trim()) {
      setError('E-posta boş bırakılamaz.');
      return;
    }
    if (mode !== 'forgot' && !password.trim()) {
      setError('Şifre boş bırakılamaz.');
      return;
    }
    if (mode !== 'forgot' && password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await unregisterGuestPushToken();
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            setError('E-posta veya şifre hatalı.');
          } else if (error.message.includes('Email not confirmed')) {
            setError('E-posta adresin doğrulanmamış. Gelen kutunu kontrol et.');
          } else {
            setError('Giriş yapılamadı. Lütfen tekrar dene.');
          }
          return;
        }
        router.canGoBack() ? router.back() : router.replace('/(tabs)/home');

      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          if (error.message.includes('already registered')) {
            setError('Bu e-posta adresi zaten kayıtlı.');
          } else if (error.message.includes('Password should be')) {
            setError('Şifre en az 6 karakter olmalıdır.');
          } else {
            setError('Kayıt olunamadı. Lütfen tekrar dene.');
          }
          return;
        }
        // Supabase, e-posta zaten kayıtlıysa güvenlik gereği HATA DÖNDÜRMEZ —
        // "başarılıymış gibi" bir cevap verir ama identities listesi boş gelir.
        const identities = data?.user?.identities ?? [];
        if (identities.length === 0) {
          setError('Bu e-posta adresi zaten kayıtlı.');
          return;
        }
        setSuccessMessage('Hesabın oluşturuldu! E-posta adresine bir doğrulama bağlantısı gönderdik. Doğruladıktan sonra giriş yapabilirsin.');
        setMode('login');
        setPassword('');

      } else if (mode === 'forgot') {
        const redirectTo = ExpoLinking.createURL('auth/callback');
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        });
        if (error) {
          setError('Şifre sıfırlama maili gönderilemedi. E-posta adresini kontrol et.');
          return;
        }
        setSuccessMessage('Şifre sıfırlama bağlantısı e-posta adresine gönderildi. Gelen kutunu kontrol et.');
        setMode('login');
        setEmail('');
        setPassword('');
      }
    } catch {
      setError('Bir sorun oluştu. İnternet bağlantını kontrol et.');
    } finally {
      setLoading(false);
    }
  };

  const titles: Record<Mode, string> = {
    login: 'Hoş Geldin!',
    register: 'Hesap Oluştur',
    forgot: 'Şifremi Unuttum',
  };

  const subtitles: Record<Mode, string> = {
    login: 'Lota AI, filtreli kolon ve geçmiş performansı kullan',
    register: 'Ücretsiz hesapla Lota AI ve filtreli kolon açılır',
    forgot: 'E-postanı gir, sıfırlama bağlantısı gönderelim',
  };

  const buttonLabels: Record<Mode, string> = {
    login: 'Giriş Yap',
    register: 'Kayıt Ol',
    forgot: 'Sıfırlama Maili Gönder',
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    backButton: {
      position: 'absolute',
      top: insets.top + 8,
      left: 16,
      zIndex: 10,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: insets.top + 60,
      paddingBottom: insets.bottom + 32,
    },
    hero: {
      alignItems: 'center',
      marginBottom: 36,
    },
    
    title: {
      fontFamily: theme.font.bold,
      fontSize: 26,
      color: c.text,
      marginBottom: 6,
    },
    subtitle: {
      fontFamily: theme.font.regular,
      fontSize: 15,
      color: c.text2,
      textAlign: 'center',
    },
    form: {
      gap: 4,
    },
    label: {
      fontFamily: theme.font.semibold,
      fontSize: 13,
      color: c.text2,
      marginBottom: 6,
      marginTop: 12,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderRadius: 999,
      paddingHorizontal: 18,
      height: 52,
    },
    inputWrapperFocused: {
      backgroundColor: c.elevated,
    },
    input: {
      flex: 1,
      fontFamily: theme.font.regular,
      fontSize: 15,
      color: c.text,
    },
    eyeButton: { padding: 4 },
    errorBox: {
      backgroundColor: c.dangerSoft,
      borderRadius: 16,
      padding: 14,
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    errorText: {
      fontFamily: theme.font.medium,
      color: c.danger,
      fontSize: 14,
      flex: 1,
      lineHeight: 20,
    },
    successBox: {
      backgroundColor: c.brandSoft,
      borderRadius: 16,
      padding: 14,
      marginTop: 12,
    },
    successText: {
      fontFamily: theme.font.medium,
      color: c.brand,
      fontSize: 14,
      lineHeight: 20,
    },
    submitButton: {
      backgroundColor: c.brand,
      borderRadius: 999,
      height: 54,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 20,
    },
    submitButtonDisabled: { opacity: 0.6 },
    submitButtonText: {
      fontFamily: theme.font.semibold,
      color: c.brandText,
      fontSize: 16,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 20,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: c.hairline },
    dividerText: {
      fontFamily: theme.font.medium,
      fontSize: 13,
      color: c.text3,
    },
    googleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: c.surface,
      borderRadius: 999,
      height: 54,
      marginTop: 12,
    },
    googleButtonDisabled: { opacity: 0.6 },
    googleLetter: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: '#4285F4',
      alignItems: 'center',
      justifyContent: 'center',
    },
    googleLetterText: {
      color: '#fff',
      fontSize: 12,
      fontFamily: theme.font.bold,
    },
    googleButtonText: {
      fontFamily: theme.font.semibold,
      color: c.text,
      fontSize: 15,
    },
    appleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: '#FFFFFF',
      borderRadius: 999,
      height: 54,
      marginTop: 12,
    },
    appleButtonDisabled: { opacity: 0.6 },
    appleButtonText: {
      fontFamily: theme.font.semibold,
      color: '#000000',
      fontSize: 15,
    },
    footer: {
      marginTop: 28,
      gap: 14,
      alignItems: 'center',
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    switchText: {
      fontFamily: theme.font.regular,
      fontSize: 14,
      color: c.text2,
    },
    switchLink: {
      fontFamily: theme.font.bold,
      fontSize: 14,
      color: c.brand,
    },
    forgotText: {
      fontFamily: theme.font.medium,
      fontSize: 14,
      color: c.text3,
    },
    guestText: {
      fontFamily: theme.font.medium,
      fontSize: 13,
      color: c.text3,
      textDecorationLine: 'underline',
    },
    consentText: {
      fontFamily: theme.font.regular,
      fontSize: 12.5,
      color: c.text3,
      textAlign: 'center',
      lineHeight: 18,
      marginTop: 14,
    },
    consentLink: {
      fontFamily: theme.font.semibold,
      color: c.text2,
      textDecorationLine: 'underline',
    },
  });

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Pressable
        style={s.backButton}
        onPress={() => {
          softHaptic();
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/home');
        }}
      >
        <Ionicons name="arrow-back" size={20} color={c.text2} />
      </Pressable>

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={s.hero}>
        <BrandMark size={72} />
          <Text style={s.title}>{titles[mode]}</Text>
          <Text style={s.subtitle}>{subtitles[mode]}</Text>
        </View>

        {/* Form */}
        <View style={s.form}>
          <Text style={s.label}>E-POSTA</Text>
          <View style={s.inputWrapper}>
            <TextInput
              style={s.input}
              placeholder="ornek@email.com"
              placeholderTextColor={c.text3}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {mode !== 'forgot' && (
            <>
              <Text style={s.label}>ŞİFRE</Text>
              <View style={s.inputWrapper}>
                <TextInput
                  style={s.input}
                  placeholder="En az 6 karakter"
                  placeholderTextColor={c.text3}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!passwordVisible}
                  autoCapitalize="none"
                />
                <Pressable style={s.eyeButton} onPress={() => { softHaptic(); setPasswordVisible(!passwordVisible); }}>
                  <Ionicons
                    name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={c.text3}
                  />
                </Pressable>
              </View>
            </>
          )}

          {error && (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={c.danger} />
              <Text style={s.errorText}>{error}</Text>
            </View>
          )}

          {successMessage && (
            <View style={s.successBox}>
              <Text style={s.successText}>{successMessage}</Text>
            </View>
          )}

          {mode !== 'forgot' && (
            <Text style={s.consentText}>
              {mode === 'register' ? 'Kayıt olarak' : 'Giriş yaparak veya hesap oluşturarak'}{' '}
              <Text style={s.consentLink} onPress={() => { softHaptic(); Linking.openURL(TERMS_URL); }}>
                Kullanım Koşulları
              </Text>
              {"'"}nı ve{' '}
              <Text style={s.consentLink} onPress={() => { softHaptic(); Linking.openURL(PRIVACY_URL); }}>
                Gizlilik Politikası
              </Text>
              {"'"}nı kabul etmiş, 18 yaşından büyük olduğunu beyan etmiş olursun.
            </Text>
          )}

          <Pressable
            style={[s.submitButton, loading && s.submitButtonDisabled]}
            onPress={() => { softHaptic(); handleSubmit(); }}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={c.brandText} />
              : <Text style={s.submitButtonText}>{buttonLabels[mode]}</Text>
            }
          </Pressable>

          {mode !== 'forgot' && (
            <>
              <View style={s.dividerRow}>
                <View style={s.dividerLine} />
                <Text style={s.dividerText}>veya</Text>
                <View style={s.dividerLine} />
              </View>

              <Pressable
                style={[s.googleButton, googleLoading && s.googleButtonDisabled]}
                onPress={() => { softHaptic(); handleGoogleSignIn(); }}
                disabled={googleLoading}
              >
                {googleLoading
                  ? <ActivityIndicator color={c.text} />
                  : (
                    <>
                      <Ionicons name="logo-google" size={20} color="#4285F4" />
                      <Text style={s.googleButtonText}>Google ile devam et</Text>
                    </>
                  )
                }
              </Pressable>

              {appleAvailable && (
                <Pressable
                  style={[s.appleButton, appleLoading && s.appleButtonDisabled]}
                  onPress={() => { softHaptic(); handleAppleSignIn(); }}
                  disabled={appleLoading}
                >
                  {appleLoading
                    ? <ActivityIndicator color="#000000" />
                    : (
                      <>
                        <Ionicons name="logo-apple" size={20} color="#000000" />
                        <Text style={s.appleButtonText}>Apple ile devam et</Text>
                      </>
                    )
                  }
                </Pressable>
              )}
            </>
          )}
        </View>

        {/* Footer */}
        <View style={s.footer}>
          {mode === 'login' && (
            <>
              <View style={s.switchRow}>
                <Text style={s.switchText}>Hesabın yok mu?</Text>
                <Pressable onPress={() => { softHaptic(); setMode('register'); resetState(); }}>
                  <Text style={s.switchLink}>Kayıt Ol</Text>
                </Pressable>
              </View>
              <Pressable onPress={() => { softHaptic(); setMode('forgot'); resetState(); }}>
                <Text style={s.forgotText}>Şifremi unuttum</Text>
              </Pressable>
            </>
          )}

          {mode === 'register' && (
            <View style={s.switchRow}>
              <Text style={s.switchText}>Zaten hesabın var mı?</Text>
              <Pressable onPress={() => { softHaptic(); setMode('login'); resetState(); }}>
                <Text style={s.switchLink}>Giriş Yap</Text>
              </Pressable>
            </View>
          )}

          {mode === 'forgot' && (
            <Pressable onPress={() => { softHaptic(); setMode('login'); resetState(); }}>
              <Text style={s.switchLink}>Giriş ekranına dön</Text>
            </Pressable>
          )}

          {mode !== 'forgot' && (
            <Pressable onPress={() => {
              softHaptic();
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/home');
            }}>
              <Text style={s.guestText}>Şimdilik devam et, giriş yapma</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}