import React, { useState, useContext, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl
} from 'react-native';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';

const statusColors = {
  'Open': '#e50914',
  'In Progress': '#FF9500',
  'Resolved': '#4CAF50',
  'Closed': '#888',
};

export default function MyTicketsScreen({ navigation }) {
  const { token } = useContext(AuthContext);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/tickets/mine`, {
        headers: { 'x-auth-token': token },
      });
      setTickets(res.data);
    } catch (err) {
      console.error('Fetch tickets error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchTickets(); }, []));

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#e50914" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Tickets</Text>
      {tickets.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No tickets yet</Text>
          <TouchableOpacity style={styles.raiseBtn} onPress={() => navigation.navigate('RaiseTicket')}>
            <Text style={styles.raiseBtnText}>+ Raise a Ticket</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={item => item._id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTickets(); }} />}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('TicketDetail', { ticket: item })}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                <View style={[styles.badge, { backgroundColor: statusColors[item.status] || '#888' }]}>
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
              <View style={styles.cardBottom}>
                <Text style={styles.cardMeta}>{item.category} • {item.priority} priority</Text>
                <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('RaiseTicket')}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginTop: 50, marginBottom: 20 },
  emptyText: { color: '#888', fontSize: 16, marginBottom: 20 },
  card: { backgroundColor: '#1c1c1e', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  cardDesc: { color: '#aaa', fontSize: 13, marginBottom: 10 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  cardMeta: { color: '#666', fontSize: 12 },
  cardDate: { color: '#666', fontSize: 12 },
  raiseBtn: { backgroundColor: '#e50914', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  raiseBtnText: { color: '#fff', fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 90, right: 20, backgroundColor: '#e50914', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  fabText: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
});