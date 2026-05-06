import React, { useContext } from 'react';
import { 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View, 
  SafeAreaView, 
  ScrollView,
  StatusBar,
  Platform
} from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import PromoCarousel from '../components/PromoCarousel';

const MenuButton = ({ icon, title, onPress, isLast }) => (
  <TouchableOpacity 
    style={[styles.menuItem, !isLast && styles.menuItemBorder]} 
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={styles.menuItemLeft}>
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={styles.menuText}>{title}</Text>
    </View>
    <Text style={styles.chevron}>›</Text>
  </TouchableOpacity>
);

const CustomerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigation = useNavigation();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <SafeAreaView style={styles.mainContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.content}>
          
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.greeting}>WELCOME BACK</Text>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name?.toUpperCase() || 'CINEPHILE'}
            </Text>
          </View>

          {/* Premium Info Card */}
          <View style={styles.memberCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>PREMIUM ACCESS</Text>
              <View style={styles.badgeContainer}>
                <Text style={styles.starIcon}>✦</Text>
              </View>
            </View>
            <Text style={styles.cardDescription}>
              Ready for your next cinematic experience? Discover the latest blockbusters, explore indie gems, and immerse yourself in the magic of movies.
            </Text>
          </View>

          {/* Promotional Carousel */}
          <PromoCarousel />

          {/* Primary Action */}
          <TouchableOpacity 
            style={styles.primaryBtn} 
            onPress={() => navigation.navigate('Movies')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>BROWSE MOVIES</Text>
            <Text style={styles.primaryBtnArrow}>→</Text>
          </TouchableOpacity>

          {/* Secondary Actions Menu */}
          <View style={styles.menuContainer}>
            <MenuButton 
              icon="🎫" 
              title="My Bookings" 
              onPress={() => navigation.navigate('MyBookings')} 
            />
            <MenuButton 
              icon="⭐" 
              title="My Reviews" 
              onPress={() => navigation.navigate('MyReviews')} 
            />
            <MenuButton 
              icon="🎧" 
              title="Support Tickets" 
              onPress={() => navigation.navigate('MyTickets')} 
              isLast={true}
            />
          </View>

          {/* Logout Action */}
          <TouchableOpacity 
            style={styles.logoutBtn} 
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutBtnText}>Log Out</Text>
          </TouchableOpacity>

          {/* Bottom padding for smooth scrolling */}
          <View style={styles.bottomPadding} />

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  mainContainer: { 
    flex: 1, 
    backgroundColor: '#000000', // True black for better modern OLED contrast
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 16 : 16,
  },
  
  // Header Styles
  header: {
    marginBottom: 32,
  },
  greeting: {
    fontSize: 13,
    color: '#8E8E93',
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  userName: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },

  // Card Styles
  memberCard: {
    backgroundColor: '#121212',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)', // Subtle border for depth
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 12,
    color: '#E0E0E0',
    fontWeight: '700',
    letterSpacing: 2,
  },
  badgeContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  starIcon: {
    color: '#000000',
    fontSize: 12,
  },
  cardDescription: {
    fontSize: 15,
    lineHeight: 24,
    color: '#8E8E93',
    fontWeight: '400',
  },

  // Primary Button Styles
  primaryBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  primaryBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  primaryBtnArrow: {
    color: '#000000',
    fontSize: 20,
    fontWeight: 'bold',
  },

  // Menu Container Styles
  menuContainer: {
    backgroundColor: '#121212',
    borderRadius: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 20,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 18,
    marginRight: 16,
  },
  menuText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  chevron: {
    color: '#4A4A4A',
    fontSize: 24,
    fontWeight: '300',
    marginBottom: 4,
  },

  logoutBtn: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 69, 58, 0.1)',
  },
  logoutBtnText: {
    color: '#FF453A',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  
  bottomPadding: {
    height: 60,
  }
});

export default CustomerDashboard;