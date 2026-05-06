import React, { useState, useContext, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const ShowtimeListScreen = () => {
  const [showtimes, setShowtimes] = useState([]);
  const { user, apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();

  const fetchShowtimes = async () => {
    try {
      const res = await axios.get(`${apiBase}/showtimes`);
      setShowtimes(res.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load showtimes');
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchShowtimes();
    }, [])
  );

  const deleteShowtime = (id) => {
    Alert.alert('Delete Showtime?', 'This action cannot be undone.', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('token');
            await axios.delete(`${apiBase}/showtimes/${id}`, {
              headers: { 'x-auth-token': token }
            });
            fetchShowtimes();
          } catch (err) {
            Alert.alert('Error', err.response?.data?.msg || 'Failed to delete');
          }
        }
      }
    ]);
  };

  const getPosterUrl = (movie) => {
    if (!movie) return null;
    const posterPath = movie.posterImage || movie.poster;
    if (posterPath) {
      const cleanPath = posterPath.startsWith('/') ? posterPath.substring(1) : posterPath;
      return `${baseUrl}/${cleanPath}`;
    }
    return null;
  };

  const isPast = (item) => new Date(item.endTime) <= new Date();

  const renderShowtime = ({ item }) => {
    const posterUrl = getPosterUrl(item.movie);
    const past = isPast(item);

    return (
      <View style={[styles.card, past && styles.cardPast]}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={styles.posterPlaceholder}>
            <Text style={styles.posterPlaceholderText}>No Poster</Text>
          </View>
        )}

        <View style={styles.cardContent}>
          <View style={styles.titleRow}>
            <Text style={[styles.movieTitle, past && styles.mutedText]}>
              {item.movie?.title || 'Unknown Movie'}
            </Text>
            {past && (
              <View style={styles.pastBadge}>
                <Text style={styles.pastBadgeText}>ENDED</Text>
              </View>
            )}
          </View>

          {item.movie?.duration && (
            <Text style={styles.duration}>{item.movie.duration} mins</Text>
          )}

          <Text style={styles.hallName}>🏛 {item.hall?.name || 'Unknown Hall'}</Text>

          <Text style={[styles.time, past && styles.mutedText]}>
            🕐{' '}
            {new Date(item.startTime).toLocaleString('en-US', {
              weekday: 'short', month: 'short', day: 'numeric',
              hour: 'numeric', minute: '2-digit'
            })}
            {' → '}
            {new Date(item.endTime).toLocaleTimeString('en-US', {
              hour: 'numeric', minute: '2-digit'
            })}
          </Text>

          {item.ticketPrice != null && (
            <Text style={styles.priceTag}>
              🎟 ${item.ticketPrice.toFixed(2)} per ticket
            </Text>
          )}

          {user?.role === 'admin' && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => navigation.navigate('EditShowtime', { showtime: item })}
              >
                <Text style={styles.editText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => deleteShowtime(item._id)}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Showtimes</Text>
        <Text style={styles.subtitle}>All scheduled screenings</Text>
      </View>

      <FlatList
        data={showtimes}
        keyExtractor={item => item._id}
        renderItem={renderShowtime}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No showtimes available</Text>
          </View>
        }
      />

      {user?.role === 'admin' && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddShowtime')}
        >
          <Text style={styles.fabText}>+ New Showtime</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', paddingTop: 50 },
  header: { paddingHorizontal: 20, marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#888' },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  cardPast: {
    opacity: 0.55,
    borderColor: '#2A2A2A',
  },
  poster: { width: 100, height: 140, backgroundColor: '#2A2A2A' },
  posterPlaceholder: {
    width: 100, height: 140, backgroundColor: '#2A2A2A',
    justifyContent: 'center', alignItems: 'center'
  },
  posterPlaceholderText: { color: '#555', fontSize: 11 },
  cardContent: { flex: 1, padding: 16, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' },
  movieTitle: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  mutedText: { color: '#666' },
  pastBadge: {
    backgroundColor: '#2A1A1A',
    borderWidth: 1,
    borderColor: '#FF453A55',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pastBadgeText: { color: '#FF453A', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  duration: { fontSize: 13, color: '#888', marginBottom: 6 },
  hallName: { fontSize: 14, color: '#AAA', marginBottom: 6 },
  time: { fontSize: 13, color: '#DDD', lineHeight: 20 },
  priceTag: { fontSize: 13, color: '#A3E635', marginTop: 6, fontWeight: '600' },
  actions: { flexDirection: 'row', marginTop: 12, gap: 10 },
  editBtn: {
    flex: 1, backgroundColor: '#333', padding: 10,
    borderRadius: 10, alignItems: 'center'
  },
  deleteBtn: {
    flex: 1, backgroundColor: '#450A0A', padding: 10,
    borderRadius: 10, alignItems: 'center'
  },
  editText: { color: '#DDD', fontWeight: '700', fontSize: 13 },
  deleteText: { color: '#FF453A', fontWeight: '700', fontSize: 13 },
  fab: {
    position: 'absolute', bottom: 30, left: 20, right: 20,
    backgroundColor: '#FFF', padding: 18, borderRadius: 16, alignItems: 'center'
  },
  fabText: { color: '#000', fontWeight: '800', fontSize: 16 },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#666', fontSize: 16 }
});

export default ShowtimeListScreen;