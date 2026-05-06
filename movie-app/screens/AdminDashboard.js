import { useContext } from 'react';
import { 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View, 
  SafeAreaView, 
  Platform, 
  ScrollView 
} from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigation = useNavigation();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          
          <Text style={styles.systemConsoleText}>S Y S T E M   C O N S O L E</Text>
          
          <View style={styles.headerGroup}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.adminText}>{user?.name || 'Administrator'}.</Text>
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Icon name="log-out-outline" size={20} color="#E8C3B8" />
            <Text style={styles.logoutText}>LOGOUT</Text>
          </TouchableOpacity>

          {/* Manage Movies */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Orchestrate your cinematic library.</Text>
            <Text style={styles.cardBody}>
              Global control for movies, metadata, and content management.
            </Text>
            <TouchableOpacity 
              style={styles.manageBtn} 
              onPress={() => navigation.navigate('MovieList')}
            >
              <Icon name="film" size={20} color="#111111" />
              <Text style={styles.manageBtnText}>MANAGE MOVIES</Text>
            </TouchableOpacity>
          </View>

          {/* Manage Cinema Halls */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Manage Cinema Halls & Seating.</Text>
            <Text style={styles.cardBody}>
              Create and monitor screening halls with facilities.
            </Text>
            <TouchableOpacity 
              style={styles.manageBtn} 
              onPress={() => navigation.navigate('CinemaHallList')}
            >
              <Icon name="business" size={20} color="#111111" />
              <Text style={styles.manageBtnText}>MANAGE CINEMA HALLS</Text>
            </TouchableOpacity>
          </View>

          {/* Manage Showtimes */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Manage Showtimes & Schedules.</Text>
            <Text style={styles.cardBody}>
              Create, edit and monitor movie screening times across halls.
            </Text>
            <TouchableOpacity 
              style={styles.manageBtn} 
              onPress={() => navigation.navigate('ShowtimeList')}
            >
              <Icon name="time-outline" size={20} color="#111111" />
              <Text style={styles.manageBtnText}>MANAGE SHOWTIMES</Text>
            </TouchableOpacity>
          </View>

          {/* Manage Bookings */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>View & Verify Bookings.</Text>
            <Text style={styles.cardBody}>
              Review customer bookings, verify payment slips, and confirm or cancel reservations.
            </Text>
            <TouchableOpacity 
              style={styles.manageBtn} 
              onPress={() => navigation.navigate('AdminBookings')}
            >
              <Icon name="ticket-outline" size={20} color="#111111" />
              <Text style={styles.manageBtnText}>VIEW BOOKINGS</Text>
            </TouchableOpacity>
          </View>

          {/* Support Tickets */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Support Tickets.</Text>
            <Text style={styles.cardBody}>
              View and manage customer support requests, update ticket statuses, and resolve reported issues.
            </Text>
            <TouchableOpacity
              style={styles.manageBtn}
              onPress={() => navigation.navigate('AdminTickets')}
            >
              <Icon name="help-circle-outline" size={20} color="#111111" />
              <Text style={styles.manageBtnText}>VIEW TICKETS</Text>
            </TouchableOpacity>
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#111111' },
  scrollContainer: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  container: { 
    flex: 1, 
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 40 : 20, 
  },
  systemConsoleText: {
    color: '#FFFFFF', opacity: 0.8, fontSize: 10, fontWeight: '700',
    letterSpacing: 3, marginBottom: 24,
  },
  headerGroup: { marginBottom: 24 },
  welcomeText: { fontSize: 40, fontWeight: 'bold', color: '#FFFFFF', lineHeight: 44 },
  adminText: { fontSize: 40, fontWeight: 'bold', color: '#666666', lineHeight: 44 },
  logoutBtn: { 
    flexDirection: 'row', backgroundColor: '#252525', paddingVertical: 12, 
    paddingHorizontal: 20, borderRadius: 24, alignItems: 'center', 
    alignSelf: 'flex-start', marginBottom: 40 
  },
  logoutText: { 
    color: '#E8C3B8', fontSize: 13, fontWeight: '700', letterSpacing: 1, marginLeft: 8 
  },
  card: { 
    backgroundColor: '#181818', padding: 32, borderRadius: 16, 
    borderWidth: 1, borderColor: '#2A2A2A', marginBottom: 24 
  },
  cardTitle: { 
    fontSize: 32, fontWeight: 'bold', color: '#FFFFFF', 
    lineHeight: 38, marginBottom: 16, letterSpacing: -0.5 
  },
  cardBody: { 
    fontSize: 15, color: '#888888', lineHeight: 24, marginBottom: 32 
  },
  manageBtn: { 
    flexDirection: 'row', backgroundColor: '#FFFFFF', paddingVertical: 16, 
    paddingHorizontal: 24, borderRadius: 30, alignItems: 'center', justifyContent: 'center' 
  },
  manageBtnText: { 
    color: '#111111', fontSize: 14, fontWeight: 'bold', letterSpacing: 1, marginLeft: 10 
  }
});

export default AdminDashboard;