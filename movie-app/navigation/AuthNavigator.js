import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useContext } from 'react';
import { StyleSheet, Platform, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Icon from 'react-native-vector-icons/Ionicons';
import { AuthContext } from '../context/AuthContext';

import LoginScreen from '../screens/LoginScreen';
import CustomerRegisterScreen from '../screens/CustomerRegisterScreen';
import AdminDashboard from '../screens/AdminDashboard';
import CustomerDashboard from '../screens/CustomerDashboard';
import MovieListScreen from '../screens/MovieListScreen';
import AddMovieScreen from '../screens/AddMovieScreen';
import EditMovieScreen from '../screens/EditMovieScreen';
import MovieDetailScreen from '../screens/MovieDetailScreen';

import AddCinemaHallScreen from '../screens/AddCinemaHallScreen';
import EditCinemaHallScreen from '../screens/EditCinemaHallScreen';
import CinemaHallListScreen from '../screens/CinemaHallListScreen';
import CinemaHallDetailScreen from '../screens/CinemaHallDetailScreen';

import AddShowtimeScreen from '../screens/AddShowtimeScreen';
import ShowtimeListScreen from '../screens/ShowtimeListScreen';
import EditShowtimeScreen from '../screens/EditShowtimeScreen';
import CustomerShowtimesScreen from '../screens/CustomerShowtimesScreen';

import SeatSelectionScreen from '../screens/SeatSelectionScreen';
import MyBookingsScreen from '../screens/MyBookingsScreen';
import AdminBookingsScreen from '../screens/AdminBookingsScreen';

import ReviewsScreen from '../screens/ReviewsScreen';
import WriteReviewScreen from '../screens/WriteReviewScreen';
import ReviewDetailScreen from '../screens/ReviewDetailScreen';
import MyReviewsScreen from '../screens/MyReviewsScreen';

import MyTicketsScreen from '../screens/MyTicketsScreen';
import RaiseTicketScreen from '../screens/RaiseTicketScreen';
import TicketDetailScreen from '../screens/TicketDetailScreen';
import AdminTicketsScreen from '../screens/AdminTicketsScreen';

const Stack = createNativeStackNavigator();
const CustomerTab = createBottomTabNavigator();

const CustomerTabs = () => (
  <CustomerTab.Navigator 
    screenOptions={({ route }) => ({ 
      headerShown: false,
      tabBarShowLabel: false,
      tabBarActiveTintColor: '#FFFFFF',
      tabBarInactiveTintColor: '#8E8E93',
      
      tabBarStyle: styles.floatingTabBar,
      tabBarBackground: () => (
        <View style={styles.blurContainer}>
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
        </View>
      ),
      
      tabBarIcon: ({ focused, color }) => {
        let iconName;
        if (route.name === 'Home') {
          iconName = focused ? 'home' : 'home-outline';
        } else if (route.name === 'Movies') {
          iconName = focused ? 'film' : 'film-outline';
        } else if (route.name === 'Showtimes') {
          iconName = focused ? 'calendar' : 'calendar-outline';
        } else if (route.name === 'Halls') {
          iconName = focused ? 'business' : 'business-outline';
        }
        
        return (
          <View style={styles.iconContainer}>
            <Icon 
              name={iconName} 
              size={focused ? 26 : 24}
              color={color} 
            />
            {/* Custom Active Dot Indicator */}
            {focused && <View style={styles.activeDot} />}
          </View>
        );
      },
    })}
  >
    <CustomerTab.Screen name="Home" component={CustomerDashboard} />
    <CustomerTab.Screen name="Movies" component={MovieListScreen} />
    <CustomerTab.Screen name="Halls" component={CinemaHallListScreen} />
    <CustomerTab.Screen name="Showtimes" component={CustomerShowtimesScreen} />
  </CustomerTab.Navigator>
);

const AdminStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
    <Stack.Screen name="MovieList" component={MovieListScreen} />
    <Stack.Screen name="AddMovie" component={AddMovieScreen} />
    <Stack.Screen name="EditMovie" component={EditMovieScreen} />
    <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />

    <Stack.Screen name="CinemaHallList" component={CinemaHallListScreen} />
    <Stack.Screen name="AddCinemaHall" component={AddCinemaHallScreen} />
    <Stack.Screen name="EditCinemaHall" component={EditCinemaHallScreen} />
    <Stack.Screen name="CinemaHallDetail" component={CinemaHallDetailScreen} />

    <Stack.Screen name="ShowtimeList" component={ShowtimeListScreen} />
    <Stack.Screen name="AddShowtime" component={AddShowtimeScreen} />
    <Stack.Screen name="EditShowtime" component={EditShowtimeScreen} />

    <Stack.Screen name="AdminBookings" component={AdminBookingsScreen} />

    <Stack.Screen name="AdminTickets" component={AdminTicketsScreen} />
  </Stack.Navigator>
);

const CustomerStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
    <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
    <Stack.Screen name="CinemaHallDetail" component={CinemaHallDetailScreen} />

    <Stack.Screen name="SeatSelection" component={SeatSelectionScreen} />
    <Stack.Screen name="MyBookings" component={MyBookingsScreen} />

    <Stack.Screen name="Reviews" component={ReviewsScreen} />
    <Stack.Screen name="WriteReview" component={WriteReviewScreen} />
    <Stack.Screen name="ReviewDetail" component={ReviewDetailScreen} />
    <Stack.Screen name="MyReviews" component={MyReviewsScreen} />

    <Stack.Screen name="MyTickets" component={MyTicketsScreen} />
    <Stack.Screen name="RaiseTicket" component={RaiseTicketScreen} />
    <Stack.Screen name="TicketDetail" component={TicketDetailScreen} />
  </Stack.Navigator>
);

const AuthNavigator = () => {
  const { user } = useContext(AuthContext);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={CustomerRegisterScreen} />
        </>
      ) : user.role === 'admin' ? (
        <Stack.Screen name="AdminStack" component={AdminStack} />
      ) : (
        <Stack.Screen name="CustomerStack" component={CustomerStack} />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  floatingTabBar: {
    position: 'absolute',
    bottom: 25,
    left: 20,
    right: 20,
    height: 65,
    borderRadius: 35,
    backgroundColor: 'rgba(28, 28, 30, 0.6)',
    borderTopWidth: 0,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
  },
  blurContainer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 35,
    overflow: 'hidden',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    top: Platform.OS === 'ios' ? 12 : 0, 
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    bottom: -10,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 2,
  },
});

export default AuthNavigator;