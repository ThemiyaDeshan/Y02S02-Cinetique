import React, { useState, useContext, useEffect } from 'react';
import { 
  View, Text, ScrollView, Image, StyleSheet, Dimensions, 
  TouchableOpacity, Modal, Alert 
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

const { width } = Dimensions.get('window');

const CinemaHallDetailScreen = () => {
  const { baseUrl, apiBase, token, user } = useContext(AuthContext);
  const route = useRoute();
  const navigation = useNavigation();
  const { hall } = route.params;

  const [selectedImage, setSelectedImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [averageRating, setAverageRating] = useState(hall.averageRating || 0);
  const [totalReviews, setTotalReviews] = useState(hall.totalReviews || 0);

  useEffect(() => {
    fetchReviewStats();
  }, []);

  const fetchReviewStats = async () => {
    try {
      const res = await axios.get(`${apiBase}/reviews/cinema/${hall._id}?page=1&limit=1`);
      if (res.data && res.data.stats) {
        setAverageRating(res.data.stats.averageRating || 0);
        setTotalReviews(res.data.stats.totalReviews || 0);
      }
    } catch (error) {
      console.error('Failed to fetch review stats:', error);
    }
  };

  const openImage = (imageUrl) => {
    setSelectedImage(imageUrl);
    setModalVisible(true);
  };

  const handleWriteReview = () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please login to write a review', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Login', onPress: () => navigation.navigate('Login') }
      ]);
      return;
    }
    
    if (user.role === 'admin') {
      Alert.alert('Not Available', 'Admin accounts cannot write reviews');
      return;
    }

    navigation.navigate('WriteReview', { 
      cinemaId: hall._id, 
      cinemaName: hall.name 
    });
  };

  const handleViewReviews = () => {
    navigation.navigate('Reviews', { 
      cinemaId: hall._id, 
      cinemaName: hall.name 
    });
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<Text key={i} style={styles.starFilled}>★</Text>);
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(<Text key={i} style={styles.starHalf}>½</Text>);
      } else {
        stars.push(<Text key={i} style={styles.starEmpty}>☆</Text>);
      }
    }
    return stars;
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover Photo - Big Hero */}
        <TouchableOpacity onPress={() => openImage(hall.coverImage)}>
          <Image 
            source={{ uri: hall.coverImage }} 
            style={styles.heroImage} 
          />
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.name}>{hall.name}</Text>
          <Text style={styles.location}>{hall.location}</Text>

          {/* Rating Section */}
          <View style={styles.ratingSection}>
            <View style={styles.ratingRow}>
              <Text style={styles.averageRating}>
                {averageRating > 0 ? averageRating.toFixed(1) : 'NEW'}
              </Text>
              <View style={styles.starsContainer}>
                {renderStars(averageRating)}
              </View>
            </View>
            <Text style={styles.reviewCount}>
              {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.reviewsBtn}
              onPress={handleViewReviews}
            >
              <Text style={styles.reviewsBtnText}>📖 READ REVIEWS</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.writeReviewBtn}
              onPress={handleWriteReview}
            >
              <Text style={styles.writeReviewBtnText}>✏️ WRITE A REVIEW</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.seatingInfo}>
            <Text style={styles.seatingTitle}>SEATING CAPACITY</Text>
            <Text style={styles.seatsBig}>
              {hall.rows} Rows × {hall.columns} Columns
            </Text>
            <Text style={styles.totalSeats}>{hall.totalSeats} Total Seats</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>FACILITIES</Text>
            <View style={styles.facilitiesContainer}>
              {hall.facilities?.map((fac, index) => (
                <View key={index} style={styles.facilityPill}>
                  <Text style={styles.facilityText}>{fac}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>STATUS</Text>
            <View style={[styles.statusBadge, hall.isActive ? styles.active : styles.inactive]}>
              <Text style={styles.statusText}>
                {hall.isActive ? 'Currently Available' : 'Not Available'}
              </Text>
            </View>
          </View>

          {/* Gallery Section */}
          {hall.galleryImages && hall.galleryImages.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>GALLERY</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.galleryScroll}>
                {hall.galleryImages.map((img, index) => (
                  <TouchableOpacity key={index} onPress={() => openImage(img)}>
                    <Image 
                      source={{ uri: img }} 
                      style={styles.galleryImage} 
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Full Screen Image Modal */}
      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setModalVisible(false)}
        >
          <Image 
            source={{ uri: selectedImage }} 
            style={styles.fullImage} 
            resizeMode="contain"
          />
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  heroImage: { width: '100%', height: 320, resizeMode: 'cover' },
  content: { padding: 24 },
  name: { fontSize: 32, fontWeight: '900', color: '#FFF', marginBottom: 8 },
  location: { fontSize: 16, color: '#888', marginBottom: 20 },
  
  ratingSection: {
    backgroundColor: '#1C1C1E',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  averageRating: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFD700',
    marginRight: 12,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starFilled: {
    color: '#FFD700',
    fontSize: 22,
    marginHorizontal: 2,
  },
  starHalf: {
    color: '#FFD700',
    fontSize: 22,
    marginHorizontal: 2,
  },
  starEmpty: {
    color: '#444',
    fontSize: 22,
    marginHorizontal: 2,
  },
  reviewCount: {
    color: '#888',
    fontSize: 13,
  },
  
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 30,
  },
  reviewsBtn: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3A3A3C',
  },
  reviewsBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  writeReviewBtn: {
    flex: 1,
    backgroundColor: '#FFD700',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  writeReviewBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
  },
  
  seatingInfo: { backgroundColor: '#1C1C1E', padding: 24, borderRadius: 16, marginBottom: 30 },
  seatingTitle: { fontSize: 11, color: '#888', letterSpacing: 2, marginBottom: 8 },
  seatsBig: { fontSize: 28, fontWeight: '800', color: '#FFF' },
  totalSeats: { fontSize: 16, color: '#AAA', marginTop: 8 },
  section: { marginBottom: 32 },
  sectionLabel: { fontSize: 11, color: '#888', fontWeight: '700', letterSpacing: 2, marginBottom: 12 },
  facilitiesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  facilityPill: { backgroundColor: '#1C1C1E', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 30 },
  facilityText: { color: '#CCC', fontSize: 14 },
  statusBadge: { padding: 16, borderRadius: 16, alignItems: 'center' },
  active: { backgroundColor: '#4ADE80' },
  inactive: { backgroundColor: '#F87171' },
  statusText: { fontWeight: '700', fontSize: 16 },
  galleryScroll: { flexDirection: 'row', gap: 12 },
  galleryImage: { width: 180, height: 120, borderRadius: 12 },

  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.95)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  fullImage: { 
    width: width, 
    height: '90%' 
  }
});

export default CinemaHallDetailScreen;