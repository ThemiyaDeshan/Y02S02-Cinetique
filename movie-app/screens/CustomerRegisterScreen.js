import { useNavigation } from '@react-navigation/native';
import { useContext, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { AuthContext } from '../context/AuthContext';

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  const map = [
    { label: 'Weak', color: '#FF4C4C' },
    { label: 'Fair', color: '#FF9800' },
    { label: 'Good', color: '#FFC107' },
    { label: 'Strong', color: '#4CAF50' },
    { label: 'Very Strong', color: '#00BCD4' },
  ];
  return { score, ...map[score] };
};

const CustomerRegisterScreen = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);

  const [errors, setErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const { register } = useContext(AuthContext);
  const navigation = useNavigation();

  const strength = getPasswordStrength(password);

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors = { name: '', email: '', password: '', confirmPassword: '' };
    let valid = true;

    if (!name.trim()) {
      newErrors.name = 'Full name is required.';
      valid = false;
    } else if (name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters.';
      valid = false;
    }

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
      valid = false;
    }

    if (!password) {
      newErrors.password = 'Password is required.';
      valid = false;
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.';
      valid = false;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
      valid = false;
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const clearFieldError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      await register(name.trim(), email.trim().toLowerCase(), password);

      Alert.alert(
        'Account Created!',
        'Your account has been created. Please sign in to continue.',
        [
          {
            text: 'Go to Login',
            onPress: () => {
              setName('');
              setEmail('');
              setPassword('');
              setConfirmPassword('');
              navigation.navigate('Login');
            },
          },
        ]
      );
    } catch (err) {
      let errorMessage = 'Something went wrong. Please try again.';

      const status = err.response?.status;
      const serverMsg = err.response?.data?.msg;

      if (err.message === 'Network Error') {
        errorMessage = 'Cannot reach the server. Please check your connection.';
      } else if (status === 400) {
        errorMessage = serverMsg || 'Registration failed. Please check your details.';
      } else if (status === 422) {
        errorMessage = serverMsg || 'Invalid input. Please review your details.';
      } else if (status >= 500) {
        errorMessage = 'Server error. Please try again in a moment.';
      } else if (serverMsg) {
        errorMessage = serverMsg;
      }

      Alert.alert('Registration Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.eyebrow}>JOIN THE COLLECTIVE</Text>
        <Text style={styles.title}>Create Account</Text>

        <View style={styles.card}>
          {/* ── Full Name ── */}
          <Text style={styles.label}>FULL NAME</Text>
          <View
            style={[
              styles.inputWrapper,
              errors.name ? styles.inputError : null,
            ]}
          >
            <Text style={styles.inputIcon}>👤</Text>
            <TextInput
              style={styles.input}
              placeholder="John Doe"
              placeholderTextColor="#555"
              value={name}
              onChangeText={(v) => {
                setName(v);
                clearFieldError('name');
              }}
              autoCapitalize="words"
            />
          </View>
          {errors.name ? (
            <Text style={styles.errorText}>⚠ {errors.name}</Text>
          ) : null}

          {/* ── Email ── */}
          <Text style={[styles.label, { marginTop: 20 }]}>EMAIL ADDRESS</Text>
          <View
            style={[
              styles.inputWrapper,
              errors.email ? styles.inputError : null,
            ]}
          >
            <Text style={styles.inputIcon}>@</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#555"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                clearFieldError('email');
              }}
            />
          </View>
          {errors.email ? (
            <Text style={styles.errorText}>⚠ {errors.email}</Text>
          ) : null}

          {/* ── Password ── */}
          <Text style={[styles.label, { marginTop: 20 }]}>PASSWORD</Text>
          <View
            style={[
              styles.inputWrapper,
              errors.password ? styles.inputError : null,
            ]}
          >
            <Text style={styles.inputIcon}>🔒</Text>
            <TextInput
              style={styles.input}
              placeholder="Min. 8 characters"
              placeholderTextColor="#555"
              secureTextEntry={!isPasswordVisible}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                clearFieldError('password');
              }}
            />
            <TouchableOpacity
              onPress={() => setIsPasswordVisible((v) => !v)}
              style={styles.eyeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.eyeIcon}>
                {isPasswordVisible ? '🙈' : '👁️'}
              </Text>
            </TouchableOpacity>
          </View>
          {errors.password ? (
            <Text style={styles.errorText}>⚠ {errors.password}</Text>
          ) : null}

          {/* Password Strength Meter */}
          {password.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthBars}>
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.strengthBar,
                      {
                        backgroundColor:
                          i < strength.score ? strength.color : '#333',
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.strengthLabel, { color: strength.color }]}>
                {strength.label}
              </Text>
            </View>
          )}

          {/* ── Confirm Password ── */}
          <Text style={[styles.label, { marginTop: 20 }]}>
            CONFIRM PASSWORD
          </Text>
          <View
            style={[
              styles.inputWrapper,
              errors.confirmPassword ? styles.inputError : null,
              confirmPassword && confirmPassword === password
                ? styles.inputSuccess
                : null,
            ]}
          >
            <Text style={styles.inputIcon}>🔒</Text>
            <TextInput
              style={styles.input}
              placeholder="Re-enter password"
              placeholderTextColor="#555"
              secureTextEntry={!isConfirmVisible}
              value={confirmPassword}
              onChangeText={(v) => {
                setConfirmPassword(v);
                clearFieldError('confirmPassword');
              }}
            />
            <TouchableOpacity
              onPress={() => setIsConfirmVisible((v) => !v)}
              style={styles.eyeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.eyeIcon}>
                {isConfirmVisible ? '🙈' : '👁️'}
              </Text>
            </TouchableOpacity>
          </View>
          {errors.confirmPassword ? (
            <Text style={styles.errorText}>⚠ {errors.confirmPassword}</Text>
          ) : confirmPassword && confirmPassword === password ? (
            <Text style={styles.successText}>✓ Passwords match</Text>
          ) : null}

          {/* ── Password Requirements ── */}
          <View style={styles.requirementsBox}>
            <Text style={styles.reqTitle}>PASSWORD REQUIREMENTS</Text>
            <RequirementRow met={password.length >= 8} text="At least 8 characters" />
            <RequirementRow met={/[A-Z]/.test(password)} text="One uppercase letter" />
            <RequirementRow met={/[0-9]/.test(password)} text="One number" />
            <RequirementRow met={/[^A-Za-z0-9]/.test(password)} text="One special character" />
          </View>

          {/* ── Submit ── */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.buttonText}>CREATE ACCOUNT</Text>
            )}
          </TouchableOpacity>

          {/* ── Footer ── */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.link}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ── Small helper component ───────────────────────────────────────────────────
