import React, { useState, useEffect, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '../constants/config';
import ReviewCard from '../components/ReviewCard';
import RatingDistribution from '../components/RatingDistribution';
import ReviewSkeleton from '../components/ReviewSkeleton';

const ReviewsScreen = ({ route, navigation }) => {
    const { cinemaId, cinemaName } = route.params;
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState({
        averageRating: 0,
        totalReviews: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const fetchReviews = async (pageNum = 1, shouldRefresh = false) => {
        try {
            let url = `${API_URL}/api/reviews/cinema/${cinemaId}?page=${pageNum}&limit=10`;

            if (filter === 'withImages') {
                url += '&hasImages=true';
            } else if (filter === 'verified') {
                url += '&isVerified=true';
            }

            const res = await axios.get(url);

            if (shouldRefresh || pageNum === 1) {
                setReviews(res.data.reviews);
            } else {
                setReviews(prev => [...prev, ...res.data.reviews]);
            }

            setStats(res.data.stats);
            setHasMore(res.data.pagination.page < res.data.pagination.pages);
        } catch (error) {
            console.error('Fetch reviews error:', error);
            Alert.alert('Error', 'Could not load reviews');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchReviews(1, true);
        }, [cinemaId, filter])
    );

    const onRefresh = () => {
        setRefreshing(true);
        setPage(1);
        fetchReviews(1, true);
    };

    const loadMore = () => {
        if (hasMore && !loading) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchReviews(nextPage);
        }
    };

    const handleWriteReview = () => {
        navigation.navigate('WriteReview', { cinemaId, cinemaName });
    };

    const renderFilterButton = (value, label, icon) => (
        <TouchableOpacity
            style={[styles.filterButton, filter === value && styles.filterButtonActive]}
            onPress={() => setFilter(value)}
        >
            <Icon
                name={icon}
                size={16}
                color={filter === value ? '#fff' : '#888'}
            />
            <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    const renderHeader = () => (
        <>
            <RatingDistribution
                distribution={stats.distribution}
                totalReviews={stats.totalReviews}
                averageRating={stats.averageRating}
            />

            <View style={styles.filterContainer}>
                {renderFilterButton('all', 'All', 'list-outline')}
                {renderFilterButton('withImages', 'With Photos', 'images-outline')}
                {renderFilterButton('verified', 'Verified', 'checkmark-circle-outline')}
            </View>
        </>
    );

    const renderFooter = () => {
        if (!hasMore) return null;
        return (
            <View style={styles.footer}>
                <ActivityIndicator size="small" color="#e50914" />
            </View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Icon name="star-outline" size={60} color="#444" />
            <Text style={styles.emptyText}>No reviews yet</Text>
            <Text style={styles.emptySubtext}>Be the first to share your experience!</Text>
            <TouchableOpacity style={styles.writeFirstButton} onPress={handleWriteReview}>
                <Text style={styles.writeFirstText}>Write a Review</Text>
            </TouchableOpacity>
        </View>
    );

    if (loading && reviews.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Icon name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{cinemaName}</Text>
                    <View style={{ width: 40 }} />
                </View>
                <ReviewSkeleton />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{cinemaName}</Text>
                <TouchableOpacity onPress={handleWriteReview} style={styles.writeButton}>
                    <Icon name="create-outline" size={24} color="#e50914" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={reviews}
                keyExtractor={item => item._id}
                renderItem={({ item }) => (
                    <ReviewCard
                        review={item}
                        onPress={() => navigation.navigate('ReviewDetail', { review: item })}
                    />
                )}
                ListHeaderComponent={renderHeader}
                ListFooterComponent={renderFooter}
                ListEmptyComponent={stats.totalReviews > 0 ? null : renderEmpty}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e50914" />
                }
                onEndReached={loadMore}
                onEndReachedThreshold={0.5}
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
    writeButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    filterContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 16,
        gap: 10,
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#1c1c1e',
        borderWidth: 1,
        borderColor: '#2a2a2a',
    },
    filterButtonActive: {
        backgroundColor: '#e50914',
        borderColor: '#e50914',
    },
    filterText: {
        color: '#888',
        fontSize: 13,
        marginLeft: 6,
    },
    filterTextActive: {
        color: '#fff',
        fontWeight: '500',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    footer: {
        paddingVertical: 20,
        alignItems: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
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
        marginBottom: 24,
    },
    writeFirstButton: {
        backgroundColor: '#e50914',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    writeFirstText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '600',
    },
});

export default ReviewsScreen;