import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const SeatSelectionScreen = () => {
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [pendingSeats, setPendingSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showtime, setShowtime] = useState(null);
  const [hall, setHall] = useState(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [slipImage, setSlipImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const navigation = useNavigation();
  const route = useRoute();
  const { showtimeId } = route.params;
  const { apiBase, user } = useContext(AuthContext);

  useEffect(() => {
    fetchData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [showtimeId])
  );

  const fetchData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const [seatsRes, showtimeRes] = await Promise.all([
        axios.get(`${apiBase}/bookings/seats/${showtimeId}`, {
          headers: { 'x-auth-token': token }
        }),
        axios.get(`${apiBase}/showtimes`)
      ]);

      const showtimeData = showtimeRes.data.find(s => s._id === showtimeId);
      setShowtime(showtimeData);
      setHall(seatsRes.data.hall);

      setBookedSeats(seatsRes.data.bookedSeats || []);
      setPendingSeats(seatsRes.data.pendingSeats || []);

      const { rows, columns } = seatsRes.data.hall;
      const seatGrid = [];
      const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

      for (let i = 0; i < rows; i++) {
        const row = [];
        for (let j = 1; j <= columns; j++) {
          const seatId = `${rowLetters[i]}${j}`;
          let status = 'available';

          if (seatsRes.data.bookedSeats?.includes(seatId)) status = 'booked';
          else if (seatsRes.data.pendingSeats?.includes(seatId)) status = 'pending';

          row.push({ id: seatId, row: rowLetters[i], number: j, status });
        }
        seatGrid.push(row);
      }

      setSeats(seatGrid);
    } catch (err) {
      console.error('Fetch data error:', err);
      Alert.alert('Error', 'Failed to load seat data');
    } finally {
      setLoading(false);
    }
  };

  const seatPrice = showtime?.ticketPrice ?? 0;

  const calculateTotal = () => selectedSeats.length * seatPrice;

  const toggleSeat = (seat) => {
    if (seat.status !== 'available') {
      if (seat.status === 'booked') Alert.alert('Not Available', 'This seat is already booked');
      else if (seat.status === 'pending') Alert.alert('Pending', 'This seat is pending verification');
      return;
    }
    const isSelected = selectedSeats.find(s => s.id === seat.id);
    setSelectedSeats(
      isSelected
        ? selectedSeats.filter(s => s.id !== seat.id)
        : [...selectedSeats, seat]
    );
  };

  const getSeatColor = (status, isSelected) => {
    if (isSelected) return '#E0E0E0';
    switch (status) {
      case 'booked':  return '#FF453A';
      case 'pending': return '#FF9F0A';
      default:        return '#2C2C2E';
    }
  };

  const proceedToPayment = () => {
    if (selectedSeats.length === 0) {
      Alert.alert('No Seats', 'Please select at least one seat');
      return;
    }
    setPaymentModalVisible(true);
  };

  const handleOnlinePayment = () => {
    Alert.alert('Coming Soon', 'Online payments will be added in the future');
    setPaymentModalVisible(false);
  };

  const pickSlipImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setSlipImage(result.assets[0]);
  };

  const submitSlipBooking = async () => {
    if (!slipImage) {
      Alert.alert('Error', 'Please upload your payment slip');
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append('showtimeId', showtimeId);
    formData.append('seats', JSON.stringify(selectedSeats.map(s => ({
      row: s.row,
      number: s.number,
      seatId: s.id
    }))));
    formData.append('totalAmount', calculateTotal().toString());
    formData.append('paymentMethod', 'slip');
    formData.append('slipImage', {
      uri: slipImage.uri,
      type: 'image/jpeg',
      name: 'slip.jpg'
    });

    try {
      const token = await AsyncStorage.getItem('token');
      await axios.post(`${apiBase}/bookings`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token
        }
      });

      Alert.alert('Success', 'Booking submitted! Please wait for admin verification.', [
        { text: 'OK', onPress: () => navigation.navigate('MyBookings') }
      ]);
      setPaymentModalVisible(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.movieTitle}>{showtime?.movie?.title}</Text>
        <Text style={styles.hallInfo}>{hall?.name} • {showtime?.movie?.duration} mins</Text>
        <Text style={styles.timeInfo}>
          {new Date(showtime?.startTime).toLocaleString()}
        </Text>
        {seatPrice > 0 && (
          <Text style={styles.priceInfo}>🎟 ${seatPrice.toFixed(2)} per seat</Text>
        )}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#2C2C2E' }]} /><Text style={styles.legendText}>Available</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#E0E0E0' }]} /><Text style={styles.legendText}>Selected</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#FF9F0A' }]} /><Text style={styles.legendText}>Pending</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#FF453A' }]} /><Text style={styles.legendText}>Booked</Text></View>
      </View>

      {/* Screen indicator */}
      <View style={styles.screenContainer}>
        <View style={styles.screen} />
        <Text style={styles.screenText}>SCREEN</Text>
      </View>

      {/* Seat Grid */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.seatGrid}>
            {seats.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.seatRow}>
                <Text style={styles.rowLabel}>{row[0]?.row}</Text>
                {row.map((seat, colIndex) => (
                  <TouchableOpacity
                    key={colIndex}
                    style={[
                      styles.seat,
                      { backgroundColor: getSeatColor(seat.status, selectedSeats.some(s => s.id === seat.id)) }
                    ]}
                    onPress={() => toggleSeat(seat)}
                  >
                    <Text style={styles.seatNumber}>{seat.number}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View>
          <Text style={styles.selectedCount}>{selectedSeats.length} seat{selectedSeats.length !== 1 ? 's' : ''} selected</Text>
          <Text style={styles.totalAmount}>Total: ${calculateTotal().toFixed(2)}</Text>
        </View>
        <TouchableOpacity style={styles.proceedBtn} onPress={proceedToPayment}>
          <Text style={styles.proceedBtnText}>PROCEED TO PAYMENT</Text>
        </TouchableOpacity>
      </View>

      {/* Payment Modal */}
      <Modal visible={paymentModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Payment</Text>

            {/* Booking summary */}
            <View style={styles.bookingSummary}>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Seats  </Text>
                <Text style={styles.summaryValue}>{selectedSeats.map(s => s.id).join(', ')}</Text>
              </Text>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Price per seat  </Text>
                <Text style={styles.summaryValue}>${seatPrice.toFixed(2)}</Text>
              </Text>
              <View style={styles.summaryDivider} />
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total  </Text>
                <Text style={styles.summaryTotal}>${calculateTotal().toFixed(2)}</Text>
              </Text>
            </View>

            <TouchableOpacity style={styles.paymentOption} onPress={handleOnlinePayment}>
              <Text style={styles.paymentOptionText}>💳 Pay Online</Text>
              <Text style={styles.comingSoonText}>Coming Soon</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.paymentOption} onPress={pickSlipImage}>
              <Text style={styles.paymentOptionText}>📎 Upload Payment Slip</Text>
              {slipImage && <Text style={styles.fileSelected}>✓ File selected</Text>}
            </TouchableOpacity>

            {slipImage && (
              <Image source={{ uri: slipImage.uri }} style={styles.slipPreview} />
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setPaymentModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, submitting && styles.disabledBtn]}
                onPress={submitSlipBooking}
                disabled={submitting}
              >
                <Text style={styles.confirmBtnText}>
                  {submitting ? 'SUBMITTING...' : 'CONFIRM BOOKING'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' },
  header: {
    padding: 20, paddingTop: 60,
    backgroundColor: '#1C1C1E',
    borderBottomWidth: 1, borderBottomColor: '#2C2C2E'
  },
  movieTitle: { fontSize: 24, fontWeight: '800', color: '#FFF' },
  hallInfo: { fontSize: 14, color: '#888', marginTop: 4 },
  timeInfo: { fontSize: 13, color: '#AAA', marginTop: 2 },
  priceInfo: { fontSize: 13, color: '#A3E635', marginTop: 6, fontWeight: '600' },
  legend: {
    flexDirection: 'row', justifyContent: 'space-around',
    padding: 16, backgroundColor: '#111'
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendColor: { width: 20, height: 20, borderRadius: 4 },
  legendText: { color: '#AAA', fontSize: 12 },
  screenContainer: { alignItems: 'center', marginVertical: 20 },
  screen: { width: '80%', height: 8, backgroundColor: '#444', borderRadius: 4 },
  screenText: { color: '#666', fontSize: 10, marginTop: 8, letterSpacing: 2 },
  seatGrid: { padding: 16, paddingBottom: 120 },
  seatRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'center' },
  rowLabel: { width: 30, color: '#888', fontWeight: '700', fontSize: 14 },
  seat: {
    width: 40, height: 40, margin: 4,
    borderRadius: 8, justifyContent: 'center', alignItems: 'center'
  },
  seatNumber: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#1C1C1E', padding: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: '#2C2C2E'
  },
  selectedCount: { color: '#AAA', fontSize: 14 },
  totalAmount: { color: '#FFF', fontSize: 18, fontWeight: '800', marginTop: 4 },
  proceedBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12
  },
  proceedBtnText: { color: '#000', fontWeight: '800', fontSize: 14 },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center', padding: 20
  },
  modalContent: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#FFF', marginBottom: 16 },

  bookingSummary: {
    backgroundColor: '#2C2C2E', borderRadius: 12,
    padding: 16, marginBottom: 20
  },
  summaryRow: { fontSize: 14, marginBottom: 6 },
  summaryLabel: { color: '#888' },
  summaryValue: { color: '#FFF', fontWeight: '600' },
  summaryDivider: { height: 1, backgroundColor: '#3C3C3E', marginVertical: 8 },
  summaryTotal: { color: '#A3E635', fontSize: 16, fontWeight: '800' },

  paymentOption: {
    backgroundColor: '#2C2C2E', padding: 16, borderRadius: 12,
    marginBottom: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center'
  },
  paymentOptionText: { fontSize: 16, color: '#FFF', fontWeight: '600' },
  comingSoonText: { color: '#FF9F0A', fontSize: 12 },
  fileSelected: { color: '#4ADE80', fontSize: 12 },
  slipPreview: { width: '100%', height: 200, borderRadius: 12, marginTop: 12 },

  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: {
    flex: 1, backgroundColor: '#2C2C2E',
    padding: 16, borderRadius: 12, alignItems: 'center'
  },
  cancelBtnText: { color: '#FFF', fontWeight: '700' },
  confirmBtn: {
    flex: 2, backgroundColor: '#FFF',
    padding: 16, borderRadius: 12, alignItems: 'center'
  },
  confirmBtnText: { color: '#000', fontWeight: '800' },
  disabledBtn: { opacity: 0.6 }
});

export default SeatSelectionScreen;