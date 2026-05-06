import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
} from 'react-native';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const POLL_INTERVAL_MS = 5 * 60 * 1000;

const PromoCarousel = () => {
  const [promos, setPromos] = useState([]);
  const { apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();

  useEffect(() => {
    if (!apiBase) return;

    fetchActivePromos();

    const interval = setInterval(fetchActivePromos, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [apiBase]);

  const fetchActivePromos = async () => {
    try {
      const res = await axios.get(`${apiBase}/showtimes/promo`);
      setPromos(res.data);
    } catch (err) {
      console.error('Failed to load promos:', err);
    }
  };

  const handlePromoPress = (promo) => {
    navigation.navigate('SeatSelection', {
      showtimeId: promo._id,
      showtime: promo
    });
  };

  const formatExpiry = (expiryDate) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const hoursLeft = Math.ceil((expiry - now) / (1000 * 60 * 60));

    if (hoursLeft <= 0) return 'Expired';
    if (hoursLeft < 24) return `${hoursLeft}H LEFT`;
    return `${Math.ceil(hoursLeft / 24)}D LEFT`;
  };

  const renderPromoItem = ({ item }) => (
    <TouchableOpacity
      style={styles.promoCard}
      onPress={() => handlePromoPress(item)}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: item.promoPoster }}
        style={styles.promoImage}
        resizeMode="cover"
      />

      {/* Overlay */}
      <View style={styles.promoOverlay}>
        <View style={styles.promoInfo}>
          <Text style={styles.movieTitle} numberOfLines={1}>
            {item.movie?.title?.toUpperCase()}
          </Text>
          
          <View style={styles.promoDetails}>
            <Text style={styles.hallName}>{item.hall?.name?.toUpperCase()}</Text>
            <Text style={styles.dotSeparator}>•</Text>
            <Text style={styles.showtime}>
              {new Date(item.startTime).toLocaleTimeString('en-US', {
                hour: 'numeric', minute: '2-digit'
              })}
            </Text>
          </View>

          <View style={styles.expiryBadge}>
            <Text style={styles.expiryText}>{formatExpiry(item.promoExpiresAt)}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (promos.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>FEATURED OFFERS</Text>
        <Text style={styles.subtitle}>Limited time promotions</Text>
      </View>

      <FlatList
        data={promos}
        keyExtractor={item => item._id}
        renderItem={renderPromoItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        snapToInterval={width - 40}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 32,
  },
  header: {
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  title: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  listContent: {
    paddingHorizontal: 0,
    paddingRight: 16,
  },
  promoCard: {
    width: width - 48,
    marginRight: 16,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  promoImage: {
    width: '100%',
    height: 240,
  },
  promoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  promoInfo: {
    gap: 8,
  },
  movieTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  promoDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  hallName: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    letterSpacing: 1,
  },
  dotSeparator: {
    color: '#4A4A4A',
    marginHorizontal: 8,
    fontSize: 12,
  },
  showtime: {
    fontSize: 12,
    color: '#E0E0E0',
    fontWeight: '700',
    letterSpacing: 1,
  },
  expiryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 4,
  },
  expiryText: {
    fontSize: 10,
    color: '#000000',
    fontWeight: '800',
    letterSpacing: 1,
  },
});

export default PromoCarousel;