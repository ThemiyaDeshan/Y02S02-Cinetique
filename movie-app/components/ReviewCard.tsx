import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ScrollView
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';
import RatingStars from './RatingStars';

interface ReviewImage {
    url: string;
    publicId?: string;
}

interface Reply {
    text: string;
    repliedAt: Date;
    repliedBy?: {
        _id: string;
        name: string;
    };
}

interface ReviewUser {
    _id: string;
    name: string;
}

interface Review {
    _id: string;
    user: ReviewUser;
    cinema: string;
    rating: number;
    title: string;
    comment: string;
    images?: ReviewImage[];
    aspects?: Record<string, number>;
    helpfulCount: number;
    helpful?: Array<{ user: string }>;
    reply?: Reply;
    isVerified: boolean;
    createdAt: string;
    updatedAt: string;
}

interface ReviewCardProps {
    review: Review;
    onHelpful?: (reviewId: string, isHelpful: boolean) => void;
    onReply?: (review: Review) => void;
    isAdmin?: boolean;
    onPress?: () => void;
}

const ReviewCard: React.FC<ReviewCardProps> = ({
                                                   review,
                                                   onHelpful,
                                                   onReply,
                                                   isAdmin = false,
                                                   onPress
                                               }) => {
    const { user, token } = useContext(AuthContext) as any;
    const [helpfulCount, setHelpfulCount] = useState<number>(review.helpfulCount || 0);
    const [isHelpful, setIsHelpful] = useState<boolean>(
        review.helpful?.some((h: any) => h.user === user?.id) || false
    );
    const [showFullComment, setShowFullComment] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);

    const handleHelpful = async (): Promise<void> => {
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
            onHelpful?.(review._id, res.data.isHelpful);
        } catch (error) {
            Alert.alert('Error', 'Could not update helpful status');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date: string): string => {
        const d = new Date(date);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - d.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
        return d.toLocaleDateString();
    };

    const commentPreview = review.comment.length > 150 && !showFullComment
        ? review.comment.substring(0, 150) + '...'
        : review.comment;

    const aspectLabels: Record<string, string> = {
        cleanliness: 'Cleanliness',
        soundQuality: 'Sound Quality',
        seatComfort: 'Seat Comfort',
        staffService: 'Staff Service',
        valueForMoney: 'Value for Money'
    };

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.9}
            disabled={!onPress}
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.userInfo}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {review.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </Text>
                    </View>
                    <View style={styles.userDetails}>
                        <View style={styles.nameRow}>
                            <Text style={styles.userName}>{review.user?.name || 'Anonymous'}</Text>
                            {review.isVerified && (
                                <View style={styles.verifiedBadge}>
                                    <Icon name="checkmark-circle" size={14} color="#4CAF50" />
                                    <Text style={styles.verifiedText}>Verified Visit</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
                    </View>
                </View>

                <View style={styles.ratingContainer}>
                    <RatingStars rating={review.rating} size={14} readonly />
                    <Text style={styles.ratingText}>{review.rating.toFixed(1)}</Text>
                </View>
            </View>

            {/* Title */}
            <Text style={styles.reviewTitle}>{review.title}</Text>

            {/* Comment */}
            <Text style={styles.comment}>{commentPreview}</Text>
            {review.comment.length > 150 && (
                <TouchableOpacity onPress={() => setShowFullComment(!showFullComment)}>
                    <Text style={styles.readMore}>
                        {showFullComment ? 'Show less' : 'Read more'}
                    </Text>
                </TouchableOpacity>
            )}

            {/* Images */}
            {review.images && review.images.length > 0 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.imageScroll}
                >
                    {review.images.map((image: ReviewImage, index: number) => (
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
                <View style={styles.aspectsContainer}>
                    {Object.entries(review.aspects).map(([key, value]) => (
                        <View key={key} style={styles.aspectItem}>
                            <Text style={styles.aspectLabel}>{aspectLabels[key] || key}</Text>
                            <RatingStars rating={value} size={12} readonly />
                        </View>
                    ))}
                </View>
            )}

            {/* Admin Reply */}
            {review.reply && review.reply.text && (
                <View style={styles.replyContainer}>
                    <View style={styles.replyHeader}>
                        <Icon name="business-outline" size={14} color="#e50914" />
                        <Text style={styles.replyHeaderText}>Response from Cinema</Text>
                    </View>
                    <Text style={styles.replyText}>{review.reply.text}</Text>
                    <Text style={styles.replyDate}>
                        {formatDate(review.reply.repliedAt as any)}
                    </Text>
                </View>
            )}

            {/* Footer Actions */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.actionButton, isHelpful && styles.actionButtonActive]}
                    onPress={handleHelpful}
                    disabled={loading}
                >
                    <Icon
                        name={isHelpful ? "thumbs-up" : "thumbs-up-outline"}
                        size={18}
                        color={isHelpful ? "#e50914" : "#888"}
                    />
                    <Text style={[styles.actionText, isHelpful && styles.actionTextActive]}>
                        Helpful {helpfulCount > 0 && `(${helpfulCount})`}
                    </Text>
                </TouchableOpacity>

                {isAdmin && !review.reply && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => onReply?.(review)}
                    >
                        <Icon name="chatbubble-outline" size={18} color="#888" />
                        <Text style={styles.actionText}>Reply</Text>
                    </TouchableOpacity>
                )}
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#1c1c1e',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#2a2a2a',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#e50914',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    userDetails: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
    },
    userName: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    verifiedText: {
        color: '#4CAF50',
        fontSize: 10,
        marginLeft: 2,
    },
    reviewDate: {
        color: '#888',
        fontSize: 12,
        marginTop: 2,
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2a2a2a',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    ratingText: {
        color: '#FFD700',
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    reviewTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
    },
    comment: {
        color: '#ccc',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 8,
    },
    readMore: {
        color: '#e50914',
        fontSize: 13,
        fontWeight: '500',
        marginBottom: 12,
    },
    imageScroll: {
        marginBottom: 12,
    },
    reviewImage: {
        width: 100,
        height: 100,
        borderRadius: 8,
        marginRight: 8,
    },
    aspectsContainer: {
        backgroundColor: '#2a2a2a',
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
    },
    aspectItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
    },
    aspectLabel: {
        color: '#aaa',
        fontSize: 13,
        textTransform: 'capitalize',
    },
    replyContainer: {
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        borderLeftWidth: 3,
        borderLeftColor: '#e50914',
    },
    replyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    replyHeaderText: {
        color: '#e50914',
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    replyText: {
        color: '#ddd',
        fontSize: 13,
        lineHeight: 18,
        marginBottom: 4,
    },
    replyDate: {
        color: '#888',
        fontSize: 11,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#2a2a2a',
        paddingTop: 12,
        marginTop: 4,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        marginRight: 16,
    },
    actionButtonActive: {
        backgroundColor: 'rgba(229, 9, 20, 0.1)',
    },
    actionText: {
        color: '#888',
        fontSize: 13,
        marginLeft: 6,
    },
    actionTextActive: {
        color: '#e50914',
        fontWeight: '500',
    },
});

export default ReviewCard;