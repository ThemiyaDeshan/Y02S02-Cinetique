import React, { useState, useContext } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, Alert, 
  Image, StyleSheet, KeyboardAvoidingView, Platform 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FACILITIES_LIST = [
  'Recliner Seats', 'Dolby Atmos', 'IMAX Projection', '3D Support',
  'Wheelchair Accessible', 'VIP Lounge', 'Premium Sound System',
  'Food Court Access', 'Ample Parking', 'Online Booking'
];

const AddCinemaHallScreen = () => {
  const [form, setForm] = useState({ name: '', location: '', rows: '', columns: '' });
  const [facilities, setFacilities] = useState([]);
  const [coverImage, setCoverImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [isActive, setIsActive] = useState(true);

  const { apiBase } = useContext(AuthContext);
  const navigation = useNavigation();

  const toggleFacility = (fac) => {
    if (facilities.includes(fac)) {
      setFacilities(facilities.filter(f => f !== fac));
    } else {
      setFacilities([...facilities, fac]);
    }
  };

  const pickCoverImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled) setCoverImage(result.assets[0]);
  };

  const pickGalleryImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets) {
      setGalleryImages([...galleryImages, ...result.assets]);
    }
  };

  const removeGalleryImage = (index) => {
    setGalleryImages(galleryImages.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
  if (!coverImage) return Alert.alert('Error', 'Cover photo is required');
  if (!form.name || !form.location || !form.rows || !form.columns) {
    return Alert.alert('Error', 'All fields are required');
  }

  const data = new FormData();
  
  Object.entries(form).forEach(([key, value]) => {
  if (value) data.append(key, value);
  });

  if (facilities.length > 0) {
    data.append('facilities', JSON.stringify(facilities));
  } else {
    data.append('facilities', '[]');
  }

  data.append('isActive', isActive.toString());

  data.append('coverImage', {
    uri: coverImage.uri,
    type: 'image/jpeg',
    name: 'cover.jpg'
  });

  galleryImages.forEach((img, index) => {
    data.append('galleryImages', {
      uri: img.uri,
      type: 'image/jpeg',
      name: `gallery-${index}.jpg`
    });
  });

  try {
    const token = await AsyncStorage.getItem('token');
    const res = await axios.post(`${apiBase}/cinemahalls`, data, {
      headers: { 
        'Content-Type': 'multipart/form-data',
        'x-auth-token': token 
      }
    });
    console.log('Success response:', res.data);
    Alert.alert('Success', 'Cinema Hall created successfully!', [
      { text: 'OK', onPress: () => navigation.goBack() }
    ]);
  } catch (err) {
    console.error('Upload error:', err.response?.data || err.message);
    Alert.alert('Error', err.response?.data?.msg || 'Failed to create hall. Check console.');
  }
};

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.subHeaderText}>HALL MANAGEMENT</Text>
          <Text style={styles.headerText}>New Cinema Hall</Text>
        </View>

        {/* Cover Photo */}
        <Text style={styles.sectionLabel}>COVER PHOTO (Main Display Image)</Text>
        <TouchableOpacity style={styles.imagePicker} onPress={pickCoverImage}>
          {coverImage ? (
            <Image source={{ uri: coverImage.uri }} style={styles.preview} />
          ) : (
            <View style={styles.imagePickerPlaceholder}>
              <Text style={styles.cameraIconText}>📸</Text>
              <Text style={styles.uploadTitle}>Upload Cover Photo</Text>
              <Text style={styles.uploadSubtitle}>This will be the main image</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Gallery Images */}
        <Text style={styles.sectionLabel}>GALLERY IMAGES (Optional - Multiple)</Text>
        <TouchableOpacity style={styles.galleryPicker} onPress={pickGalleryImages}>
          {galleryImages.length > 0 ? (
            <View style={styles.galleryContainer}>
              {galleryImages.map((img, i) => (
                <View key={i} style={{ position: 'relative' }}>
                  <Image source={{ uri: img.uri }} style={styles.previewSmall} />
                  <TouchableOpacity style={styles.removeBtn} onPress={() => removeGalleryImage(i)}>
                    <Text style={{ color: '#FFF', fontSize: 14 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.imagePickerPlaceholder}>
              <Text style={styles.cameraIconText}>📷</Text>
              <Text style={styles.uploadTitle}>Add Gallery Photos</Text>
              <Text style={styles.uploadSubtitle}>Users can swipe through these</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Form Fields */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>HALL NAME</Text>
          <TextInput style={styles.input} placeholderTextColor="#555" onChangeText={t => setForm({ ...form, name: t })} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>LOCATION (e.g. A101 A-Building, 1-Floor, 01-Room)</Text>
          <TextInput style={styles.input} placeholderTextColor="#555" onChangeText={t => setForm({ ...form, location: t })} />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, paddingRight: 8 }]}>
            <Text style={styles.label}>ROWS</Text>
            <TextInput style={styles.input} keyboardType="numeric" onChangeText={t => setForm({ ...form, rows: t })} />
          </View>
          <View style={[styles.inputGroup, { flex: 1, paddingLeft: 8 }]}>
            <Text style={styles.label}>COLUMNS</Text>
            <TextInput style={styles.input} keyboardType="numeric" onChangeText={t => setForm({ ...form, columns: t })} />
          </View>
        </View>

        {/* Facilities */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>FACILITIES (Select multiple)</Text>
          <View style={styles.genresContainer}>
            {FACILITIES_LIST.map(fac => {
              const active = facilities.includes(fac);
              return (
                <TouchableOpacity 
                  key={fac}
                  style={[styles.genreChip, active && styles.genreChipActive]}
                  onPress={() => toggleFacility(fac)}
                >
                  <Text style={active ? styles.genreTextActive : styles.genreTextInactive}>{fac}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Status */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>STATUS</Text>
          <View style={styles.statusContainer}>
            <TouchableOpacity 
              style={[styles.statusBtn, isActive && styles.statusBtnActive]} 
              onPress={() => setIsActive(true)}
            >
              <Text style={isActive ? styles.statusTextActive : styles.statusTextInactive}>Active</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.statusBtn, !isActive && styles.statusBtnActive]} 
              onPress={() => setIsActive(false)}
            >
              <Text style={!isActive ? styles.statusTextActive : styles.statusTextInactive}>Inactive</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitText}>CREATE CINEMA HALL</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111111' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { marginTop: 40, marginBottom: 20 },
  subHeaderText: { color: '#888', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  headerText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  sectionLabel: { fontSize: 12, color: '#AAA', fontWeight: '700', marginBottom: 8, letterSpacing: 1 },

  imagePicker: { 
    height: 240, 
    borderRadius: 16, 
    backgroundColor: '#1A1A1A', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#333'
  },
  galleryPicker: { 
    minHeight: 160, 
    borderRadius: 16, 
    backgroundColor: '#1A1A1A', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 30,
    padding: 12,
    borderWidth: 1,
    borderColor: '#333'
  },
  preview: { width: '100%', height: '100%', borderRadius: 16 },
  previewSmall: { width: 100, height: 100, borderRadius: 12, margin: 6 },
  galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  imagePickerPlaceholder: { alignItems: 'center' },
  cameraIconText: { fontSize: 40, marginBottom: 12 },
  uploadTitle: { fontSize: 18, color: '#E0E0E0', fontWeight: '600' },
  uploadSubtitle: { fontSize: 12, color: '#666' },

  removeBtn: { 
    position: 'absolute', top: -8, right: -8, 
    backgroundColor: '#FF453A', width: 24, height: 24, 
    borderRadius: 12, justifyContent: 'center', alignItems: 'center' 
  },

  inputGroup: { marginBottom: 20 },
  label: { fontSize: 10, fontWeight: '700', marginBottom: 8, color: '#888', letterSpacing: 1, textTransform: 'uppercase' },
  input: { backgroundColor: '#222222', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#FFFFFF' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  genresContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genreChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#222222' },
  genreChipActive: { backgroundColor: '#FFFFFF' },
  genreTextActive: { color: '#000000', fontWeight: '600' },
  genreTextInactive: { color: '#AAAAAA', fontWeight: '500' },
  statusContainer: { flexDirection: 'row', gap: 12 },
  statusBtn: { flex: 1, paddingVertical: 14, borderRadius: 25, alignItems: 'center' },
  statusBtnActive: { backgroundColor: '#FFFFFF' },
  statusBtnInactive: { backgroundColor: '#222222' },
  statusTextActive: { color: '#000000', fontWeight: '700' },
  statusTextInactive: { color: '#888888', fontWeight: '600' },
  submitBtn: { backgroundColor: '#E0E0E0', paddingVertical: 18, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  submitText: { color: '#000000', fontSize: 14, fontWeight: '700', letterSpacing: 0.5 }
});

export default AddCinemaHallScreen;