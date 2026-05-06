import React, { useState, useContext } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image,
  TouchableOpacity, Alert, Modal, Dimensions, Linking
} from 'react-native';
import axios from 'axios';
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

export default function TicketDetailScreen({ route, navigation }) {
  const { ticket } = route.params;
  const { token, user } = useContext(AuthContext);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user?.id === ticket.user?._id || user?.id === ticket.user;

  // ✅ Full-screen image viewer
  const handleViewImage = () => {
    setImageModalVisible(true);
  };

  // ✅ Open PDF in browser/external viewer
  const handleOpenPDF = () => {
    const pdfUrl = `${API_URL}${ticket.attachmentUrl}`;
    Linking.openURL(pdfUrl).catch(() =>
      Alert.alert('Error', 'Could not open the PDF. Try a PDF viewer app.')
    );
  };

  // ✅ Customer delete their own ticket
  const handleDelete = () => {
    Alert.alert(
      'Delete Ticket',
      'Are you sure you want to delete this ticket? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await axios.delete(`${API_URL}/api/tickets/${ticket._id}`, {
                headers: { 'x-auth-token': token }
              });
              Alert.alert('Deleted', 'Your ticket has been deleted.', [
                { text: 'OK', onPress: () => navigation.navigate('MyTickets') }
              ]);
            } catch (err) {
              Alert.alert('Error', err.response?.data?.msg || 'Could not delete ticket');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
  };

  const isPDF = ticket.attachmentUrl?.toLowerCase().endsWith('.pdf');
  const imageUrl = ticket.attachmentUrl ? ticket.attachmentUrl : null;

  return (
    <ScrollView style={styles.container}>

      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        {/* ✅ Delete button — only visible to ticket owner */}
        {isOwner && (
          <TouchableOpacity
            onPress={handleDelete}
            style={styles.deleteBtn}
            disabled={deleting}
          >
            <Text style={styles.deleteBtnText}>{deleting ? 'Deleting…' : '🗑 Delete'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.title}>{ticket.title}</Text>

      {/* Badges */}
      <View style={styles.badgeRow}>
        <View style={[styles.badge, { backgroundColor: statusColors[ticket.status] || '#888' }]}>
          <Text style={styles.badgeText}>{ticket.status}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: priorityColors[ticket.priority] || '#888' }]}>
          <Text style={styles.badgeText}>{ticket.priority} Priority</Text>
        </View>
        <View style={styles.badgeOutline}>
          <Text style={styles.badgeOutlineText}>{ticket.category}</Text>
        </View>
      </View>

      {/* Description */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Description</Text>
        <Text style={styles.sectionText}>{ticket.description}</Text>
      </View>

      {/* Submitted On */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Submitted On</Text>
        <Text style={styles.sectionText}>{new Date(ticket.createdAt).toLocaleString()}</Text>
      </View>

      {/* ✅ Attachment — image tappable for full-screen, PDF opens externally */}
      {ticket.attachmentUrl ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Attachment</Text>
          {isPDF ? (
            <TouchableOpacity style={styles.pdfButton} onPress={handleOpenPDF}>
              <Text style={styles.pdfButtonText}>📄 View PDF</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleViewImage} activeOpacity={0.85}>
              <Image
                source={{ uri: imageUrl }}
                style={styles.attachmentImage}
                resizeMode="cover"
              />
              <Text style={styles.tapHint}>Tap to view full screen</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      {/* ✅ Admin replies thread */}
      {ticket.replies && ticket.replies.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Replies from Support</Text>
          {ticket.replies.map((reply, index) => (
            <View key={index} style={styles.replyBubble}>
              <Text style={styles.replyText}>{reply.text}</Text>
              <Text style={styles.replyMeta}>
                {reply.repliedBy?.name || 'Support'} •{' '}
                {new Date(reply.repliedAt).toLocaleString()}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Full-screen image modal */}
      <Modal visible={imageModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setImageModalVisible(false)}
        >
          <Image
            source={{ uri: imageUrl }}
            style={styles.fullImage}
            resizeMode="contain"
          />
          <Text style={styles.modalDismiss}>Tap anywhere to close</Text>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 20 },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 50,
    marginBottom: 20,
  },
  backBtn: {},
  backText: { color: '#e50914', fontSize: 16 },
  deleteBtn: {
    backgroundColor: '#2a0a0a',
    borderWidth: 1,
    borderColor: '#e50914',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  deleteBtnText: { color: '#e50914', fontSize: 13, fontWeight: 'bold' },

  title: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 16 },

  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  badgeOutline: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: '#444'
  },
  badgeOutlineText: { color: '#aaa', fontSize: 12 },

  section: { backgroundColor: '#1c1c1e', borderRadius: 12, padding: 16, marginBottom: 12 },
  sectionLabel: { color: '#888', fontSize: 12, marginBottom: 8 },
  sectionText: { color: '#fff', fontSize: 15, lineHeight: 22 },

  // Attachment
  attachmentImage: { width: '100%', height: 220, borderRadius: 10, marginTop: 4 },
  tapHint: { color: '#666', fontSize: 11, textAlign: 'center', marginTop: 6 },
  pdfButton: {
    backgroundColor: '#1a2a1a',
    borderWidth: 1,
    borderColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  pdfButtonText: { color: '#4CAF50', fontWeight: 'bold', fontSize: 14 },

  // Replies
  replyBubble: {
    backgroundColor: '#0d2a1a',
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  replyText: { color: '#fff', fontSize: 14, lineHeight: 20, marginBottom: 6 },
  replyMeta: { color: '#4CAF50', fontSize: 11 },

  // Full screen modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: { width, height: height * 0.8 },
  modalDismiss: { color: '#555', fontSize: 12, marginTop: 16 },
});