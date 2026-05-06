import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, Alert, ScrollView
} from 'react-native';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const CustomerShowtimesScreen = () => {
  const [groupedShowtimes, setGroupedShowtimes] = useState({});
  const { apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();

  useEffect(() => {
    fetchShowtimes();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchShowtimes();
    }, [])
  );

  const fetchShowtimes = async () => {
    try {
      const res = await axios.get(`${apiBase}/showtimes/active`);
      const now = new Date();

      const validShowtimes = res.data.filter(s => {
        const ended = new Date(s.endTime) <= now;
        const movieActive = s.movie?.status === 'Now Showing';
        const hallActive = s.hall?.isActive;
        return !ended && movieActive && hallActive;
      });

      const grouped = {};
      validShowtimes.forEach(show => {
        const movieId = show.movie._id;
        if (!grouped[movieId]) {
          grouped[movieId] = { movie: show.movie, showtimes: [] };
        }
        grouped[movieId].showtimes.push(show);
      });

      setGroupedShowtimes(grouped);
    } catch (err) {
      Alert.alert('Error', 'Failed to load showtimes');
    }
  };

  const formatShowtime = (show) => {
    const start = new Date(show.startTime);
    const end = new Date(show.endTime);
    const now = new Date();
    const isStarted = start <= now;

    return {
      timeLabel: start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      endLabel: end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      dateLabel: start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      isStarted,
    };
  };

  const renderMovieGroup = ([movieId, data]) => (
    <View key={movieId} style={styles.movieGroup}>
      <View style={styles.movieHeader}>
        <Image
          source={{ uri: data.movie.posterImage }}
          style={styles.poster}
        />
        <View style={styles.movieInfo}>
          <Text style={styles.movieTitle}>{data.movie.title}</Text>
          <Text style={styles.duration}>{data.movie.duration} min • {data.movie.language}</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Available Showtimes</Text>
      {data.showtimes.map((show, index) => {
        const { timeLabel, endLabel, dateLabel, isStarted } = formatShowtime(show);
        return (
          <TouchableOpacity
            key={index}
            style={[styles.showtimeCard, isStarted && styles.showtimeCardOngoing]}
            onPress={() => navigation.navigate('SeatSelection', {
              showtimeId: show._id,
              showtime: show
            })}
          >
            <View style={styles.timeContainer}>
              <View style={styles.timeRow}>
                <Text style={styles.time}>{timeLabel}</Text>
                {isStarted && (
                  <View style={styles.ongoingBadge}>
                    <Text style={styles.ongoingBadgeText}>NOW SHOWING</Text>
                  </View>
                )}
              </View>
              <Text style={styles.timeEnd}>Ends {endLabel}</Text>
              <Text style={styles.hall}>{show.hall.name}</Text>
              {show.ticketPrice != null && (
                <Text style={styles.price}>${show.ticketPrice.toFixed(2)} per ticket</Text>
              )}
            </View>
            <Text style={styles.bookText}>BOOK →</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Now Showing</Text>
        <Text style={styles.subtitle}>Select a movie and book your tickets</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {Object.keys(groupedShowtimes).length > 0 ? (
          Object.entries(groupedShowtimes).map(renderMovieGroup)
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No upcoming showtimes available</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  header: { padding: 20, paddingTop: 60 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  movieGroup: { marginBottom: 40 },
  movieHeader: { flexDirection: 'row', marginBottom: 16 },
  poster: { width: 80, height: 120, borderRadius: 12 },
  movieInfo: { marginLeft: 16, flex: 1, justifyContent: 'center' },
  movieTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
  duration: { fontSize: 14, color: '#AAA' },
  sectionLabel: { fontSize: 12, color: '#888', fontWeight: '700', marginBottom: 12, letterSpacing: 1 },
  showtimeCard: {
    backgroundColor: '#1C1C1E', padding: 18, borderRadius: 16,
    marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  showtimeCardOngoing: {
    borderWidth: 1,
    borderColor: '#4ADE8044',
  },
  timeContainer: { flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  time: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  timeEnd: { fontSize: 12, color: '#666', marginTop: 2 },
  ongoingBadge: {
    backgroundColor: '#4ADE8022',
    borderWidth: 1,
    borderColor: '#4ADE80',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ongoingBadgeText: { color: '#4ADE80', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  hall: { fontSize: 14, color: '#888', marginTop: 4 },
  price: { fontSize: 13, color: '#AAA', marginTop: 4, fontWeight: '600' },
  bookText: { color: '#E0E0E0', fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#666', fontSize: 16 }
});

export default CustomerShowtimesScreen;