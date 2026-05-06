import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

interface RatingStarsProps {
    rating: number;
    size?: number;
    onRatingChange?: (rating: number) => void;
    readonly?: boolean;
    showValue?: boolean;
    color?: string;
    emptyColor?: string;
    style?: StyleProp<ViewStyle>;
}

const RatingStars: React.FC<RatingStarsProps> = ({
                                                     rating,
                                                     size = 20,
                                                     onRatingChange = null,
                                                     readonly = false,
                                                     showValue = false,
                                                     color = '#FFD700',
                                                     emptyColor = '#444',
                                                     style = {}
                                                 }) => {
    const [hoverRating, setHoverRating] = useState<number>(0);

    const handlePress = (value: number): void => {
        if (!readonly && onRatingChange) {
            onRatingChange(value);
        }
    };

    const displayRating = hoverRating || rating;

    const renderStar = (position: number): React.ReactNode => {
        const starValue = position;
        let iconName: string = 'star-outline';

        if (displayRating >= starValue) {
            iconName = 'star';
        } else if (displayRating >= starValue - 0.5) {
            iconName = 'star-half';
        }

        return (
            <TouchableOpacity
                key={position}
                onPress={() => handlePress(starValue)}
                onPressIn={() => !readonly && setHoverRating(starValue)}
                onPressOut={() => !readonly && setHoverRating(0)}
                disabled={readonly}
                style={styles.starButton}
                activeOpacity={0.7}
            >
                <Icon
                    name={iconName}
                    size={size}
                    color={displayRating >= starValue - 0.5 ? color : emptyColor}
                />
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, style]}>
            <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map(renderStar)}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    starsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    starButton: {
        padding: 2,
    },
});

export default RatingStars;