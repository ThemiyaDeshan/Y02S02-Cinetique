import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    ScrollView,
    Image,
    TouchableOpacity,
    StyleSheet,
    Alert,
    TextInput,
    ActivityIndicator,
    Modal
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';
import RatingStars from '../components/RatingStars';

const ReviewDetailScreen = ({ route, navigation }) => {
    const { review: initialReview } = route.params;
    const { user, token } = useContext(AuthContext);
    const isAdmin = user?.role === 'admin';

    const [review, setReview] = useState(initialReview);
    const [helpfulCount, setHelpfulCount] = useState(initialReview.helpfulCount || 0);
    const [isHelpful, setIsHelpful] = useState(
        initialReview.helpful?.some(h => h.user === user?.id) || false
    );
    const [replyModalVisible, setReplyModalVisible] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [loading, setLoading] = useState(false);
    const [replyLoading, setReplyLoading] = useState(false);

    const formatDate = (date) => {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const handleHelpful = async () => {
        if (!user) {
            Alert.alert('Sign In', 'Please sign in to mark reviews as helpful');
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(
                `${API_URL}/api/reviews/${review._id}/helpful`,
                {},
                { headers: { 'x-auth-token': token } }
            );

            setHelpfulCount(res.data.helpfulCount);
            setIsHelpful(res.data.isHelpful);
        } catch (error) {
            Alert.alert('Error', 'Could not update helpful status');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitReply = async () => {
        if (!replyText.trim()) {
            Alert.alert('Error', 'Please enter a reply');
            return;
        }

        setReplyLoading(true);
        try {
            const res = await axios.post(
                `${API_URL}/api/reviews/${review._id}/reply`,
                { replyText },
                { headers: { 'x-auth-token': token } }
            );

            setReview(prev => ({
                ...prev,
                reply: res.data.reply
            }));
            setReplyText('');
            setReplyModalVisible(false);
            Alert.alert('Success', 'Reply added successfully');
        } catch (error) {
            Alert.alert('Error', 'Could not add reply');
        } finally {
            setReplyLoading(false);
        }
    };

    const handleDeleteReply = async () => {
        Alert.alert(
            'Delete Reply',
            'Are you sure you want to delete this reply?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await axios.delete(`${API_URL}/api/reviews/${review._id}/reply`, {
                                headers: { 'x-auth-token': token }
                            });
                            setReview(prev => ({ ...prev, reply: null }));
                            Alert.alert('Success', 'Reply deleted');
                        } catch (error) {
                            Alert.alert('Error', 'Could not delete reply');
                        }
                    }
                }
            ]
        );
    };

    const aspectLabels = {
        cleanliness: 'Cleanliness',
        soundQuality: 'Sound Quality',
        seatComfort: 'Seat Comfort',
        staffService: 'Staff Service',
        valueForMoney: 'Value for Money'
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Review Details</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* User Info */}
                <View style={styles.userSection}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {review.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </Text>
                    </View>
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{review.user?.name || 'Anonymous'}</Text>
                        <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
                    </View>
                    {review.isVerified && (
                        <View style={styles.verifiedBadge}>
                            <Icon name="checkmark-circle" size={14} color="#4CAF50" />
                            <Text style={styles.verifiedText}>Verified Visit</Text>
                        </View>
                    )}
                </View>

                {/* Rating */}
                <View style={styles.ratingSection}>
                    <RatingStars rating={review.rating} size={28} readonly />
                    <Text style={styles.ratingValue}>{review.rating.toFixed(1)}</Text>
                </View>

                {/* Title */}
                <Text style={styles.reviewTitle}>{review.title}</Text>

                {/* Comment */}
                <Text style={styles.reviewComment}>{review.comment}</Text>

                {/* Images */}
                {review.images && review.images.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
                        {review.images.map((image, index) => (
                            <Image
                                key={index}
                                source={{ uri: image.url }}
                                style={styles.reviewImage}
                            />
                        ))}
                    </ScrollView>
                )}

                {/* Aspects */}
                {review.aspects && Object.keys(review.aspects).length > 0 && (
                    <View style={styles.aspectsSection}>
                        <Text style={styles.sectionTitle}>Rated Aspects</Text>
                        {Object.entries(review.aspects).map(([key, value]) => (
                            <View key={key} style={styles.aspectRow}>
                                <Text style={styles.aspectLabel}>{aspectLabels[key] || key}</Text>
                                <RatingStars rating={value} size={16} readonly />
                            </View>
                        ))}
                    </View>
                )}

                {/* Admin Reply */}
                {review.reply && review.reply.text && (
                    <View style={styles.replySection}>
                        <View style={styles.replyHeader}>
                            <Icon name="business-outline" size={18} color="#e50914" />
                            <Text style={styles.replyHeaderText}>Response from Cinema</Text>
                            {isAdmin && (
                                <TouchableOpacity onPress={handleDeleteReply}>
                                    <Icon name="trash-outline" size={18} color="#e50914" />
                                </TouchableOpacity>
                            )}
                        </View>
                        <Text style={styles.replyContent}>{review.reply.text}</Text>
                        <Text style={styles.replyDate}>
                            {formatDate(review.reply.repliedAt)}
                        </Text>
                    </View>
                )}

                {/* Helpful Button */}
                <TouchableOpacity
                    style={[styles.helpfulButton, isHelpful && styles.helpfulButtonActive]}
                    onPress={handleHelpful}
                    disabled={loading}
                >
                    <Icon
                        name={isHelpful ? "thumbs-up" : "thumbs-up-outline"}
                        size={20}
                        color={isHelpful ? "#fff" : "#888"}
                    />
                    <Text style={[styles.helpfulText, isHelpful && styles.helpfulTextActive]}>
                        {isHelpful ? 'Marked as Helpful' : 'Mark as Helpful'}
                        {helpfulCount > 0 && ` (${helpfulCount})`}
                    </Text>
                </TouchableOpacity>

                {/* Admin Reply Button */}
                {isAdmin && !review.reply && (
                    <TouchableOpacity
                        style={styles.replyButton}
                        onPress={() => setReplyModalVisible(true)}
                    >
                        <Icon name="chatbubble-outline" size={20} color="#fff" />
                        <Text style={styles.replyButtonText}>Add Reply</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* Reply Modal */}
            <Modal
                visible={replyModalVisible}
                animationType="slide"
                transparent
                onRequestClose={() => setReplyModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Add Reply</Text>
                            <TouchableOpacity onPress={() => setReplyModalVisible(false)}>
                                <Icon name="close" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={styles.replyInput}
                            placeholder="Write your response..."
                            placeholderTextColor="#666"
                            value={replyText}
                            onChangeText={setReplyText}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />

                        <TouchableOpacity
                            style={styles.submitReplyButton}
                            onPress={handleSubmitReply}
                            disabled={replyLoading}
                        >
                            {replyLoading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitReplyText}>Submit Reply</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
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
        padding: 20,
    },
    userSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#e50914',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    avatarText: {
        color: '#fff',
        fontSize: 22,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 2,
    },
    reviewDate: {
        color: '#888',
        fontSize: 13,
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    verifiedText: {
        color: '#4CAF50',
        fontSize: 11,
        marginLeft: 4,
    },
    ratingSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    ratingValue: {
        color: '#FFD700',
        fontSize: 22,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    reviewTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    reviewComment: {
        color: '#ccc',
        fontSize: 15,
        lineHeight: 24,
        marginBottom: 20,
    },
    imageScroll: {
        marginBottom: 20,
    },
    reviewImage: {
        width: 120,
        height: 120,
        borderRadius: 8,
        marginRight: 10,
    },
    aspectsSection: {
        backgroundColor: '#1c1c1e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    sectionTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    aspectRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6,
    },
    aspectLabel: {
        color: '#ccc',
        fontSize: 14,
        textTransform: 'capitalize',
    },
    replySection: {
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
        borderLeftWidth: 3,
        borderLeftColor: '#e50914',
    },
    replyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    replyHeaderText: {
        color: '#e50914',
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 6,
        flex: 1,
    },
    replyContent: {
        color: '#ddd',
        fontSize: 14,
        lineHeight: 22,
        marginBottom: 8,
    },
    replyDate: {
        color: '#888',
        fontSize: 12,
    },
    helpfulButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#1c1c1e',
        paddingVertical: 14,
        borderRadius: 8,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#2a2a2a',
    },
    helpfulButtonActive: {
        backgroundColor: '#e50914',
        borderColor: '#e50914',
    },
    helpfulText: {
        color: '#888',
        fontSize: 15,
        marginLeft: 8,
    },
    helpfulTextActive: {
        color: '#fff',
    },
    replyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e50914',
        paddingVertical: 14,
        borderRadius: 8,
        marginBottom: 30,
    },
    replyButtonText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
        marginLeft: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#1c1c1e',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        minHeight: 300,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    replyInput: {
        backgroundColor: '#2a2a2a',
        borderRadius: 8,
        padding: 14,
        color: '#fff',
        fontSize: 15,
        minHeight: 120,
        marginBottom: 20,
    },
    submitReplyButton: {
        backgroundColor: '#e50914',
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    submitReplyText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default ReviewDetailScreen;