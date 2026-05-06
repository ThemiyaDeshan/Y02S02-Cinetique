import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
  TextInput
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';

const AdminBookingsScreen = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [verificationNote, setVerificationNote] = useState('');

  const { apiBase, baseUrl } = useContext(AuthContext);

  const fetchBookings = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${apiBase}/bookings/all`, {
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
    React.useCallback(() => {
      fetchBookings();
    }, [])
  );

  const updateStatus = async (bookingId, status) => {
    try {
      const token = await AsyncStorage.getItem('token');
      await axios.put(`${apiBase}/bookings/${bookingId}/status`, 
        { status, verificationNote },
        { headers: { 'x-auth-token': token } }
      );
      Alert.alert('Success', `Booking ${status}`);
      setModalVisible(false);
      setVerificationNote('');
      fetchBookings();
    } catch (err) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed': return { text: 'CONFIRMED', style: styles.statusConfirmed };
      case 'pending_verification': return { text: 'PENDING', style: styles.statusPending };
      case 'cancelled': return { text: 'CANCELLED', style: styles.statusCancelled };
      default: return { text: status.toUpperCase(), style: {} };
    }
  };

  const openVerifyModal = (booking) => {
    setSelectedBooking(booking);
    setVerificationNote('');
    setModalVisible(true);
  };

  const renderBooking = ({ item }) => {
    const statusBadge = getStatusBadge(item.status);
    const seatsList = item.seats.map(s => s.seatId).join(', ');

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.userName}>{item.user?.name}</Text>
          <Text style={styles.userEmail}>{item.user?.email}</Text>
          <View style={[styles.statusBadge, statusBadge.style]}>
            <Text style={styles.statusText}>{statusBadge.text}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.movieTitle}>{item.showtime?.movie?.title}</Text>
          <Text style={styles.hallName}>{item.showtime?.hall?.name}</Text>
          <Text style={styles.seats}>Seats: {seatsList}</Text>
          <Text style={styles.date}>
            {new Date(item.showtime?.startTime).toLocaleString()}
          </Text>
          <Text style={styles.total}>Total: ${item.totalAmount}</Text>
          <Text style={styles.paymentMethod}>
            Payment: {item.paymentMethod === 'slip' ? 'Slip Upload' : 'Online'}
          </Text>

          {item.slipImage && (
            <TouchableOpacity onPress={() => Alert.alert('Slip', 'View slip image')}>
              <Image source={{ uri: item.slipImage }} style={styles.slipThumb} />
            </TouchableOpacity>
          )}

          {item.verificationNote && (
            <Text style={styles.note}>Note: {item.verificationNote}</Text>
          )}
        </View>

        {item.status === 'pending_verification' && (
          <View style={styles.adminActions}>
            <TouchableOpacity style={styles.verifyBtn} onPress={() => openVerifyModal(item)}>
              <Text style={styles.verifyBtnText}>Verify / Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>All Bookings</Text>
        <Text style={styles.subtitle}>{bookings.length} total booking(s)</Text>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={item => item._id}
        renderItem={renderBooking}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={fetchBookings}
      />

      {/* Verification Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Verify Booking</Text>
            <Text style={styles.modalUser}>{selectedBooking?.user?.name}</Text>
            <Text style={styles.modalSeats}>
              Seats: {selectedBooking?.seats.map(s => s.seatId).join(', ')}
            </Text>

            <TextInput
              style={styles.noteInput}
              placeholder="Add verification note (optional)"
              placeholderTextColor="#666"
              value={verificationNote}
              onChangeText={setVerificationNote}
              multiline
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.confirmBtn} 
                onPress={() => updateStatus(selectedBooking?._id, 'confirmed')}
              >
                <Text style={styles.confirmBtnText}>✓ Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.rejectBtn} 
                onPress={() => updateStatus(selectedBooking?._id, 'cancelled')}
              >
                <Text style={styles.rejectBtnText}>✗ Cancel Booking</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeModalBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  header: { padding: 20, paddingTop: 60 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  list: { padding: 20, paddingBottom: 100 },
  card: { backgroundColor: '#1E1E1E', borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: '#333', overflow: 'hidden' },
  cardHeader: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#333', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  userName: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  userEmail: { fontSize: 12, color: '#888' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusConfirmed: { backgroundColor: '#4ADE80' },
  statusPending: { backgroundColor: '#FF9F0A' },
  statusCancelled: { backgroundColor: '#FF453A' },
  statusText: { color: '#000', fontWeight: '700', fontSize: 10 },
  cardBody: { padding: 16 },
  movieTitle: { fontSize: 18, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  hallName: { fontSize: 14, color: '#AAA', marginBottom: 4 },
  seats: { fontSize: 13, color: '#888', marginBottom: 4 },
  date: { fontSize: 12, color: '#666', marginBottom: 8 },
  total: { fontSize: 16, fontWeight: '700', color: '#FFF', marginBottom: 4 },
  paymentMethod: { fontSize: 12, color: '#AAA', marginBottom: 8 },
  slipThumb: { width: 100, height: 100, borderRadius: 8, marginTop: 8 },
  note: { fontSize: 12, color: '#FF9F0A', marginTop: 8 },
  adminActions: { padding: 16, borderTopWidth: 1, borderTopColor: '#333' },
  verifyBtn: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, alignItems: 'center' },
  verifyBtnText: { color: '#000', fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#FFF', marginBottom: 16 },
  modalUser: { fontSize: 16, color: '#FFF', marginBottom: 4 },
  modalSeats: { fontSize: 14, color: '#AAA', marginBottom: 16 },
  noteInput: { backgroundColor: '#2C2C2E', borderRadius: 12, padding: 12, color: '#FFF', marginBottom: 20, minHeight: 80 },
  modalButtons: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  confirmBtn: { flex: 1, backgroundColor: '#4ADE80', padding: 14, borderRadius: 12, alignItems: 'center' },
  confirmBtnText: { color: '#000', fontWeight: '800' },
  rejectBtn: { flex: 1, backgroundColor: '#FF453A', padding: 14, borderRadius: 12, alignItems: 'center' },
  rejectBtnText: { color: '#FFF', fontWeight: '800' },
  closeModalBtn: { padding: 12, alignItems: 'center' },
  closeModalBtnText: { color: '#888', fontWeight: '700' }
});

export default AdminBookingsScreen;