import React, { useState, useEffect, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const CinemaHallListScreen = () => {
  const [halls, setHalls] = useState([]);
  const { user, apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();

  const fetchHalls = async () => {
    try {
      const res = await axios.get(`${apiBase}/cinemahalls`);
      setHalls(res.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load cinema halls');
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchHalls();
    }, [])
  );

  const deleteHall = (id) => {
    Alert.alert('Delete Hall?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${apiBase}/cinemahalls/${id}`);
            fetchHalls();
            Alert.alert('Success', 'Cinema hall deleted');
          } catch (err) {
            Alert.alert('Error', 'Failed to delete');
          }
        }
      }
    ]);
  };

  const renderHall = ({ item }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => navigation.navigate('CinemaHallDetail', { hall: item })}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.coverImage }} style={styles.image} />
      
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.location}>{item.location}</Text>
        <Text style={styles.seats}>
          {item.rows} × {item.columns}  •  {item.totalSeats} seats
        </Text>

        <View style={styles.facilitiesRow}>
          {item.facilities?.slice(0, 3).map((f, i) => (
            <Text key={i} style={styles.facilityTag}>• {f}</Text>
          ))}
        </View>

        <View style={[styles.statusBadge, item.isActive ? styles.activeBadge : styles.inactiveBadge]}>
          <Text style={styles.statusText}>{item.isActive ? 'ACTIVE' : 'INACTIVE'}</Text>
        </View>
      </View>

      {user?.role === 'admin' && (
        <View style={styles.adminActions}>
          <TouchableOpacity 
            style={styles.editBtn}
            onPress={(e) => { e.stopPropagation(); navigation.navigate('EditCinemaHall', { hall: item }); }}
          >
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.deleteBtn}
            onPress={(e) => { e.stopPropagation(); deleteHall(item._id); }}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cinema Halls</Text>
        <Text style={styles.subtitle}>Available screening halls</Text>
      </View>

      <FlatList
        data={halls}
        keyExtractor={item => item._id}
        renderItem={renderHall}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />

      {user?.role === 'admin' && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => navigation.navigate('AddCinemaHall')}
        >
          <Text style={styles.fabText}>+ New Hall</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', paddingTop: 50 },
  header: { paddingHorizontal: 20, marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  card: { 
    backgroundColor: '#1E1E1E', 
    borderRadius: 20, 
    marginBottom: 20, 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222'
  },
  image: { width: '100%', height: 220, resizeMode: 'cover' },
  info: { padding: 18 },
  name: { fontSize: 20, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  location: { fontSize: 14, color: '#AAA', marginBottom: 8 },
  seats: { fontSize: 14, color: '#888', marginBottom: 12 },
  facilitiesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  facilityTag: { fontSize: 12, color: '#666' },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  activeBadge: { backgroundColor: '#4ADE80' },
  inactiveBadge: { backgroundColor: '#F87171' },
  statusText: { color: '#000', fontWeight: '700', fontSize: 10 },
  adminActions: { flexDirection: 'row', padding: 16, paddingTop: 0, gap: 12 },
  editBtn: { flex: 1, backgroundColor: '#333', padding: 12, borderRadius: 12, alignItems: 'center' },
  deleteBtn: { flex: 1, backgroundColor: '#450A0A', padding: 12, borderRadius: 12, alignItems: 'center' },
  editText: { color: '#DDD', fontWeight: '700' },
  deleteText: { color: '#FF453A', fontWeight: '700' },
  fab: { 
    position: 'absolute', 
    bottom: 30, left: 20, right: 20, 
    backgroundColor: '#FFF', 
    padding: 18, 
    borderRadius: 16, 
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 
  },
  fabText: { color: '#000', fontWeight: '800', fontSize: 16 }
});

export default CinemaHallListScreen;