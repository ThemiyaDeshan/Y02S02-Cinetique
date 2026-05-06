import React, { useContext } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Image, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Linking, 
  Dimensions 
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';

const { width } = Dimensions.get('window');

const MovieDetailScreen = () => {
  const { user, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();
  const route = useRoute();
  const { movie } = route.params;

  const openTrailer = () => {
    if (movie.trailerUrl) Linking.openURL(movie.trailerUrl);
    else Alert.alert('No trailer', 'Trailer URL not available');
  };

  const formatReleaseDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        
        {/* Hero Section (Big Poster & Title) */}
        <View style={styles.heroContainer}>
          <Image 
            source={{ uri: movie.posterImage }} 
            style={styles.poster} 
          />
          
          {/* Gradient Overlay Simulation */}
          <View style={styles.heroOverlay} />

          <View style={styles.heroContent}>
            {/* Meta Info Row */}
            <View style={styles.metaRow}>
              <View style={[
                styles.statusBadge, 
                movie.status === 'Now Showing' ? styles.nowShowing : 
                movie.status === 'Ended' ? styles.ended : styles.comingSoon
              ]}>
                <Text style={styles.statusText}>
                  {movie.status === 'Now Showing' ? 'NOW PLAYING' : 
                   movie.status === 'Ended' ? 'ENDED' : 'COMING SOON'}
                </Text>
              </View>
              <Text style={styles.metaText}>⏱ {movie.duration}m</Text>
              <Text style={styles.metaText}>★ {movie.language}</Text>
            </View>

            <Text style={styles.title} numberOfLines={2}>
              {movie.title.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Floating Action Card */}
        <View style={styles.actionCard}>
          <View style={styles.buttonRow}>
            {/* Watch Trailer Button - Always visible */}
            <TouchableOpacity 
              style={[styles.primaryBtn, { flex: 1 }]} 
              onPress={openTrailer}
            >
              <Text style={styles.primaryBtnText}>▶ WATCH TRAILER</Text>
            </TouchableOpacity>

            {/* Booking Button - Only for customers when Now Showing */}
            {user?.role !== 'admin' && movie.status === 'Now Showing' && (
              <TouchableOpacity 
                style={styles.secondaryBtn} 
                onPress={() => navigation.navigate('CustomerTabs', { screen: 'Showtimes' })}
              >
                <Text style={styles.secondaryBtnText}>🎟 BOOK TICKETS</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Status Messages - Shown below the buttons */}
          {user?.role !== 'admin' && (
            <View style={styles.statusMessageContainer}>
              {movie.status === 'Coming Soon' && (
                <Text style={styles.comingSoonAlert}>
                  Tickets not available yet
                </Text>
              )}

              {movie.status === 'Ended' && (
                <Text style={styles.endedAlert}>
                  This movie has ended. No bookings available.
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Information Sections */}
        <View style={styles.detailsContainer}>
          <Text style={styles.sectionLabel}>SYNOPSIS</Text>
          <Text style={styles.description}>{movie.description}</Text>

          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.sectionLabel}>DIRECTOR</Text>
              <Text style={styles.highlightText}>{movie.director || 'Unknown'}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.sectionLabel}>RELEASE</Text>
              <Text style={styles.highlightText}>{formatReleaseDate(movie.releaseDate)}</Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>GENRES</Text>
          <View style={styles.genreContainer}>
            {movie.genres?.map((genre, index) => (
              <View key={index} style={styles.genrePill}>
                <Text style={styles.genreText}>{genre}</Text>
              </View>
            ))}
            {(!movie.genres || movie.genres.length === 0) && (
              <Text style={styles.description}>No genres listed</Text>
            )}
          </View>
          
          {/* Bottom spacing */}
          <View style={{ height: 40 }} />
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  heroContainer: {
    width: '100%',
    height: 500,
    position: 'relative',
  },
  poster: {
    width: width,
    height: 500,
    resizeMode: 'cover',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 10, 0.6)',
    top: 250,
  },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: 40,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  nowShowing: {
    backgroundColor: '#FFFFFF',
  },
  comingSoon: {
    backgroundColor: '#333333',
  },
  ended: {
    backgroundColor: '#FF453A',
  },
  statusText: {
    color: '#000000',
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
  },
  metaText: {
    color: '#E0E0E0',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 40,
  },
  
  actionCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10,
    zIndex: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  statusMessageContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  comingSoonAlert: {
    color: '#FF9F0A',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  endedAlert: {
    color: '#FF453A',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },

  subActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 20,
  },
  iconBtn: {
    padding: 8,
  },
  ratingIconText: {
    color: '#A0A0A5',
    fontSize: 12,
    fontWeight: '700',
  },

  detailsContainer: {
    padding: 24,
    paddingTop: 30,
  },
  sectionLabel: {
    fontSize: 11,
    color: '#8E8E93',
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: '#D1D1D6',
    marginBottom: 32,
  },
  infoGrid: {
    flexDirection: 'row',
    marginBottom: 32,
    gap: 40,
  },
  infoCol: {
    flex: 1,
  },
  highlightText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  genreContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  genrePill: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  genreText: {
    color: '#A0A0A5',
    fontSize: 13,
    fontWeight: '600',
  }
});

export default MovieDetailScreen;