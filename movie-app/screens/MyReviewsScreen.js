import React, { useState, useCallback, useContext } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
    TouchableOpacity,
    Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { API_URL } from '../constants/config';

const MyReviewsScreen = () => {
    const { token } = useContext(AuthContext);
    const navigation = useNavigation();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchMyReviews = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/reviews/my-reviews`, {
                headers: { 'x-auth-token': token }
            });
            setReviews(res.data);
        } catch (error) {
            console.error('Fetch my reviews error:', error);
            Alert.alert('Error', 'Could not load your reviews');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchMyReviews();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchMyReviews();
    };

    const handleDeleteReview = (reviewId, reviewTitle) => {
        Alert.alert(
            'Delete Review',
            `Are you sure you want to delete "${reviewTitle}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await axios.delete(`${API_URL}/api/reviews/${reviewId}`, {
                                headers: { 'x-auth-token': token }
                            });
                            setReviews(prev => prev.filter(r => r._id !== reviewId));
                            Alert.alert('Success', 'Review deleted successfully');
                        } catch (error) {
                            Alert.alert('Error', 'Could not delete review');
                        }
                    }
                }
            ]
        );
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const renderStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <Icon
                    key={i}
                    name={i <= rating ? 'star' : 'star-outline'}
                    size={14}
                    color="#FFD700"
                />
            );
        }
        return stars;
    };

    const renderReviewCard = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.cinemaInfo}>
                    <Icon name="business-outline" size={16} color="#888" />
                    <Text style={styles.cinemaName}>
                        {item.cinema?.name || 'Cinema'}
                    </Text>
                </View>
                <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{item.status}</Text>
                </View>
            </View>

            <View style={styles.ratingRow}>
                <View style={styles.starsContainer}>
                    {renderStars(item.rating)}
                </View>
                <Text style={styles.ratingValue}>{item.rating.toFixed(1)}</Text>
            </View>

            <Text style={styles.reviewTitle}>{item.title}</Text>
            <Text style={styles.reviewComment} numberOfLines={3}>
                {item.comment}
            </Text>

            {item.reply && item.reply.text && (
                <View style={styles.replyContainer}>
                    <Icon name="chatbubble-outline" size={14} color="#4CAF50" />
                    <Text style={styles.replyText} numberOfLines={2}>
                        Reply: {item.reply.text}
                    </Text>
                </View>
            )}

            <View style={styles.cardFooter}>
                <Text style={styles.reviewDate}>{formatDate(item.createdAt)}</Text>
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => navigation.navigate('WriteReview', {
                            cinemaId: item.cinema?._id,
                            cinemaName: item.cinema?.name,
                            existingReview: item
                        })}
                    >
                        <Icon name="create-outline" size={18} color="#888" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleDeleteReview(item._id, item.title)}
                    >
                        <Icon name="trash-outline" size={18} color="#e50914" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Icon name="star-outline" size={60} color="#444" />
            <Text style={styles.emptyText}>No reviews yet</Text>
            <Text style={styles.emptySubtext}>
                Your reviews will appear here after you share your experience
            </Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#e50914" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Reviews</Text>
                <View style={{ width: 40 }} />
            </View>

            <FlatList
                data={reviews}
                keyExtractor={item => item._id}
                renderItem={renderReviewCard}
                ListEmptyComponent={renderEmpty}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e50914" />
                }
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
    listContent: {
        padding: 16,
        paddingBottom: 30,
    },
    card: {
        backgroundColor: '#1c1c1e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    cinemaInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cinemaName: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
        marginLeft: 6,
    },
    statusBadge: {
        backgroundColor: '#2a2a2a',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        color: '#aaa',
        fontSize: 11,
        textTransform: 'capitalize',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    starsContainer: {
        flexDirection: 'row',
        marginRight: 8,
    },
    ratingValue: {
        color: '#FFD700',
        fontSize: 14,
        fontWeight: 'bold',
    },
    reviewTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 6,
    },
    reviewComment: {
        color: '#aaa',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 10,
    },
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        padding: 10,
        borderRadius: 8,
        marginBottom: 12,
    },
    replyText: {
        color: '#4CAF50',
        fontSize: 13,
        marginLeft: 6,
        flex: 1,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#2a2a2a',
        paddingTop: 12,
    },
    reviewDate: {
        color: '#666',
        fontSize: 12,
    },
    actions: {
        flexDirection: 'row',
        gap: 16,
    },
    actionButton: {
        padding: 4,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    emptyText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        marginTop: 16,
    },
    emptySubtext: {
        color: '#888',
        fontSize: 14,
        marginTop: 8,
        textAlign: 'center',
        paddingHorizontal: 40,
    },
});

export default MyReviewsScreen;