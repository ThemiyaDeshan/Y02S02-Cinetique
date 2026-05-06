import React, { useState, useCallback, useContext } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, RefreshControl,
  Modal, ScrollView, Image, Linking, Dimensions, KeyboardAvoidingView, Platform
} from 'react-native';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';

const { width, height } = Dimensions.get('window');

const statusColors = {
  'Open': '#e50914',
  'In Progress': '#FF9500',
  'Resolved': '#4CAF50',
  'Closed': '#888',
};
const priorityColors = { 'Low': '#4CAF50', 'Medium': '#FF9500', 'High': '#e50914' };

export default function AdminTicketsScreen() {
  const { token } = useContext(AuthContext);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Detail modal state
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Full-screen image modal
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  const fetchAll = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/tickets`, {
        headers: { 'x-auth-token': token },
      });
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchAll(); }, []));

  const openDetail = (ticket) => {
    setSelectedTicket(ticket);
    setReplyText('');
    setDetailVisible(true);
  };

  const closeDetail = () => {
    setDetailVisible(false);
    setSelectedTicket(null);
  };

  // ✅ Update status
  const updateStatus = async (id, newStatus) => {
    try {
      await axios.put(`${API_URL}/api/tickets/${id}`,
        { status: newStatus },
        { headers: { 'x-auth-token': token } }
      );
      // Update local state so modal refreshes instantly
      setSelectedTicket(prev => prev ? { ...prev, status: newStatus } : prev);
      setTickets(prev => prev.map(t => t._id === id ? { ...t, status: newStatus } : t));
    } catch (err) {
      Alert.alert('Error', 'Could not update status');
    }
  };

  const showStatusPicker = (id, currentStatus) => {
    const options = ['Open', 'In Progress', 'Resolved', 'Closed'];
    Alert.alert('Update Status', `Current: ${currentStatus}`,
      options.map(s => ({ text: s, onPress: () => updateStatus(id, s) }))
        .concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  // ✅ Admin delete ticket
  const handleDelete = (id) => {
    Alert.alert('Delete Ticket', 'Permanently delete this ticket?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${API_URL}/api/tickets/${id}`, {
              headers: { 'x-auth-token': token }
            });
            setTickets(prev => prev.filter(t => t._id !== id));
            closeDetail();
          } catch (err) {
            Alert.alert('Error', 'Could not delete ticket');
          }
        }
      }
    ]);
  };

  // ✅ Admin send reply
  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await axios.post(
        `${API_URL}/api/tickets/${selectedTicket._id}/reply`,
        { text: replyText.trim() },
        { headers: { 'x-auth-token': token } }
      );
      setSelectedTicket(prev => ({ ...prev, replies: res.data.replies }));
      setReplyText('');
    } catch (err) {
      Alert.alert('Error', 'Could not send reply');
    } finally {
      setSendingReply(false);
    }
  };

  // ✅ View full-screen image
  const handleViewImage = (url) => {
    setImageUrl(url);
    setImageModalVisible(true);
  };

  // ✅ Open PDF externally
  const handleOpenPDF = (url) => {
    Linking.openURL(url).catch(() =>
      Alert.alert('Error', 'Could not open PDF')
    );
  };

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#e50914" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>All Support Tickets</Text>
      <Text style={styles.subHeader}>{tickets.length} total tickets</Text>

      <FlatList
        data={tickets}
        keyExtractor={item => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} />
        }
        renderItem={({ item }) => (
          // ✅ Tap card to open detail modal
          <TouchableOpacity style={styles.card} onPress={() => openDetail(item)}>
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
              <TouchableOpacity
                style={[styles.badge, { backgroundColor: statusColors[item.status] || '#888' }]}
                onPress={() => showStatusPicker(item._id, item.status)}
              >
                <Text style={styles.badgeText}>{item.status} ▾</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.userInfo}>👤 {item.user?.name} — {item.user?.email}</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
            <View style={styles.cardBottom}>
              <Text style={styles.cardMeta}>{item.category} • {item.priority}</Text>
              <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
            {item.attachmentUrl ? (
              <Text style={styles.attachmentHint}>📎 Has attachment</Text>
            ) : null}
          </TouchableOpacity>
        )}
      />

      {/* ✅ Ticket Detail Modal */}
      <Modal visible={detailVisible} animationType="slide" onRequestClose={closeDetail}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView style={styles.modalContainer} keyboardShouldPersistTaps="handled">

            {/* Modal header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={closeDetail}>
                <Text style={styles.modalBack}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => selectedTicket && handleDelete(selectedTicket._id)}
                style={styles.modalDeleteBtn}
              >
                <Text style={styles.modalDeleteText}>🗑 Delete</Text>
              </TouchableOpacity>
            </View>

            {selectedTicket && (
              <>
                <Text style={styles.modalTitle}>{selectedTicket.title}</Text>

                {/* Badges */}
                <View style={styles.badgeRow}>
                  <TouchableOpacity
                    style={[styles.badge, { backgroundColor: statusColors[selectedTicket.status] || '#888' }]}
                    onPress={() => showStatusPicker(selectedTicket._id, selectedTicket.status)}
                  >
                    <Text style={styles.badgeText}>{selectedTicket.status} ▾</Text>
                  </TouchableOpacity>
                  <View style={[styles.badge, { backgroundColor: priorityColors[selectedTicket.priority] || '#888' }]}>
                    <Text style={styles.badgeText}>{selectedTicket.priority}</Text>
                  </View>
                  <View style={styles.badgeOutline}>
                    <Text style={styles.badgeOutlineText}>{selectedTicket.category}</Text>
                  </View>
                </View>

                {/* User info */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Customer</Text>
                  <Text style={styles.modalSectionText}>
                    {selectedTicket.user?.name}{'\n'}{selectedTicket.user?.email}
                  </Text>
                </View>

                {/* Description */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Description</Text>
                  <Text style={styles.modalSectionText}>{selectedTicket.description}</Text>
                </View>

                {/* Date */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Submitted On</Text>
                  <Text style={styles.modalSectionText}>
                    {new Date(selectedTicket.createdAt).toLocaleString()}
                  </Text>
                </View>

                {/* ✅ Attachment — image tappable, PDF opens externally */}
                {selectedTicket.attachmentUrl ? (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionLabel}>Attachment</Text>
                    {selectedTicket.attachmentUrl.toLowerCase().endsWith('.pdf') ? (
                      <TouchableOpacity
                        style={styles.pdfButton}
                        onPress={() => handleOpenPDF(`${API_URL}${selectedTicket.attachmentUrl}`)}
                      >
                        <Text style={styles.pdfButtonText}>📄 View PDF</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleViewImage(`${API_URL}${selectedTicket.attachmentUrl}`)}
                        activeOpacity={0.85}
                      >
                        <Image
                          source={{ uri: selectedTicket.attachmentUrl }}
                          style={styles.attachmentImage}
                          resizeMode="cover"
                        />
                        <Text style={styles.tapHint}>Tap to view full screen</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : null}

                {/* ✅ Replies thread */}
                {selectedTicket.replies && selectedTicket.replies.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionLabel}>Reply Thread</Text>
                    {selectedTicket.replies.map((r, i) => (
                      <View key={i} style={styles.replyBubble}>
                        <Text style={styles.replyText}>{r.text}</Text>
                        <Text style={styles.replyMeta}>
                          {r.repliedBy?.name || 'Support'} • {new Date(r.repliedAt).toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* ✅ Reply input */}
                <View style={styles.replyInputSection}>
                  <Text style={styles.modalSectionLabel}>Send a Reply</Text>
                  <TextInput
                    style={styles.replyInput}
                    placeholder="Type your reply…"
                    placeholderTextColor="#666"
                    value={replyText}
                    onChangeText={setReplyText}
                    multiline
                    numberOfLines={3}
                  />
                  <TouchableOpacity
                    style={[styles.replyBtn, (!replyText.trim() || sendingReply) && styles.replyBtnDisabled]}
                    onPress={handleSendReply}
                    disabled={!replyText.trim() || sendingReply}
                  >
                    <Text style={styles.replyBtnText}>
                      {sendingReply ? 'Sending…' : 'Send Reply'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={{ height: 40 }} />
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* ✅ Full-screen image modal */}
      <Modal visible={imageModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.imageModalOverlay}
          activeOpacity={1}
          onPress={() => setImageModalVisible(false)}
        >
          <Image source={{ uri: imageUrl }} style={styles.fullImage} resizeMode="contain" />
          <Text style={styles.imageModalDismiss}>Tap anywhere to close</Text>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginTop: 50, marginBottom: 4 },
  subHeader: { color: '#888', fontSize: 13, marginBottom: 20 },

  // List card
  card: { backgroundColor: '#1c1c1e', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: 'bold', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  userInfo: { color: '#aaa', fontSize: 12, marginBottom: 6 },
  cardDesc: { color: '#666', fontSize: 13, marginBottom: 8 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  cardMeta: { color: '#555', fontSize: 11 },
  cardDate: { color: '#555', fontSize: 11 },
  attachmentHint: { color: '#888', fontSize: 11, marginTop: 6 },

  // Detail modal
  modalContainer: { flex: 1, backgroundColor: '#0a0a0a', padding: 20 },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 50, marginBottom: 20,
  },
  modalBack: { color: '#e50914', fontSize: 16 },
  modalDeleteBtn: {
    backgroundColor: '#2a0a0a', borderWidth: 1, borderColor: '#e50914',
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
  },
  modalDeleteText: { color: '#e50914', fontSize: 13, fontWeight: 'bold' },
  modalTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 16 },

  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  badgeOutline: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: '#444',
  },
  badgeOutlineText: { color: '#aaa', fontSize: 12 },

  modalSection: { backgroundColor: '#1c1c1e', borderRadius: 12, padding: 16, marginBottom: 12 },
  modalSectionLabel: { color: '#888', fontSize: 12, marginBottom: 8 },
  modalSectionText: { color: '#fff', fontSize: 15, lineHeight: 22 },

  // Attachment
  attachmentImage: { width: '100%', height: 220, borderRadius: 10, marginTop: 4 },
  tapHint: { color: '#666', fontSize: 11, textAlign: 'center', marginTop: 6 },
  pdfButton: {
    backgroundColor: '#1a2a1a', borderWidth: 1, borderColor: '#4CAF50',
    paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4,
  },
  pdfButtonText: { color: '#4CAF50', fontWeight: 'bold', fontSize: 14 },

  // Replies
  replyBubble: {
    backgroundColor: '#0d2a1a', borderLeftWidth: 3, borderLeftColor: '#4CAF50',
    borderRadius: 8, padding: 12, marginBottom: 8,
  },
  replyText: { color: '#fff', fontSize: 14, lineHeight: 20, marginBottom: 6 },
  replyMeta: { color: '#4CAF50', fontSize: 11 },

  // Reply input
  replyInputSection: { backgroundColor: '#1c1c1e', borderRadius: 12, padding: 16, marginBottom: 12 },
  replyInput: {
    backgroundColor: '#2a2a2a', color: '#fff', borderRadius: 10,
    padding: 12, fontSize: 14, textAlignVertical: 'top', minHeight: 80, marginBottom: 12,
  },
  replyBtn: {
    backgroundColor: '#e50914', paddingVertical: 12,
    borderRadius: 10, alignItems: 'center',
  },
  replyBtnDisabled: { backgroundColor: '#555' },
  replyBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Full-screen image
  imageModalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.96)',
    justifyContent: 'center', alignItems: 'center',
  },
  fullImage: { width, height: height * 0.8 },
  imageModalDismiss: { color: '#555', fontSize: 12, marginTop: 16 },
});