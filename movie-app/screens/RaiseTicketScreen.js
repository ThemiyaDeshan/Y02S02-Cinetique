import React, { useState, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';

export default function RaiseTicketScreen({ navigation }) {
  const { user, token } = useContext(AuthContext);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General Inquiry');
  const [priority, setPriority] = useState('Medium');
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);

  const categories = ['Bug', 'Complaint', 'General Inquiry'];
  const priorities = ['Low', 'Medium', 'High'];

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled) {
      setAttachment({
        uri: result.assets[0].uri,
        name: result.assets[0].fileName || 'image.jpg',
        type: 'image/jpeg',
      });
      Alert.alert('✅ Image selected', result.assets[0].fileName || 'image.jpg');
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
    });
    if (!result.canceled) {
      setAttachment({
        uri: result.assets[0].uri,
        name: result.assets[0].name,
        type: result.assets[0].mimeType,
      });
      Alert.alert('✅ File selected', result.assets[0].name);
    }
  };

  const submitTicket = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Please fill in title and description');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('priority', priority);
      if (attachment) {
        formData.append('attachment', {
          uri: attachment.uri,
          name: attachment.name,
          type: attachment.type,
        });
      }
      await axios.post(`${API_URL}/api/tickets`, formData, {
        headers: {
          'x-auth-token': token,
          'Content-Type': 'multipart/form-data',
        },
      });
      Alert.alert('✅ Success', 'Your ticket has been submitted!', [
        { text: 'OK', onPress: () => navigation.navigate('MyTickets') }
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.msg || 'Failed to submit ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Raise a Support Ticket</Text>

      <Text style={styles.label}>Title *</Text>
      <TextInput
        style={styles.input}
        placeholder="Brief summary of your issue"
        placeholderTextColor="#888"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Description *</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe your problem in detail"
        placeholderTextColor="#888"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={5}
      />

      <Text style={styles.label}>Category</Text>
      <View style={styles.optionRow}>
        {categories.map(c => (
          <TouchableOpacity
            key={c}
            style={[styles.optionBtn, category === c && styles.optionBtnActive]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.optionText, category === c && styles.optionTextActive]}>
              {c}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Priority</Text>
      <View style={styles.optionRow}>
        {priorities.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.optionBtn, priority === p && styles.optionBtnActive]}
            onPress={() => setPriority(p)}
          >
            <Text style={[styles.optionText, priority === p && styles.optionTextActive]}>
              {p}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Attachment (optional)</Text>
      <View style={styles.optionRow}>
        <TouchableOpacity style={styles.attachBtn} onPress={pickImage}>
          <Text style={styles.attachText}>📷 Pick Image</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.attachBtn} onPress={pickDocument}>
          <Text style={styles.attachText}>📄 Pick PDF</Text>
        </TouchableOpacity>
      </View>
      {attachment && (
        <Text style={styles.attachedFile}>📎 {attachment.name}</Text>
      )}

      <TouchableOpacity style={styles.submitBtn} onPress={submitTicket} disabled={loading}>
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.submitText}>Submit Ticket</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 20 },
  header: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 24, marginTop: 50 },
  label: { color: '#aaa', marginBottom: 6, marginTop: 14, fontSize: 14 },
  input: { backgroundColor: '#1c1c1e', color: '#fff', borderRadius: 10, padding: 14, fontSize: 15 },
  textArea: { height: 120, textAlignVertical: 'top' },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1c1c1e', borderWidth: 1, borderColor: '#333' },
  optionBtnActive: { backgroundColor: '#e50914', borderColor: '#e50914' },
  optionText: { color: '#aaa', fontSize: 13 },
  optionTextActive: { color: '#fff', fontWeight: 'bold' },
  attachBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#1c1c1e', borderWidth: 1, borderColor: '#444' },
  attachText: { color: '#fff', fontSize: 13 },
  attachedFile: { color: '#4CAF50', marginTop: 8, fontSize: 13 },
  submitBtn: { backgroundColor: '#e50914', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 30, marginBottom: 50 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});