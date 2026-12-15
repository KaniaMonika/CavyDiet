import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../constants/styles';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { MealSummary } from '../types/meal';
import {
  localizeFoodName,
  translations,
} from '../constants/translations';
import type { AppLanguage } from '../constants/translations';
import { useLanguageStore } from '../store/languageStore';

const screenWidth = Dimensions.get('window').width;
const cardWidth = screenWidth - 36;
const horizontalMargin = 24;
type AppTranslations = (typeof translations)[keyof typeof translations];


type RecommendedFood = {
  id: number;
  name: string;
  amountG: number;
};

type Recommendation = {
  title: string;
  foods: RecommendedFood[];
  allGoalsInRange: boolean;
  score: number;
};

interface RecommendationsCardProps {
  recommendations: Recommendation[];
  emptyMessage?: string;
  summary: MealSummary | null;
  onAddMix: (recommendation: Recommendation) => void;
}

function getEmptyRecommendationsMessage(
  summary: MealSummary | null,
  emptyMessage: string | undefined,
  text: AppTranslations,
  language: AppLanguage
) {
  if (summary?.hasHighOxalates) {
    return text.recommendationHighOxalates;
  }

  const exceededTargets: string[] = [];

  if (summary && summary.vitaminC > summary.vitaminCGoalMax) {
    exceededTargets.push(text.recommendationVitaminCTarget);
  }

  if (summary && summary.calcium > summary.calciumGoalMax) {
    exceededTargets.push(text.recommendationCalciumTarget);
  }

  if (exceededTargets.length > 0) {
    return text.recommendationTargetsExceeded.replace(
      '{targets}',
      exceededTargets.join(language === 'pl' ? ' i ' : ' and ')
    );
  }

  if (emptyMessage) {
    if (emptyMessage.includes('weights first')) {
      return text.recommendationNeedWeights;
    }

    if (emptyMessage.includes('not enough suitable low-oxalate foods')) {
      return text.recommendationNotEnoughFoods;
    }

    if (emptyMessage.includes('No added mix can improve')) {
      return text.recommendationNoImprovingMix;
    }

    return emptyMessage;
  }

  if (summary && !summary.allGoalsInRange) {
    return text.recommendationNoImprovingMix;
  }

  return text.recommendationUnavailable;
}

export default function RecommendationsCard({
  recommendations,
  emptyMessage,
  summary,
  onAddMix,
}: RecommendationsCardProps) {

  const [activeIndex, setActiveIndex] = useState(0);
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];
  const handleScrollEnd = (
  event: NativeSyntheticEvent<NativeScrollEvent>
) => {
  const nextIndex = Math.round(
    event.nativeEvent.contentOffset.x / cardWidth
  );

  setActiveIndex(nextIndex);
};
  return (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>
      {text.recommendedFoodsTitle}
    </Text>

    {recommendations.length === 0 ? (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>
          {getEmptyRecommendationsMessage(
            summary,
            emptyMessage,
            text,
            language
          )}
        </Text>
      </View>
    ) : (
      <>
        <FlatList
          data={recommendations}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          keyExtractor={(item, index) =>
            `${item.title}-${index}`
          }
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.recommendationTitle}>
                    {item.title === 'Best Match'
                      ? text.recommendationBestMatch
                      : item.title === 'Alternative'
                        ? text.recommendationAlternative
                        : item.title}
                  </Text>

                  {item.allGoalsInRange && (
                    <View style={styles.balanceBadge}>
                      <Text style={styles.balanceBadgeText}>
                        {text.recommendationBalancedBadge}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.foodsList}>
                  {item.foods.map((food, index) => (
                    <View
                      key={food.id}
                      style={[
                        styles.foodRow,
                        index < item.foods.length - 1 && styles.foodRowDivider,
                      ]}
                    >
                      <Text
                        style={styles.foodName}
                        numberOfLines={1}
                      >
                        {localizeFoodName(food.id, food.name, language)}
                      </Text>

                      <Text style={styles.foodAmount}>
                        {food.amountG} g
                      </Text>
                    </View>
                  ))}
                </View>

                {!item.allGoalsInRange && (
                  <Text style={styles.recommendationHint}>
                    {text.recommendationHint}
                  </Text>
                )}

                <Pressable
                  style={({ pressed }) => [
                    styles.button,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => onAddMix(item)}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text style={styles.buttonText}>
                    {text.addRecommendationButton}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        />

        <View style={styles.pagination}>
          {recommendations.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === activeIndex && styles.activeDot,
              ]}
            />
          ))}
        </View>
      </>
    )}
  </View>
);
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
    marginBottom: 24,
  },

  sectionTitle: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    marginBottom: 12,
  },


  

  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
  },

  emptyText: {
    color: colors.textDark,
    fontSize: 15,
    lineHeight: 21,
    fontStyle: 'italic',
    opacity: 0.7,
  },

  recommendationHint: {
    color: colors.textDark,
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.7,
    marginTop: 13,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  recommendationTitle: {
    color: colors.textDark,
    fontSize: 17,
    fontWeight: 'bold',
  },

  balanceBadge: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },

  balanceBadgeText: {
    color: '#2F7D32',
    fontSize: 12,
    fontWeight: 'bold',
  },

  foodsList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#ECEEEF',
    paddingVertical: 8,
  },

  foodRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  foodName: {
    flex: 1,
    color: colors.textDark,
    fontSize: 15,
    fontWeight: '600',
    marginRight: 12,
  },

  foodAmount: {
    color: colors.orange,
    fontSize: 15,
    fontWeight: 'bold',
  },

  button: {
    marginTop: 25,
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderRadius: 17,
    backgroundColor: colors.orange,
    shadowColor: colors.orange,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  slide: {
    width: screenWidth,
    alignItems: 'center',
},

card: {
  width: cardWidth,
  backgroundColor: colors.white,
  borderRadius: 14,
  paddingHorizontal: 18,
  paddingTop: 18,
  paddingBottom: 16,

  borderWidth: 1,
  borderColor: '#E2E5E6',

  shadowColor: '#000',
  shadowOffset: {
    width: 0,
    height: 1,
  },
  shadowOpacity: 0.04,
  shadowRadius: 3,
  elevation: 1,
},

pagination: {
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  marginTop: 12,
  gap: 7,
},

dot: {
  width: 7,
  height: 7,
  borderRadius: 4,
  backgroundColor: '#C9CED0',
},

activeDot: {
  backgroundColor: colors.orange,
},


foodRowDivider: {
  borderBottomWidth: 1,
  borderBottomColor: '#ECEEEF',
},
});
