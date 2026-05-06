import React, { useState, useContext, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet,
  KeyboardAvoidingView, Platform, Image, Switch, TextInput
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EditShowtimeScreen = () => {
  const { apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();
  const route = useRoute();
  const { showtime } = route.params;

  const [startDate, setStartDate] = useState(new Date(showtime.startTime));
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ticketPrice, setTicketPrice] = useState(
    showtime.ticketPrice != null ? showtime.ticketPrice.toString() : ''
  );

  const [enablePromo, setEnablePromo] = useState(showtime.isPromoActive || false);
  const [promoPoster, setPromoPoster] = useState(null);
  const [promoDuration, setPromoDuration] = useState('24');
  const [removeExistingPromo, setRemoveExistingPromo] = useState(false);

  const originalPromoPoster = showtime.promoPoster || null;
  const [existingPromoPoster, setExistingPromoPoster] = useState(showtime.promoPoster || null);
  const [existingExpiryDate, setExistingExpiryDate] = useState(showtime.promoExpiresAt || null);

  const pickPromoPoster = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      setPromoPoster(result.assets[0]);
      setRemoveExistingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setRemoveExistingPromo(true);
    setPromoPoster(null);
    setExistingPromoPoster(null);
    setEnablePromo(false);
  };

  const handleKeepPromo = () => {
    setRemoveExistingPromo(false);
    setPromoPoster(null);
    setExistingPromoPoster(originalPromoPoster);
    setEnablePromo(showtime.isPromoActive || false);
  };

  const formatExpiryDate = (date) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    });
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

  const handleUpdate = async () => {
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

      formData.append('startTime', startDate.toISOString());
      formData.append('ticketPrice', parsedPrice.toString());

      if (removeExistingPromo && !promoPoster) {
        formData.append('removePromo', 'true');
      } else if (promoPoster) {
        formData.append('promoPoster', {
          uri: promoPoster.uri,
          type: 'image/jpeg',
          name: 'promo.jpg'
        });
        formData.append('promoDurationHours', promoDuration);
      } else if (enablePromo && existingPromoPoster && !removeExistingPromo) {
        formData.append('keepExistingPromo', 'true');
      }

      await axios.put(`${apiBase}/showtimes/${showtime._id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token
        }
      });

      Alert.alert('Success', 'Showtime updated successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to update showtime');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.subHeaderText}>SCHEDULING</Text>
          <Text style={styles.headerText}>Edit Showtime</Text>
        </View>

        <Text style={styles.movieTitle}>{showtime.movie?.title}</Text>
        <Text style={styles.hallName}>Hall: {showtime.hall?.name}</Text>

        {/* Start Time Section */}
        <Text style={styles.label}>NEW START TIME</Text>
        <TouchableOpacity style={styles.timeButton} onPress={() => setShowPicker(true)}>
          <Text style={styles.timeText}>
            {startDate.toLocaleString('en-US', {
              weekday: 'short', month: 'short', day: 'numeric',
              hour: 'numeric', minute: '2-digit'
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

        {/* Divider */}
        <View style={styles.divider} />

        {/* Promotional Poster Section */}
        <View style={styles.promoSection}>
          <Text style={styles.label}>PROMOTIONAL POSTER</Text>
          <Text style={styles.promoHint}>
            Poster appears on customer dashboard. Customers can tap to book tickets directly.
          </Text>

          {existingPromoPoster && !removeExistingPromo && (
            <View style={styles.currentPromoContainer}>
              <Text style={styles.currentPromoLabel}>Current Promo Poster:</Text>
              <Image
                source={{ uri: existingPromoPoster }}
                style={styles.currentPromoImage}
              />
              {existingExpiryDate && (
                <Text style={styles.expiryInfo}>
                  Expires: {formatExpiryDate(existingExpiryDate)}
                </Text>
              )}

              <View style={styles.promoActionButtons}>
                <TouchableOpacity
                  style={[styles.promoActionBtn, styles.replaceBtn]}
                  onPress={pickPromoPoster}
                >
                  <Text style={styles.replaceBtnText}>Replace Poster</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.promoActionBtn, styles.removeBtn]}
                  onPress={handleRemovePromo}
                >
                  <Text style={styles.removeBtnText}>Remove Promo</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {existingPromoPoster && !removeExistingPromo && promoPoster && (
            <View style={styles.currentPromoContainer}>
              <Text style={styles.currentPromoLabel}>New Poster Preview:</Text>
              <Image source={{ uri: promoPoster.uri }} style={styles.currentPromoImage} />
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
            </View>
          )}

          {(!existingPromoPoster || removeExistingPromo) && (
            <>
              <View style={styles.promoToggleContainer}>
                <Text style={styles.promoLabel}>Enable Promo Poster</Text>
                <Switch
                  value={enablePromo}
                  onValueChange={setEnablePromo}
                  trackColor={{ false: '#333', true: '#4ADE80' }}
                  thumbColor="#FFF"
                />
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

              {removeExistingPromo && !enablePromo && (
                <View style={styles.promoRemovedMessage}>
                  <Text style={styles.promoRemovedText}>✓ Promo poster will be removed</Text>
                  <TouchableOpacity onPress={handleKeepPromo}>
                    <Text style={styles.undoText}>Undo</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.disabledBtn]}
          onPress={handleUpdate}
          disabled={loading}
        >
          <Text style={styles.submitText}>
            {loading ? 'UPDATING...' : 'UPDATE SHOWTIME'}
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
  movieTitle: { fontSize: 24, fontWeight: '800', color: '#FFF', marginBottom: 8 },
  hallName: { fontSize: 16, color: '#AAA', marginBottom: 30 },
  label: { fontSize: 12, color: '#AAA', fontWeight: '700', marginBottom: 10, letterSpacing: 1 },
  fieldHint: { fontSize: 11, color: '#555', marginTop: -18, marginBottom: 25 },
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
  divider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 20,
  },
  promoSection: { marginBottom: 30 },
  promoHint: { fontSize: 12, color: '#666', marginBottom: 20, lineHeight: 16 },
  currentPromoContainer: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  currentPromoLabel: {
    color: '#AAA',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  currentPromoImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 12,
  },
  expiryInfo: {
    color: '#FF9F0A',
    fontSize: 12,
    marginBottom: 16,
  },
  promoActionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  promoActionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  replaceBtn: { backgroundColor: '#333' },
  replaceBtnText: { color: '#FFF', fontWeight: '600' },
  removeBtn: { backgroundColor: '#450A0A' },
  removeBtnText: { color: '#FF453A', fontWeight: '600' },
  promoToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  promoLabel: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  promoPicker: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  promoPreview: { width: '100%', height: 180, resizeMode: 'cover' },
  promoPlaceholder: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 16,
    borderStyle: 'dashed',
  },
  promoPlaceholderText: { color: '#888', fontSize: 16, marginBottom: 8 },
  promoPlaceholderSub: { color: '#555', fontSize: 12 },
  durationContainer: { marginTop: 8, marginBottom: 20 },
  durationLabel: { color: '#AAA', fontSize: 12, marginBottom: 12 },
  durationOptions: { flexDirection: 'row', gap: 12 },
  durationChip: {
    paddingHorizontal: 20, paddingVertical: 10,
    backgroundColor: '#222', borderRadius: 25,
  },
  durationChipActive: { backgroundColor: '#FFF' },
  durationChipText: { color: '#AAA', fontWeight: '600' },
  durationChipTextActive: { color: '#000', fontWeight: '700' },
  promoRemovedMessage: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1A3A1A',
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
  },
  promoRemovedText: { color: '#4ADE80', fontSize: 13 },
  undoText: { color: '#FFF', fontWeight: '700', textDecorationLine: 'underline' },
  submitBtn: {
    backgroundColor: '#E0E0E0',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20
  },
  disabledBtn: { backgroundColor: '#555' },
  submitText: { color: '#000', fontSize: 14, fontWeight: '700', letterSpacing: 0.5 }
});

export default EditShowtimeScreen;