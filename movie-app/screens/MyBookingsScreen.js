import React, { useState, useContext, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';

const MyBookingsScreen = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [availableSeats, setAvailableSeats] = useState([]);
  const [selectedEditSeats, setSelectedEditSeats] = useState([]);
  const [editSlipImage, setEditSlipImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [hallInfo, setHallInfo] = useState(null);

  const { apiBase, baseUrl } = useContext(AuthContext);
  const SEAT_PRICE = 15;

  const fetchBookings = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${apiBase}/bookings/my-bookings`, {
        headers: { 'x-auth-token': token }
      });
      setBookings(res.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [])
  );

  const cancelBooking = (booking) => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('token');
            await axios.delete(`${apiBase}/bookings/${booking._id}`, {
              headers: { 'x-auth-token': token }
            });
            fetchBookings();
            Alert.alert('Success', 'Booking cancelled');
          } catch (err) {
            Alert.alert('Error', err.response?.data?.msg || 'Failed to cancel');
          }
        }
      }
    ]);
  };

  const openEditModal = async (booking) => {
    setSelectedBooking(booking);
    setSelectedEditSeats([...booking.seats]);
    setEditSlipImage(null);
    setSeatsLoading(true);
    setEditModalVisible(true);

    // Fetch available seats for this showtime
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${apiBase}/bookings/seats/${booking.showtime._id}`, {
        headers: { 'x-auth-token': token }
      });
      
      setHallInfo(res.data.hall);
      
      // Generate seat grid with statuses
      const { rows, columns } = res.data.hall;
      const bookedSeats = res.data.bookedSeats || [];
      const pendingSeats = res.data.pendingSeats || [];
      
      // Don't include current booking's seats as booked/pending
      const currentSeatIds = booking.seats.map(s => s.seatId);
      const filteredBookedSeats = bookedSeats.filter(s => !currentSeatIds.includes(s));
      const filteredPendingSeats = pendingSeats.filter(s => !currentSeatIds.includes(s));
      
      const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const seatGrid = [];
      
      for (let i = 0; i < rows; i++) {
        const row = [];
        for (let j = 1; j <= columns; j++) {
          const seatId = `${rowLetters[i]}${j}`;
          let status = 'available';
          
          if (filteredBookedSeats.includes(seatId)) {
            status = 'booked';
          } else if (filteredPendingSeats.includes(seatId)) {
            status = 'pending';
          } else if (currentSeatIds.includes(seatId)) {
            status = 'current';
          }
          
          row.push({
            id: seatId,
            row: rowLetters[i],
            number: j,
            status
          });
        }
        seatGrid.push(row);
      }
      
      setAvailableSeats(seatGrid);
    } catch (err) {
      Alert.alert('Error', 'Failed to load seat availability');
    } finally {
      setSeatsLoading(false);
    }
  };

  const toggleEditSeat = (seat) => {
    // Can't select booked or pending seats
    if (seat.status === 'booked') {
      Alert.alert('Not Available', 'This seat is already booked');
      return;
    }
    if (seat.status === 'pending') {
      Alert.alert('Not Available', 'This seat is pending verification');
      return;
    }

    const isSelected = selectedEditSeats.find(s => s.seatId === seat.id);
    if (isSelected) {
      setSelectedEditSeats(selectedEditSeats.filter(s => s.seatId !== seat.id));
    } else {
      setSelectedEditSeats([...selectedEditSeats, {
        row: seat.row,
        number: seat.number,
        seatId: seat.id
      }]);
    }
  };

  const getEditSeatColor = (status, isSelected) => {
    if (isSelected) return '#E0E0E0';
    switch (status) {
      case 'booked': return '#FF453A';
      case 'pending': return '#FF9F0A';
      case 'current': return '#4ADE80';
      default: return '#2C2C2E';
    }
  };

  const calculateEditTotal = () => {
    return selectedEditSeats.length * SEAT_PRICE;
  };

  const pickEditSlipImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      setEditSlipImage(result.assets[0]);
    }
  };

  const submitEditBooking = async () => {
    if (selectedEditSeats.length === 0) {
      Alert.alert('Error', 'Please select at least one seat');
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append('seats', JSON.stringify(selectedEditSeats));
    formData.append('totalAmount', calculateEditTotal().toString());

    if (editSlipImage) {
      formData.append('slipImage', {
        uri: editSlipImage.uri,
        type: 'image/jpeg',
        name: 'slip.jpg'
      });
    }

    try {
      const token = await AsyncStorage.getItem('token');
      await axios.put(`${apiBase}/bookings/${selectedBooking._id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token
        }
      });

      Alert.alert('Success', 'Booking updated! Pending re-verification');
      setEditModalVisible(false);
      fetchBookings();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed': return { text: 'CONFIRMED', style: styles.statusConfirmed };
      case 'pending_verification': return { text: 'PENDING VERIFICATION', style: styles.statusPending };
      case 'cancelled': return { text: 'CANCELLED', style: styles.statusCancelled };
      default: return { text: status.toUpperCase(), style: {} };
    }
  };

  const renderBooking = ({ item }) => {
    const statusBadge = getStatusBadge(item.status);
    const seatsList = item.seats.map(s => s.seatId).join(', ');

    return (
      <View style={styles.card}>
        <Image 
          source={{ uri: item.showtime?.movie?.posterImage }} 
          style={styles.poster}
        />
        <View style={styles.cardContent}>
          <Text style={styles.movieTitle}>{item.showtime?.movie?.title}</Text>
          <Text style={styles.hallName}>{item.showtime?.hall?.name}</Text>
          <Text style={styles.seats}>Seats: {seatsList}</Text>
          <Text style={styles.date}>
            {new Date(item.showtime?.startTime).toLocaleString()}
          </Text>
          <Text style={styles.total}>${item.totalAmount}</Text>
          <View style={[styles.statusBadge, statusBadge.style]}>
            <Text style={styles.statusText}>{statusBadge.text}</Text>
          </View>

          {item.status === 'pending_verification' && (
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => cancelBooking(item)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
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
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>{bookings.length} booking(s) found</Text>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={item => item._id}
        renderItem={renderBooking}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No bookings yet</Text>
            <Text style={styles.emptySubtext}>Book your first movie ticket!</Text>
          </View>
        }
      />

      {/* Edit Modal with Seat Selection */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Booking</Text>
            <Text style={styles.modalSubtitle}>{selectedBooking?.showtime?.movie?.title}</Text>
            
            {seatsLoading ? (
              <ActivityIndicator size="large" color="#FFF" style={styles.seatsLoader} />
            ) : (
              <>
                {/* Legend */}
                <View style={styles.editLegend}>
                  <View style={styles.editLegendItem}><View style={[styles.editLegendColor, { backgroundColor: '#2C2C2E' }]} /><Text style={styles.editLegendText}>Available</Text></View>
                  <View style={styles.editLegendItem}><View style={[styles.editLegendColor, { backgroundColor: '#E0E0E0' }]} /><Text style={styles.editLegendText}>Selected</Text></View>
                  <View style={styles.editLegendItem}><View style={[styles.editLegendColor, { backgroundColor: '#4ADE80' }]} /><Text style={styles.editLegendText}>Current</Text></View>
                  <View style={styles.editLegendItem}><View style={[styles.editLegendColor, { backgroundColor: '#FF9F0A' }]} /><Text style={styles.editLegendText}>Pending</Text></View>
                  <View style={styles.editLegendItem}><View style={[styles.editLegendColor, { backgroundColor: '#FF453A' }]} /><Text style={styles.editLegendText}>Booked</Text></View>
                </View>

                {/* Screen */}
                <View style={styles.editScreenContainer}>
                  <View style={styles.editScreen} />
                  <Text style={styles.editScreenText}>SCREEN</Text>
                </View>

                {/* Seat Grid */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <ScrollView showsVerticalScrollIndicator={false} style={styles.editSeatScroll}>
                    <View style={styles.editSeatGrid}>
                      {availableSeats.map((row, rowIndex) => (
                        <View key={rowIndex} style={styles.editSeatRow}>
                          <Text style={styles.editRowLabel}>{row[0]?.row}</Text>
                          {row.map((seat, colIndex) => (
                            <TouchableOpacity
                              key={colIndex}
                              style={[
                                styles.editSeat,
                                { backgroundColor: getEditSeatColor(seat.status, selectedEditSeats.some(s => s.seatId === seat.id)) }
                              ]}
                              onPress={() => toggleEditSeat(seat)}
                              disabled={seat.status === 'booked' || seat.status === 'pending'}
                            >
                              <Text style={styles.editSeatNumber}>{seat.number}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                </ScrollView>

                {/* Selected Seats Info */}
                <View style={styles.editSelectedInfo}>
                  <Text style={styles.editSelectedText}>
                    Selected: {selectedEditSeats.map(s => s.seatId).join(', ') || 'None'}
                  </Text>
                  <Text style={styles.editTotalText}>Total: ${calculateEditTotal()}</Text>
                </View>

                {/* Slip Upload */}
                <TouchableOpacity style={styles.editImageBtn} onPress={pickEditSlipImage}>
                  <Text style={styles.editImageBtnText}>
                    {editSlipImage ? '✓ New slip uploaded' : '📎 Upload new slip (if needed)'}
                  </Text>
                </TouchableOpacity>

                {editSlipImage && (
                  <Image source={{ uri: editSlipImage.uri }} style={styles.slipPreview} />
                )}

                <Text style={styles.editNote}>Note: Changes will require admin re-verification</Text>
              </>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelModalBtn} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelModalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveModalBtn, submitting && styles.disabledBtn]} 
                onPress={submitEditBooking}
                disabled={submitting || seatsLoading}
              >
                <Text style={styles.saveModalBtnText}>
                  {submitting ? 'SAVING...' : 'SAVE CHANGES'}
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
  container: { flex: 1, backgroundColor: '#121212' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  header: { padding: 20, paddingTop: 60 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  list: { padding: 20, paddingBottom: 100 },
  card: { backgroundColor: '#1E1E1E', borderRadius: 16, marginBottom: 16, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: '#333' },
  poster: { width: 100, height: 140 },
  cardContent: { flex: 1, padding: 16 },
  movieTitle: { fontSize: 18, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  hallName: { fontSize: 14, color: '#AAA', marginBottom: 4 },
  seats: { fontSize: 13, color: '#888', marginBottom: 4 },
  date: { fontSize: 12, color: '#666', marginBottom: 8 },
  total: { fontSize: 16, fontWeight: '700', color: '#FFF', marginBottom: 8 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginBottom: 12 },
  statusConfirmed: { backgroundColor: '#4ADE80' },
  statusPending: { backgroundColor: '#FF9F0A' },
  statusCancelled: { backgroundColor: '#FF453A' },
  statusText: { color: '#000', fontWeight: '700', fontSize: 10 },
  actionButtons: { flexDirection: 'row', gap: 10 },
  editBtn: { flex: 1, backgroundColor: '#333', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  editBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  cancelBtn: { flex: 1, backgroundColor: '#450A0A', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  cancelBtnText: { color: '#FF453A', fontWeight: '700', fontSize: 12 },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  emptySubtext: { color: '#666', fontSize: 14, marginTop: 8 },
  
  // Edit Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', padding: 20 },
  modalContent: { flex: 1, backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#AAA', marginBottom: 16 },
  seatsLoader: { marginVertical: 100 },
  
  editLegend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 16 },
  editLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editLegendColor: { width: 16, height: 16, borderRadius: 4 },
  editLegendText: { color: '#AAA', fontSize: 10 },
  
  editScreenContainer: { alignItems: 'center', marginBottom: 16 },
  editScreen: { width: '70%', height: 6, backgroundColor: '#444', borderRadius: 3 },
  editScreenText: { color: '#666', fontSize: 9, marginTop: 6, letterSpacing: 2 },
  
  editSeatScroll: { maxHeight: 400 },
  editSeatGrid: { paddingBottom: 16 },
  editSeatRow: { flexDirection: 'row', marginBottom: 6, alignItems: 'center' },
  editRowLabel: { width: 25, color: '#888', fontWeight: '700', fontSize: 12 },
  editSeat: { width: 36, height: 36, margin: 3, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  editSeatNumber: { color: '#FFF', fontSize: 10, fontWeight: '600' },
  
  editSelectedInfo: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#333', marginTop: 8 },
  editSelectedText: { color: '#AAA', fontSize: 12 },
  editTotalText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  
  editImageBtn: { backgroundColor: '#2C2C2E', padding: 14, borderRadius: 12, alignItems: 'center', marginVertical: 12 },
  editImageBtnText: { color: '#FFF', fontWeight: '600' },
  slipPreview: { width: '100%', height: 150, borderRadius: 12, marginBottom: 12 },
  editNote: { fontSize: 11, color: '#FF9F0A', textAlign: 'center', marginBottom: 16 },
  
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelModalBtn: { flex: 1, backgroundColor: '#2C2C2E', padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelModalBtnText: { color: '#FFF', fontWeight: '700' },
  saveModalBtn: { flex: 2, backgroundColor: '#FFF', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveModalBtnText: { color: '#000', fontWeight: '800' },
  disabledBtn: { opacity: 0.6 }
});

export default MyBookingsScreen;