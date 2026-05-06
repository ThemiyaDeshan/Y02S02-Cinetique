import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Image, Alert, Modal, SectionList, StatusBar } from 'react-native';
import axios from 'axios';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const GENRES_LIST = [
  'Action', 'Sci-Fi', 'Drama', 'Thriller', 'Horror',
  'Comedy', 'Documentary', 'Adventure', 'Romance', 'Animation'
];

const MovieListScreen = () => {
  const [nowShowingMovies, setNowShowingMovies] = useState([]);
  const [comingSoonMovies, setComingSoonMovies] = useState([]);
  const [endedMovies, setEndedMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const { user, apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();

  useEffect(() => {
    fetchMovies();
  }, [search, selectedGenres]);

  const fetchMovies = async () => {
    try {
      let url = `${apiBase}/movies`;
      const params = new URLSearchParams();
      
      if (search) params.append('search', search);
      if (selectedGenres.length > 0) params.append('genres', selectedGenres.join(','));

      const query = params.toString();
      const res = await axios.get(query ? `${url}?${query}` : url);
      
      const nowShowing = res.data.filter(movie => movie.status === 'Now Showing');
      const comingSoon = res.data.filter(movie => movie.status === 'Coming Soon');
      const ended = res.data.filter(movie => movie.status === 'Ended');
      
      setNowShowingMovies(nowShowing);
      setComingSoonMovies(comingSoon);
      setEndedMovies(ended);
    } catch (err) {
      Alert.alert('Error', 'Failed to load movies');
    }
  };

  useFocusEffect(
    useCallback(() => {
      console.log('MovieListScreen focused - refreshing...');
      fetchMovies();
    }, [search, selectedGenres])
  );

  const toggleGenre = (genre) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const clearFilters = () => {
    setSelectedGenres([]);
    setSearch('');
    setFilterModalVisible(false);
  };

  const deleteMovie = async (id) => {
    Alert.alert('Delete Movie?', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${apiBase}/movies/${id}`);
            fetchMovies();
            Alert.alert('Success', 'Movie deleted');
          } catch (err) {
            Alert.alert('Error', 'Failed to delete');
          }
        }
      }
    ]);
  };

  const renderMovie = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('MovieDetail', { movie: item })} activeOpacity={0.8}>
      <View style={styles.card}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: item.posterImage }} style={styles.poster} />
          
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.info}>
            {item.genres?.join(', ') || 'No genres'} • {item.duration}m
          </Text>
          <Text style={styles.director}>Dir: {item.director}</Text>
        </View>

        {user?.role === 'admin' && (
          <View style={styles.adminButtons}>
            <TouchableOpacity style={styles.editBtn} onPress={(e) => {
              e.stopPropagation();
              navigation.navigate('EditMovie', { movie: item });
            }}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.deleteBtn} onPress={(e) => {
              e.stopPropagation();
              deleteMovie(item._id);
            }}>
              <Text style={styles.deleteBtnText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const sections = [];
  
  if (nowShowingMovies.length > 0) {
    sections.push({
      title: 'Now Showing',
      data: nowShowingMovies,
    });
  }
  
  if (comingSoonMovies.length > 0) {
    sections.push({
      title: 'Coming Soon',
      data: comingSoonMovies,
    });
  }

  if (endedMovies.length > 0) {
    sections.push({ 
      title: 'Ended', 
      data: endedMovies,
    });
  }

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{section.title}</Text>
      <View style={styles.sectionBadge}>
        <Text style={styles.sectionCount}>{section.data.length}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      
      {/* Screen Title */}
      <View style={styles.headerContainer}>
        <Text style={styles.mainTitle}>Discover</Text>
        <Text style={styles.subTitle}>Find your favorite movies</Text>
      </View>

      {/* Inline Search & Filter Row */}
      <View style={styles.searchFilterRow}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search movies..."
            placeholderTextColor="#888"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <TouchableOpacity 
          style={[styles.filterIconButton, selectedGenres.length > 0 && styles.filterIconButtonActive]} 
          onPress={() => setFilterModalVisible(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.filterIconText}>⚙️</Text>
          {selectedGenres.length > 0 && (
            <View style={styles.activeFilterIndicator}>
              <Text style={styles.activeFilterText}>{selectedGenres.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {sections.length > 0 ? (
        <SectionList
          sections={sections}
          keyExtractor={item => item._id}
          renderItem={renderMovie}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sectionListContent}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎬</Text>
          <Text style={styles.emptyText}>No movies found</Text>
          <Text style={styles.emptySubText}>Try adjusting your search or filters</Text>
        </View>
      )}

      {user?.role === 'admin' && (
        <View style={styles.fabContainer}>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddMovie')}>
            <Text style={styles.addBtnText}>+ Add New Movie</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Genre Filter Modal */}
      <Modal visible={filterModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalDragHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter by Genres</Text>
              <Text style={styles.modalSubtitle}>Select multiple genres to narrow your search</Text>
            </View>

            <View style={styles.genresContainer}>
              {GENRES_LIST.map(genre => (
                <TouchableOpacity
                  key={genre}
                  style={[styles.genreChip, selectedGenres.includes(genre) && styles.genreChipActive]}
                  onPress={() => toggleGenre(genre)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.genreText, selectedGenres.includes(genre) && styles.genreTextActive]}>
                    {genre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.clearBtn} onPress={clearFilters}>
                <Text style={styles.clearBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={() => setFilterModalVisible(false)}>
                <Text style={styles.applyBtnText}>
                  Show Results {selectedGenres.length > 0 ? `(${selectedGenres.length})` : ''}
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
  container: { 
    flex: 1, 
    paddingTop: StatusBar.currentHeight || 44,
    paddingHorizontal: 20,
    backgroundColor: '#121212'
  },
  
  /* Header Styles */
  headerContainer: {
    marginTop: 10,
    marginBottom: 20,
  },
  mainTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subTitle: {
    color: '#888888',
    fontSize: 14,
    marginTop: 4,
    fontWeight: '500',
  },

  /* Search & Filter Inline Row */
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
    color: '#888',
  },
  searchInput: { 
    flex: 1,
    fontSize: 15, 
    color: '#FFFFFF',
  },
  filterIconButton: {
    width: 52,
    height: 52,
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2A2A',
    position: 'relative',
  },
  filterIconButtonActive: {
    borderColor: '#FFFFFF',
  },
  filterIconText: {
    fontSize: 20,
  },
  activeFilterIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#3b82f6', // Bright accent color
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#121212',
  },
  activeFilterText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  
  /* Section Headers */
  sectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center',
    paddingVertical: 12, 
    marginTop: 10, 
    marginBottom: 12,
    backgroundColor: '#121212'
  },
  sectionHeaderText: { 
    color: '#FFFFFF', 
    fontSize: 20, 
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionBadge: {
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 10,
  },
  sectionCount: { 
    color: '#AAAAAA', 
    fontSize: 12, 
    fontWeight: '700',
  },
  sectionListContent: { 
    paddingBottom: 100 // Extra space for FAB
  },
  
  /* Movie Cards */
  card: { 
    backgroundColor: '#1E1E1E', 
    borderRadius: 20, 
    marginBottom: 20, 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  imageContainer: {
    position: 'relative',
  },
  poster: { 
    width: '100%', 
    height: 420,
    resizeMode: 'cover' 
  },
  statusBadge: { 
    position: 'absolute', 
    top: 16, 
    left: 16,
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backdropFilter: 'blur(10px)',
  },
  statusText: { 
    color: '#FFFFFF', 
    fontSize: 10, 
    fontWeight: '800', 
    letterSpacing: 1,
  },
  cardInfo: {
    padding: 20,
  },
  title: { 
    color: '#FFFFFF', 
    fontSize: 20, 
    fontWeight: '800', 
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  info: { 
    fontSize: 14, 
    color: '#AAAAAA', 
    fontWeight: '500',
    marginBottom: 4,
  },
  director: { 
    fontSize: 13, 
    color: '#666666', 
    fontWeight: '500',
  },
  
  /* Refined Admin Buttons */
  adminButtons: { 
    flexDirection: 'row', 
    padding: 16, 
    paddingTop: 0,
    gap: 12,
  },
  editBtn: { 
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)', 
    paddingVertical: 12, 
    borderRadius: 12, 
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  deleteBtn: { 
    flex: 1,
    backgroundColor: 'rgba(255, 69, 58, 0.1)', 
    paddingVertical: 12, 
    borderRadius: 12, 
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.3)',
    alignItems: 'center',
  },
  editBtnText: { color: '#E0E0E0', fontWeight: '700', fontSize: 14 },
  deleteBtnText: { color: '#FF453A', fontWeight: '700', fontSize: 14 },
  
  /* Floating Add Button */
  fabContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
  },
  addBtn: { 
    backgroundColor: '#FFFFFF', 
    paddingVertical: 18, 
    borderRadius: 16, 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  addBtnText: { color: '#000000', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  
  /* Empty State */
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  emptySubText: { color: '#666', fontSize: 14 },

  /* Dark Theme Modal Styles */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { 
    backgroundColor: '#1E1E1E', 
    borderTopLeftRadius: 32, 
    borderTopRightRadius: 32, 
    padding: 24, 
    paddingTop: 12,
    maxHeight: '90%' 
  },
  modalDragHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: { marginBottom: 24 },
  modalTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: '#888888' },
  genresContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 32 },
  genreChip: { 
    paddingHorizontal: 16, 
    paddingVertical: 10, 
    borderRadius: 20, 
    backgroundColor: '#2A2A2A', 
    borderWidth: 1, 
    borderColor: '#333' 
  },
  genreChipActive: { 
    backgroundColor: '#FFFFFF', 
    borderColor: '#FFFFFF' 
  },
  genreText: { fontSize: 14, color: '#AAAAAA', fontWeight: '600' },
  genreTextActive: { color: '#000000', fontWeight: '700' },
  
  modalButtons: { flexDirection: 'row', gap: 12, paddingBottom: 20 },
  clearBtn: { 
    flex: 1, 
    padding: 16, 
    borderRadius: 16, 
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, 
    borderColor: '#333', 
    alignItems: 'center' 
  },
  clearBtnText: { color: '#E0E0E0', fontWeight: '700', fontSize: 15 },
  applyBtn: { 
    flex: 2, 
    padding: 16, 
    borderRadius: 16, 
    backgroundColor: '#FFFFFF', 
    alignItems: 'center' 
  },
  applyBtnText: { color: '#000000', fontWeight: '800', fontSize: 15 }
});

export default MovieListScreen;