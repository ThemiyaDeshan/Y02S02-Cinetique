import React, { useState, useContext } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  Image, 
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Modal
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GENRES_LIST = [
  'Action', 'Sci-Fi', 'Drama', 'Thriller', 'Horror',
  'Comedy', 'Documentary', 'Adventure', 'Romance', 'Animation'
];

const formatDateMMDDYYYY = (date) => {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
};

const AddMovieScreen = () => {
  const [form, setForm] = useState({
    title: '', description: '', releaseDate: '', duration: '',
    language: '', rating: '0', trailerUrl: '', status: 'Now Showing', director: ''
  });
  const [genres, setGenres] = useState([]);
  const [poster, setPoster] = useState(null);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { apiBase } = useContext(AuthContext);
  const navigation = useNavigation();

  const toggleGenre = (genre) => {
    if (genres.includes(genre)) {
      setGenres(genres.filter(g => g !== genre));
    } else {
      setGenres([...genres, genre]);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8
    });
    if (!result.canceled) setPoster(result.assets[0]);
  };

  const onDateChange = (event, date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event.type === 'set' && date) {
        setSelectedDate(date);
        setForm({ ...form, releaseDate: formatDateMMDDYYYY(date) });
      }
    } else {
      if (date) {
        setSelectedDate(date);
        setForm({ ...form, releaseDate: formatDateMMDDYYYY(date) });
      }
    }
  };

  const confirmIOSDate = () => {
    setForm({ ...form, releaseDate: formatDateMMDDYYYY(selectedDate) });
    setShowDatePicker(false);
  };

  const handleSubmit = async () => {
    if (!poster) return Alert.alert('Error', 'Please select a poster');
    if (genres.length === 0) return Alert.alert('Error', 'Please select at least one genre');

    const data = new FormData();
    Object.keys(form).forEach(key => data.append(key, form[key]));
    data.append('genres', JSON.stringify(genres));
    data.append('posterImage', {
      uri: poster.uri,
      type: 'image/jpeg',
      name: 'poster.jpg'
    });

    try {
      const token = await AsyncStorage.getItem('token');
      await axios.post(`${apiBase}/movies`, data, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token 
        }
      });
      Alert.alert('Success', 'Movie added successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      console.error(err.response?.data);
      Alert.alert('Error', err.response?.data?.msg || 'Failed to add movie');
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.subHeaderText}>CONTENT MANAGEMENT</Text>
          <Text style={styles.headerText}>New Entry.</Text>
        </View>

        {/* Poster Upload */}
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage} activeOpacity={0.8}>
          {poster ? (
            <Image source={{ uri: poster.uri }} style={styles.preview} />
          ) : (
            <View style={styles.imagePickerPlaceholder}>
              <View style={styles.cameraIcon}>
                <Text style={styles.cameraIconText}>📷</Text>
              </View>
              <Text style={styles.uploadTitle}>Upload Poster</Text>
              <Text style={styles.uploadSubtitle}>Vertical aspect ratio</Text>
              <Text style={styles.uploadSubtitle}>recommended (2:3)</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Pro Tip Box */}
        <View style={styles.proTipBox}>
          <Text style={styles.proTipTitle}>PRO TIP</Text>
          <Text style={styles.proTipText}>
            High-resolution posters increase user engagement by up to 40%. Ensure the focal point is centered for mobile responsiveness.
          </Text>
        </View>

        {/* Inputs */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>MOVIE TITLE</Text>
          <TextInput 
            style={styles.input} 
            placeholderTextColor="#555" 
            onChangeText={text => setForm({...form, title: text})} 
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>DIRECTOR</Text>
          <TextInput 
            style={styles.input} 
            placeholderTextColor="#555" 
            onChangeText={text => setForm({...form, director: text})} 
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>TRAILER URL</Text>
          <TextInput 
            style={styles.input} 
            placeholderTextColor="#555" 
            onChangeText={text => setForm({...form, trailerUrl: text})} 
          />
        </View>

        {/* Release Date with Date Picker */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>RELEASE DATE</Text>
          <TouchableOpacity
            style={styles.dateInputContainer}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.dateDisplayText, !form.releaseDate && styles.datePlaceholder]}>
              {form.releaseDate || 'mm/dd/yyyy'}
            </Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>
        </View>

        {/* Android: inline picker */}
        {Platform.OS === 'android' && showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="default"
            onChange={onDateChange}
          />
        )}

        {/* iOS: Modal picker */}
        {Platform.OS === 'ios' && (
          <Modal
            transparent
            animationType="slide"
            visible={showDatePicker}
            onRequestClose={() => setShowDatePicker(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>Select Date</Text>
                  <TouchableOpacity onPress={confirmIOSDate}>
                    <Text style={styles.modalDoneText}>Done</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display="spinner"
                  onChange={onDateChange}
                  textColor="#FFFFFF"
                  style={styles.iosDatePicker}
                />
              </View>
            </View>
          </Modal>
        )}

        {/* Row for Duration and Language */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, paddingRight: 8 }]}>
            <Text style={styles.label}>DURATION</Text>
            <TextInput 
              style={styles.input} 
              keyboardType="numeric" 
              placeholderTextColor="#555" 
              onChangeText={text => setForm({...form, duration: text})} 
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1, paddingLeft: 8 }]}>
            <Text style={styles.label}>LANGUAGE</Text>
            <TextInput 
              style={styles.input} 
              placeholderTextColor="#555" 
              onChangeText={text => setForm({...form, language: text})} 
            />
          </View>
        </View>

        {/* Status Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>RELEASE STATUS</Text>
          <View style={styles.statusContainer}>
            <TouchableOpacity 
              style={[styles.statusBtn, form.status === 'Now Showing' ? styles.statusBtnActive : styles.statusBtnInactive]}
              onPress={() => setForm({...form, status: 'Now Showing'})}>
              <Text style={form.status === 'Now Showing' ? styles.statusTextActive : styles.statusTextInactive}>Now Showing</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.statusBtn, form.status === 'Coming Soon' ? styles.statusBtnActive : styles.statusBtnInactive]}
              onPress={() => setForm({...form, status: 'Coming Soon'})}>
              <Text style={form.status === 'Coming Soon' ? styles.statusTextActive : styles.statusTextInactive}>Coming Soon</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Genres Multi-select */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>GENRE SELECTION</Text>
          <View style={styles.genresContainer}>
            {GENRES_LIST.map(genre => {
              const isActive = genres.includes(genre);
              return (
                <TouchableOpacity 
                  key={genre}
                  style={[styles.genreChip, isActive ? styles.genreChipActive : styles.genreChipInactive]}
                  onPress={() => toggleGenre(genre)}>
                  <Text style={isActive ? styles.genreTextActive : styles.genreTextInactive}>{genre}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>DESCRIPTION</Text>
          <TextInput 
            style={[styles.input, styles.textArea]} 
            multiline 
            numberOfLines={5}
            textAlignVertical="top"
            placeholderTextColor="#555" 
            onChangeText={text => setForm({...form, description: text})} 
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.8}>
          <Text style={styles.submitText}>⇪  ADD MOVIE + POSTER</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#111111'
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginTop: 40,
    marginBottom: 20,
  },
  subHeaderText: {
    color: '#888',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  headerText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },
  imagePicker: { 
    height: 450, 
    borderRadius: 16, 
    backgroundColor: '#1A1A1A', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#222'
  },
  imagePickerPlaceholder: {
    alignItems: 'center',
  },
  cameraIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2A2A2A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cameraIconText: {
    fontSize: 20,
  },
  uploadTitle: { 
    fontSize: 18, 
    color: '#E0E0E0',
    fontWeight: '600',
    marginBottom: 8
  },
  uploadSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  preview: { 
    width: '100%', 
    height: '100%', 
    borderRadius: 16 
  },
  proTipBox: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  proTipTitle: {
    color: '#888',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  proTipText: {
    color: '#AAAAAA',
    fontSize: 13,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: { 
    fontSize: 10, 
    fontWeight: '700', 
    marginBottom: 8, 
    color: '#888',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  input: { 
    backgroundColor: '#222222', 
    borderRadius: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 14,
    fontSize: 15,
    color: '#FFFFFF',
  },
  dateInputContainer: {
    backgroundColor: '#222222',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateDisplayText: {
    fontSize: 15,
    color: '#FFFFFF',
    flex: 1,
  },
  datePlaceholder: {
    color: '#555',
  },
  calendarIcon: {
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusContainer: { 
    flexDirection: 'row', 
    gap: 12,
  },
  statusBtn: { 
    flex: 1, 
    paddingVertical: 14, 
    borderRadius: 25, 
    alignItems: 'center',
    justifyContent: 'center'
  },
  statusBtnActive: { 
    backgroundColor: '#FFFFFF',
  },
  statusBtnInactive: {
    backgroundColor: '#222222',
  },
  statusTextActive: { 
    fontSize: 14, 
    fontWeight: '700',
    color: '#000000' 
  },
  statusTextInactive: { 
    fontSize: 14, 
    fontWeight: '600',
    color: '#888888' 
  },
  genresContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 8,
  },
  genreChip: { 
    paddingHorizontal: 16, 
    paddingVertical: 10, 
    borderRadius: 20, 
  },
  genreChipActive: { 
    backgroundColor: '#FFFFFF' 
  },
  genreChipInactive: {
    backgroundColor: '#222222'
  },
  genreTextActive: { 
    fontSize: 13, 
    fontWeight: '600',
    color: '#000000' 
  },
  genreTextInactive: { 
    fontSize: 13, 
    fontWeight: '500',
    color: '#AAAAAA' 
  },
  textArea: {
    height: 120,
    paddingTop: 16,
  },
  submitBtn: { 
    backgroundColor: '#E0E0E0', 
    paddingVertical: 18, 
    borderRadius: 12, 
    alignItems: 'center', 
    marginTop: 10,
    marginBottom: 20
  },
  submitText: { 
    color: '#000000', 
    fontSize: 14, 
    fontWeight: '700',
    letterSpacing: 0.5
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalContent: {
    backgroundColor: '#1A1A1A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalCancelText: {
    color: '#888',
    fontSize: 15,
    fontWeight: '600',
  },
  modalDoneText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  iosDatePicker: {
    height: 200,
  },
});

export default AddMovieScreen;