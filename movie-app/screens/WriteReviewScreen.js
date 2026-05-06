import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';
import RatingStars from '../components/RatingStars';

const ASPECTS = [
    { key: 'cleanliness', label: 'Cleanliness' },
    { key: 'soundQuality', label: 'Sound Quality' },
    { key: 'seatComfort', label: 'Seat Comfort' },
    { key: 'staffService', label: 'Staff Service' },
    { key: 'valueForMoney', label: 'Value for Money' },
];

const WriteReviewScreen = ({ route, navigation }) => {
    const { cinemaId, cinemaName, existingReview } = route.params || {};
    const { token } = useContext(AuthContext);
    const isEditing = !!existingReview;

    const [rating, setRating] = useState(existingReview?.rating || 0);
    const [title, setTitle] = useState(existingReview?.title || '');
    const [comment, setComment] = useState(existingReview?.comment || '');
    const [aspects, setAspects] = useState(existingReview?.aspects || {});
    const [images, setImages] = useState(
        existingReview?.images?.map(img => ({ uri: img.url, isExisting: true })) || []
    );
    const [newImages, setNewImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const validateForm = () => {
        const newErrors = {};
        if (rating === 0) newErrors.rating = 'Please select a rating';
        if (!title.trim()) newErrors.title = 'Title is required';
        if (!comment.trim()) newErrors.comment = 'Review comment is required';
        if (title.length > 100) newErrors.title = 'Title must be less than 100 characters';
        if (comment.length > 1000) newErrors.comment = 'Review must be less than 1000 characters';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleAspectChange = (key, value) => {
        setAspects(prev => ({ ...prev, [key]: value }));
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Please allow access to your photo library');
            return;
        }

        const totalImages = images.length + newImages.length;
        const remainingSlots = 5 - totalImages;

        if (remainingSlots <= 0) {
            Alert.alert('Limit Reached', 'You can only upload up to 5 images');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: true,
            selectionLimit: remainingSlots,
            quality: 0.8,
        });

        if (!result.canceled) {
            setNewImages(prev => [...prev, ...result.assets]);
        }
    };

    const removeImage = (index, isExisting = false) => {
        if (isExisting) {
            setImages(prev => prev.filter((_, i) => i !== index));
        } else {
            setNewImages(prev => prev.filter((_, i) => i !== index));
        }
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('cinema', cinemaId);
            formData.append('rating', rating);
            formData.append('title', title);
            formData.append('comment', comment);

            if (Object.keys(aspects).length > 0) {
                Object.keys(aspects).forEach(key => {
                    formData.append(`aspects[${key}]`, aspects[key]);
                });
            }

            newImages.forEach((image, index) => {
                const filename = image.uri.split('/').pop();
                const match = /\.(\w+)$/.exec(filename);
                const type = match ? `image/${match[1]}` : 'image/jpeg';

                formData.append('images', {
                    uri: image.uri,
                    type: type,
                    name: filename || `review-${Date.now()}-${index}.jpg`,
                });
            });

            const url = isEditing
                ? `${API_URL}/api/reviews/${existingReview._id}`
                : `${API_URL}/api/reviews`;

            const method = isEditing ? 'put' : 'post';

            await axios[method](url, formData, {
                headers: {
                    'x-auth-token': token,
                    'Content-Type': 'multipart/form-data',
                },
            });

            Alert.alert(
                'Success',
                isEditing ? 'Review updated successfully!' : 'Review submitted successfully!',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
        } catch (error) {
            const errorMsg = error.response?.data?.msg || 'Failed to submit review';
            Alert.alert('Error', errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const getRatingLabel = () => {
        if (rating === 5) return 'Excellent!';
        if (rating === 4) return 'Very Good';
        if (rating === 3) return 'Average';
        if (rating === 2) return 'Poor';
        if (rating === 1) return 'Terrible';
        return '';
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="close" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {isEditing ? 'Edit Review' : 'Write a Review'}
                </Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.cinemaName}>{cinemaName}</Text>

                {/* Overall Rating */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Overall Rating *</Text>
                    <View style={styles.ratingContainer}>
                        <RatingStars
                            rating={rating}
                            size={36}
                            onRatingChange={setRating}
                        />
                        {rating > 0 && (
                            <Text style={styles.ratingLabel}>{getRatingLabel()}</Text>
                        )}
                    </View>
                    {errors.rating && <Text style={styles.errorText}>{errors.rating}</Text>}
                </View>

                {/* Aspect Ratings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Rate Specific Aspects (Optional)</Text>
                    {ASPECTS.map(aspect => (
                        <View key={aspect.key} style={styles.aspectRow}>
                            <Text style={styles.aspectLabel}>{aspect.label}</Text>
                            <RatingStars
                                rating={aspects[aspect.key] || 0}
                                size={24}
                                onRatingChange={(value) => handleAspectChange(aspect.key, value)}
                            />
                        </View>
                    ))}
                </View>

                {/* Review Title */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Review Title *</Text>
                    <TextInput
                        style={[styles.input, errors.title && styles.inputError]}
                        placeholder="Summarize your experience"
                        placeholderTextColor="#666"
                        value={title}
                        onChangeText={setTitle}
                        maxLength={100}
                    />
                    <Text style={styles.charCount}>{title.length}/100</Text>
                    {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
                </View>

                {/* Review Comment */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your Review *</Text>
                    <TextInput
                        style={[styles.textArea, errors.comment && styles.inputError]}
                        placeholder="Share details of your experience at this cinema"
                        placeholderTextColor="#666"
                        value={comment}
                        onChangeText={setComment}
                        multiline
                        numberOfLines={6}
                        maxLength={1000}
                        textAlignVertical="top"
                    />
                    <Text style={styles.charCount}>{comment.length}/1000</Text>
                    {errors.comment && <Text style={styles.errorText}>{errors.comment}</Text>}
                </View>

                {/* Photo Upload */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Add Photos (Optional)</Text>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
                        {/* Existing Images */}
                        {images.map((image, index) => (
                            <View key={`existing-${index}`} style={styles.imageContainer}>
                                <Image source={{ uri: image.uri }} style={styles.uploadedImage} />
                                <TouchableOpacity
                                    style={styles.removeImageButton}
                                    onPress={() => removeImage(index, true)}
                                >
                                    <Icon name="close-circle" size={24} color="#e50914" />
                                </TouchableOpacity>
                            </View>
                        ))}

                        {/* New Images */}
                        {newImages.map((image, index) => (
                            <View key={`new-${index}`} style={styles.imageContainer}>
                                <Image source={{ uri: image.uri }} style={styles.uploadedImage} />
                                <TouchableOpacity
                                    style={styles.removeImageButton}
                                    onPress={() => removeImage(index, false)}
                                >
                                    <Icon name="close-circle" size={24} color="#e50914" />
                                </TouchableOpacity>
                            </View>
                        ))}

                        {/* Add Photo Button */}
                        {images.length + newImages.length < 5 && (
                            <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                                <Icon name="camera-outline" size={32} color="#888" />
                                <Text style={styles.addImageText}>Add Photo</Text>
                                <Text style={styles.imageCount}>
                                    {images.length + newImages.length}/5
                                </Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>
                            {isEditing ? 'Update Review' : 'Submit Review'}
                        </Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 50,
        paddingBottom: 16,
        backgroundColor: '#0a0a0a',
        borderBottomWidth: 1,
        borderBottomColor: '#1a1a1a',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    cinemaName: {
        color: '#fff',
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 16,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    ratingContainer: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    ratingLabel: {
        color: '#FFD700',
        fontSize: 16,
        marginTop: 8,
    },
    aspectRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#2a2a2a',
    },
    aspectLabel: {
        color: '#ccc',
        fontSize: 15,
    },
    input: {
        backgroundColor: '#1c1c1e',
        borderRadius: 8,
        padding: 14,
        color: '#fff',
        fontSize: 15,
        borderWidth: 1,
        borderColor: '#2a2a2a',
    },
    inputError: {
        borderColor: '#e50914',
    },
    textArea: {
        backgroundColor: '#1c1c1e',
        borderRadius: 8,
        padding: 14,
        color: '#fff',
        fontSize: 15,
        minHeight: 120,
        borderWidth: 1,
        borderColor: '#2a2a2a',
    },
    charCount: {
        color: '#888',
        fontSize: 12,
        textAlign: 'right',
        marginTop: 4,
    },
    errorText: {
        color: '#e50914',
        fontSize: 12,
        marginTop: 4,
    },
    imageScroll: {
        flexDirection: 'row',
    },
    imageContainer: {
        position: 'relative',
        marginRight: 12,
    },
    uploadedImage: {
        width: 100,
        height: 100,
        borderRadius: 8,
    },
    removeImageButton: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: '#1c1c1e',
        borderRadius: 12,
    },
    addImageButton: {
        width: 100,
        height: 100,
        backgroundColor: '#1c1c1e',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#2a2a2a',
        borderStyle: 'dashed',
    },
    addImageText: {
        color: '#888',
        fontSize: 12,
        marginTop: 4,
    },
    imageCount: {
        color: '#666',
        fontSize: 11,
        marginTop: 2,
    },
    submitButton: {
        backgroundColor: '#e50914',
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 40,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default WriteReviewScreen;