const RequirementRow = ({ met, text }) => (
  <View style={reqStyles.row}>
    <Text style={[reqStyles.icon, { color: met ? '#4CAF50' : '#555' }]}>
      {met ? '✓' : '○'}
    </Text>
    <Text style={[reqStyles.text, { color: met ? '#AAAAAA' : '#555' }]}>
      {text}
    </Text>
  </View>
);

const reqStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  icon: { fontSize: 12, marginRight: 8, width: 14 },
  text: { fontSize: 12 },
});

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#111111',
  },
  eyebrow: {
    color: '#666666',
    fontSize: 12,
    marginTop: 15,
    letterSpacing: 1.5,
    fontWeight: '600',
    marginBottom: 5,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 28,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  card: {
    backgroundColor: '#1C1C1C',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  label: {
    color: '#888888',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 10,
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 56,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: '#FF4C4C',
  },
  inputSuccess: {
    borderColor: '#4CAF50',
  },
  inputIcon: {
    fontSize: 15,
    marginRight: 10,
    color: '#666',
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
  },
  eyeButton: {
    paddingLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeIcon: {
    fontSize: 18,
  },
  errorText: {
    color: '#FF4C4C',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  successText: {
    color: '#4CAF50',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },

  // Strength meter
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 10,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 4,
    flex: 1,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    minWidth: 70,
    textAlign: 'right',
  },

  // Requirements box
  requirementsBox: {
    backgroundColor: '#222',
    borderRadius: 10,
    padding: 14,
    marginTop: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2E2E2E',
  },
  reqTitle: {
    color: '#555',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },

  button: {
    backgroundColor: '#EAEAEA',
    padding: 18,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 28,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#888888',
    fontSize: 14,
  },
  link: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});

export default CustomerRegisterScreen;