import React, { useState, useContext } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, Alert, 
  Image, StyleSheet, KeyboardAvoidingView, Platform 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FACILITIES_LIST = [
  'Recliner Seats', 'Dolby Atmos', 'IMAX Projection', '3D Support',
  'Wheelchair Accessible', 'VIP Lounge', 'Premium Sound System',
  'Food Court Access', 'Ample Parking', 'Online Booking'
];

const EditCinemaHallScreen = () => {
  const { apiBase, baseUrl } = useContext(AuthContext);
  const navigation = useNavigation();
  const route = useRoute();
  const { hall } = route.params;

  const [form, setForm] = useState({
    name: hall.name,
    location: hall.location,
    rows: hall.rows.toString(),
    columns: hall.columns.toString(),
  });
  const [facilities, setFacilities] = useState(hall.facilities || []);
  const [coverImage, setCoverImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [currentCover, setCurrentCover] = useState(hall.coverImage);
  const [currentGallery, setCurrentGallery] = useState(hall.galleryImages || []);
  const [isActive, setIsActive] = useState(hall.isActive);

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

  const removeNewGalleryImage = (index) => {
    setGalleryImages(galleryImages.filter((_, i) => i !== index));
  };

  const removeCurrentGalleryImage = (index) => {
    setCurrentGallery(currentGallery.filter((_, i) => i !== index));
  };

  const handleUpdate = async () => {
    if (!form.name || !form.location || !form.rows || !form.columns) {
      return Alert.alert('Error', 'All fields are required');
    }

    const data = new FormData();
    Object.keys(form).forEach(key => data.append(key, form[key]));
    data.append('facilities', JSON.stringify(facilities));
    data.append('isActive', isActive);

    if (coverImage) {
      data.append('coverImage', {
        uri: coverImage.uri,
        type: 'image/jpeg',
        name: 'cover.jpg'
      });
    }

    galleryImages.forEach((img, i) => {
      data.append('galleryImages', {
        uri: img.uri,
        type: 'image/jpeg',
        name: `gallery-${i}.jpg`
      });
    });

    try {
      const token = await AsyncStorage.getItem('token');
      await axios.put(`${apiBase}/cinemahalls/${hall._id}`, data, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'x-auth-token': token 
        }
      });
      Alert.alert('Success', 'Cinema Hall updated successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to update');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.subHeaderText}>HALL MANAGEMENT</Text>
          <Text style={styles.headerText}>Edit Cinema Hall</Text>
        </View>

        {/* Current & New Cover */}
        <Text style={styles.sectionLabel}>COVER PHOTO</Text>
        <TouchableOpacity style={styles.imagePicker} onPress={pickCoverImage}>
          {coverImage ? (
            <Image source={{ uri: coverImage.uri }} style={styles.preview} />
          ) : currentCover ? (
            <Image source={{ uri: currentCover }} style={styles.preview} />
          ) : (
            <View style={styles.imagePickerPlaceholder}>
              <Text style={styles.cameraIconText}>📸</Text>
              <Text style={styles.uploadTitle}>Change Cover Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Current & New Gallery */}
        <Text style={styles.sectionLabel}>GALLERY IMAGES</Text>
        <TouchableOpacity style={styles.galleryPicker} onPress={pickGalleryImages}>
          <View style={styles.galleryContainer}>
            {/* Current Gallery */}
            {currentGallery.map((img, i) => (
              <View key={`current-${i}`} style={{ position: 'relative' }}>
                <Image source={{ uri:img }} style={styles.previewSmall} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeCurrentGalleryImage(i)}>
                  <Text style={{ color: '#FFF' }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            {/* New Gallery */}
            {galleryImages.map((img, i) => (
              <View key={`new-${i}`} style={{ position: 'relative' }}>
                <Image source={{ uri: img.uri }} style={styles.previewSmall} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeNewGalleryImage(i)}>
                  <Text style={{ color: '#FFF' }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
          {currentGallery.length + galleryImages.length === 0 && (
            <View style={styles.imagePickerPlaceholder}>
              <Text style={styles.cameraIconText}>📷</Text>
              <Text style={styles.uploadTitle}>Add Gallery Photos</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Rest of form - same as Add */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>HALL NAME</Text>
          <TextInput style={styles.input} value={form.name} onChangeText={t => setForm({ ...form, name: t })} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>LOCATION</Text>
          <TextInput style={styles.input} value={form.location} onChangeText={t => setForm({ ...form, location: t })} />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, paddingRight: 8 }]}>
            <Text style={styles.label}>ROWS</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={form.rows} onChangeText={t => setForm({ ...form, rows: t })} />
          </View>
          <View style={[styles.inputGroup, { flex: 1, paddingLeft: 8 }]}>
            <Text style={styles.label}>COLUMNS</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={form.columns} onChangeText={t => setForm({ ...form, columns: t })} />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>FACILITIES</Text>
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

        <View style={styles.inputGroup}>
          <Text style={styles.label}>STATUS</Text>
          <View style={styles.statusContainer}>
            <TouchableOpacity style={[styles.statusBtn, isActive && styles.statusBtnActive]} onPress={() => setIsActive(true)}>
              <Text style={isActive ? styles.statusTextActive : styles.statusTextInactive}>Active</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.statusBtn, !isActive && styles.statusBtnActive]} onPress={() => setIsActive(false)}>
              <Text style={!isActive ? styles.statusTextActive : styles.statusTextInactive}>Inactive</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleUpdate}>
          <Text style={styles.submitText}>UPDATE CINEMA HALL</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  // Same styles as AddCinemaHallScreen (copy from above)
  container: { flex: 1, backgroundColor: '#111111' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { marginTop: 40, marginBottom: 20 },
  subHeaderText: { color: '#888', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  headerText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  sectionLabel: { fontSize: 12, color: '#AAA', fontWeight: '700', marginBottom: 8, letterSpacing: 1 },
  imagePicker: { height: 240, borderRadius: 16, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center', marginBottom: 30, overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  galleryPicker: { minHeight: 160, borderRadius: 16, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center', marginBottom: 30, padding: 12, borderWidth: 1, borderColor: '#333' },
  preview: { width: '100%', height: '100%', borderRadius: 16 },
  previewSmall: { width: 100, height: 100, borderRadius: 12, margin: 6 },
  galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  imagePickerPlaceholder: { alignItems: 'center' },
  cameraIconText: { fontSize: 40, marginBottom: 12 },
  uploadTitle: { fontSize: 18, color: '#E0E0E0', fontWeight: '600' },
  removeBtn: { position: 'absolute', top: -8, right: -8, backgroundColor: '#FF453A', width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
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

export default EditCinemaHallScreen;