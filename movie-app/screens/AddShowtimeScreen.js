import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet,
  KeyboardAvoidingView, Platform, Image, TextInput
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const AddShowtimeScreen = () => {
  const [movies, setMovies] = useState([]);
  const [halls, setHalls] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [selectedHall, setSelectedHall] = useState(null);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d;
  });
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ticketPrice, setTicketPrice] = useState('');
  const [promoPoster, setPromoPoster] = useState(null);
  const [promoDuration, setPromoDuration] = useState('24');
  const [enablePromo, setEnablePromo] = useState(false);

  const { apiBase } = useContext(AuthContext);
  const navigation = useNavigation();

  useEffect(() => {
    fetchAvailableMovies();
    fetchActiveHalls();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAvailableMovies();
      fetchActiveHalls();
    }, [])
  );

  const fetchAvailableMovies = async () => {
    try {
      const res = await axios.get(`${apiBase}/movies`);
      const nowShowing = res.data.filter(m => m.status === 'Now Showing');
      setMovies(nowShowing);
    } catch (err) {
      Alert.alert('Error', 'Failed to load movies');
    }
  };

  const fetchActiveHalls = async () => {
    try {
      const res = await axios.get(`${apiBase}/cinemahalls`);
      const activeHalls = res.data.filter(h => h.isActive);
      setHalls(activeHalls);
    } catch (err) {
      Alert.alert('Error', 'Failed to load halls');
    }
  };

  const pickPromoPoster = async () => {
    try {
      setPromoPoster(null);
    
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });
    
      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
      
        const newPromoPoster = {
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
          name: asset.fileName || `promo_${Date.now()}.jpg`,
        };

        setPromoPoster(newPromoPoster);
      
        setTimeout(() => {
          setPromoPoster(prev => ({ ...prev }));
        }, 100);
      
        console.log('✅ Promo poster selected:', newPromoPoster.uri);
      } else if (result.canceled) {
        console.log('User cancelled image selection');
      } else {
        console.error('No image data received');
        Alert.alert('Error', 'Failed to load image. Please try again.');
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowPicker(false);
    if (!selectedDate) return;

    const now = new Date();
    if (selectedDate <= now) {
      Alert.alert(
        'Invalid Time',
        'Showtimes must be scheduled for a future date and time. Please choose a time ahead of now.'
      );
      return;
    }
    setStartDate(selectedDate);
  };

  const handleCreate = async () => {
    if (!selectedMovie || !selectedHall) {
      return Alert.alert('Error', 'Please select a movie and a hall');
    }

    const parsedPrice = parseFloat(ticketPrice);
    if (!ticketPrice || isNaN(parsedPrice) || parsedPrice < 0) {
      return Alert.alert('Error', 'Please enter a valid ticket price');
    }

    const now = new Date();
    if (startDate <= now) {
      return Alert.alert('Error', 'Showtime must be scheduled for a future date and time');
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const formData = new FormData();

      formData.append('movie', selectedMovie._id);
      formData.append('hall', selectedHall._id);
      formData.append('startTime', startDate.toISOString());
      formData.append('ticketPrice', parsedPrice.toString());

      if (enablePromo && promoPoster) {
        formData.append('promoPoster', {
          uri: promoPoster.uri,
          type: 'image/jpeg',
          name: 'promo.jpg'
        });
        formData.append('promoDurationHours', promoDuration);
      }

      await axios.post(`${apiBase}/showtimes`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token
        }
      });

      Alert.alert('Success', 'Showtime created successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to create showtime');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.subHeaderText}>SCHEDULING</Text>
          <Text style={styles.headerText}>New Showtime</Text>
        </View>

        <Text style={styles.label}>SELECT MOVIE (Now Showing Only)</Text>
        <ScrollView horizontal style={styles.chipContainer}>
          {movies.map(movie => (
            <TouchableOpacity
              key={movie._id}
              style={[styles.chip, selectedMovie?._id === movie._id && styles.chipActive]}
              onPress={() => setSelectedMovie(movie)}
            >
              <Text style={selectedMovie?._id === movie._id ? styles.chipTextActive : styles.chipText}>
                {movie.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>SELECT HALL</Text>
        <ScrollView horizontal style={styles.chipContainer}>
          {halls.map(hall => (
            <TouchableOpacity
              key={hall._id}
              style={[styles.chip, selectedHall?._id === hall._id && styles.chipActive]}
              onPress={() => setSelectedHall(hall)}
            >
              <Text style={selectedHall?._id === hall._id ? styles.chipTextActive : styles.chipText}>
                {hall.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>START TIME</Text>
        <TouchableOpacity style={styles.timeButton} onPress={() => setShowPicker(true)}>
          <Text style={styles.timeText}>
            {startDate.toLocaleString('en-US', {
              weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
            })}
          </Text>
        </TouchableOpacity>

        {showPicker && (
          <DateTimePicker
            value={startDate}
            mode="datetime"
            display="default"
            minimumDate={new Date()}
            onChange={handleDateChange}
          />
        )}

        {/* Ticket Price */}
        <Text style={[styles.label, { marginTop: 10 }]}>TICKET PRICE</Text>
        <View style={styles.priceInputContainer}>
          <Text style={styles.currencySymbol}>$</Text>
          <TextInput
            style={styles.priceInput}
            value={ticketPrice}
            onChangeText={setTicketPrice}
            placeholder="0.00"
            placeholderTextColor="#555"
            keyboardType="decimal-pad"
          />
        </View>

        {/* Promotional Poster Section */}
        <View style={styles.promoSection}>
          <Text style={styles.label}>PROMOTIONAL POSTER (Optional)</Text>

          <Text style={styles.promoHint}>
            {enablePromo && promoDuration
              ? `Poster will appear on customer dashboard for ${promoDuration} hours`
              : 'Poster will appear on customer dashboard for the selected duration'}
          </Text>

          <View style={styles.promoToggleContainer}>
            <Text style={styles.promoLabel}>Enable Promo Poster</Text>
            <TouchableOpacity
              style={[styles.promoSwitch, enablePromo && styles.promoSwitchActive]}
              onPress={() => setEnablePromo(!enablePromo)}
            >
              <View style={[styles.promoSwitchKnob, enablePromo && styles.promoSwitchKnobActive]} />
            </TouchableOpacity>
          </View>

          {enablePromo && (
            <>
              <TouchableOpacity style={styles.promoPicker} onPress={pickPromoPoster}>
                {promoPoster ? (
                  <Image source={{ uri: promoPoster.uri }} style={styles.promoPreview} />
                ) : (
                  <View style={styles.promoPlaceholder}>
                    <Text style={styles.promoPlaceholderText}>📸 Upload Promo Poster</Text>
                    <Text style={styles.promoPlaceholderSub}>Recommended: 16:9 ratio</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.durationContainer}>
                <Text style={styles.durationLabel}>Display Duration (hours)</Text>
                <View style={styles.durationOptions}>
                  {[12, 24, 48, 72].map(hours => (
                    <TouchableOpacity
                      key={hours}
                      style={[styles.durationChip, promoDuration === hours.toString() && styles.durationChipActive]}
                      onPress={() => setPromoDuration(hours.toString())}
                    >
                      <Text style={[styles.durationChipText, promoDuration === hours.toString() && styles.durationChipTextActive]}>
                        {hours}h
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.disabledBtn]}
          onPress={handleCreate}
          disabled={loading}
        >
          <Text style={styles.submitText}>
            {loading ? 'CREATING...' : 'CREATE SHOWTIME'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111111' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { marginTop: 40, marginBottom: 30 },
  subHeaderText: { color: '#888', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  headerText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  label: { fontSize: 12, color: '#AAA', fontWeight: '700', marginBottom: 10, letterSpacing: 1 },
  fieldHint: { fontSize: 11, color: '#555', marginTop: -18, marginBottom: 25 },
  chipContainer: { flexDirection: 'row', marginBottom: 25 },
  chip: {
    backgroundColor: '#222', paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: 25, marginRight: 10
  },
  chipActive: { backgroundColor: '#FFFFFF' },
  chipText: { color: '#AAA', fontWeight: '600' },
  chipTextActive: { color: '#000', fontWeight: '700' },
  timeButton: {
    backgroundColor: '#222', padding: 18, borderRadius: 16, marginBottom: 6
  },
  timeText: { color: '#FFF', fontSize: 16, textAlign: 'center' },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 16,
    paddingHorizontal: 18,
    marginBottom: 30,
  },
  currencySymbol: {
    color: '#AAA',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  priceInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
    paddingVertical: 18,
  },
  submitBtn: {
    backgroundColor: '#E0E0E0', paddingVertical: 18, borderRadius: 12,
    alignItems: 'center', marginTop: 20
  },
  disabledBtn: { backgroundColor: '#555' },
  submitText: { color: '#000', fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },
  promoSection: { marginTop: 20, marginBottom: 20 },
  promoHint: { fontSize: 12, color: '#666', marginBottom: 16 },
  promoToggleContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  promoLabel: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  promoSwitch: { width: 50, height: 28, backgroundColor: '#333', borderRadius: 14, padding: 2 },
  promoSwitchActive: { backgroundColor: '#4ADE80' },
  promoSwitchKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF' },
  promoSwitchKnobActive: { transform: [{ translateX: 22 }] },
  promoPicker: { backgroundColor: '#1A1A1A', borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  promoPreview: { width: '100%', height: 180, resizeMode: 'cover' },
  promoPlaceholder: { height: 180, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#333', borderRadius: 16, borderStyle: 'dashed' },
  promoPlaceholderText: { color: '#888', fontSize: 16, marginBottom: 8 },
  promoPlaceholderSub: { color: '#555', fontSize: 12 },
  durationContainer: { marginTop: 8 },
  durationLabel: { color: '#AAA', fontSize: 12, marginBottom: 12 },
  durationOptions: { flexDirection: 'row', gap: 12 },
  durationChip: { paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#222', borderRadius: 25 },
  durationChipActive: { backgroundColor: '#FFF' },
  durationChipText: { color: '#AAA', fontWeight: '600' },
  durationChipTextActive: { color: '#000', fontWeight: '700' },
});

export default AddShowtimeScreen;