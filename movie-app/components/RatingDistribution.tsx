import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

interface RatingDistributionProps {
    distribution: Record<number, number>;
    totalReviews: number;
    averageRating: number;
}

const RatingDistribution: React.FC<RatingDistributionProps> = ({
                                                                   distribution,
                                                                   totalReviews,
                                                                   averageRating
                                                               }) => {
    const ratings: number[] = [5, 4, 3, 2, 1];

    const getPercentage = (count: number): number => {
        if (totalReviews === 0) return 0;
        return (count / totalReviews) * 100;
    };

    return (
        <View style={styles.container}>
            {/* Average Rating Display */}
            <View style={styles.averageContainer}>
                <Text style={styles.averageRating}>{averageRating.toFixed(1)}</Text>
                <View style={styles.starsContainer}>
                    <Icon name="star" size={20} color="#FFD700" />
                    <Text style={styles.totalReviews}>based on {totalReviews} reviews</Text>
                </View>
            </View>

            {/* Rating Bars */}
            <View style={styles.barsContainer}>
                {ratings.map((rating: number) => {
                    const count = distribution[rating] || 0;
                    const percentage = getPercentage(count);

                    return (
                        <View key={rating} style={styles.barRow}>
                            <Text style={styles.ratingLabel}>{rating} ★</Text>
                            <View style={styles.barBackground}>
                                <View style={[styles.barFill, { width: `${percentage}%` }]} />
                            </View>
                            <Text style={styles.ratingCount}>({count})</Text>
                        </View>
                    );
                })}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#1c1c1e',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
    },
    averageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    averageRating: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#FFD700',
    },
    starsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    totalReviews: {
        color: '#888',
        fontSize: 14,
        marginLeft: 6,
    },
    barsContainer: {
        gap: 8,
    },
    barRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingLabel: {
        color: '#FFD700',
        fontSize: 13,
        width: 30,
    },
    barBackground: {
        flex: 1,
        height: 8,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
        marginHorizontal: 10,
        overflow: 'hidden',
    },
    barFill: {
        height: '100%',
        backgroundColor: '#FFD700',
        borderRadius: 4,
    },
    ratingCount: {
        color: '#888',
        fontSize: 12,
        width: 35,
    },
});

export default RatingDistribution;