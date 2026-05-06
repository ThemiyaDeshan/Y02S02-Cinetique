import React from 'react';
import { View, StyleSheet } from 'react-native';

const ReviewSkeleton: React.FC = () => {
    const renderSkeletonCard = (key: number): React.ReactNode => (
        <View key={key} style={styles.card}>
            <View style={styles.header}>
                <View style={styles.avatar} />
                <View style={styles.userInfo}>
                    <View style={styles.nameLine} />
                    <View style={styles.dateLine} />
                </View>
                <View style={styles.ratingPlaceholder} />
            </View>
            <View style={styles.titleLine} />
            <View style={styles.commentLine1} />
            <View style={styles.commentLine2} />
            <View style={styles.commentLine3} />
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.distributionSkeleton} />
            {[1, 2, 3].map(renderSkeletonCard)}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    distributionSkeleton: {
        height: 200,
        backgroundColor: '#1c1c1e',
        borderRadius: 16,
        marginBottom: 20,
    },
    card: {
        backgroundColor: '#1c1c1e',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#2a2a2a',
        marginRight: 12,
    },
    userInfo: {
        flex: 1,
    },
    nameLine: {
        width: 120,
        height: 14,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
        marginBottom: 6,
    },
    dateLine: {
        width: 80,
        height: 12,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
    },
    ratingPlaceholder: {
        width: 60,
        height: 24,
        backgroundColor: '#2a2a2a',
        borderRadius: 6,
    },
    titleLine: {
        width: '70%',
        height: 16,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
        marginBottom: 8,
    },
    commentLine1: {
        width: '100%',
        height: 14,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
        marginBottom: 6,
    },
    commentLine2: {
        width: '90%',
        height: 14,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
        marginBottom: 6,
    },
    commentLine3: {
        width: '60%',
        height: 14,
        backgroundColor: '#2a2a2a',
        borderRadius: 4,
    },
});

export default ReviewSkeleton;