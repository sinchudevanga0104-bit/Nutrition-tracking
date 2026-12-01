import React, { useState, useEffect, useContext, useCallback } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { Card, Button, ProgressBar } from 'react-native-paper';
import { ChildContext } from '../context/ChildContext';
import apiClient, { formatApiError } from '../api/client';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

// Helper to format date reliably in local timezone (YYYY-MM-DD)
const getLocalDateString = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function NutritionScreen({ navigation }) {
  const { activeChild, isLoading: childLoading } = useContext(ChildContext);

  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deletingItemId, setDeletingItemId] = useState(null);
  const [whoTargets, setWhoTargets] = useState({
    calories: 1350,
    protein: 19.0,
    age_group: 'Child',
    who_source: 'WHO/FAO Recommended Nutrient Intakes',
  });

  const fetchMeals = useCallback(async (showSpinner = true) => {
    if (!activeChild?.child_id) return;
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const response = await apiClient.get('/meals/', {
        params: {
          child_id: activeChild.child_id,
          meal_date: selectedDate,
        },
      });
      setMeals(Array.isArray(response.data) ? response.data : []);
    } catch (e) {
      setError(formatApiError(e, 'Failed to load daily meals. Please try again.'));
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [activeChild?.child_id, selectedDate]);

  // Fetch WHO recommended dietary guidelines for this specific child
  useEffect(() => {
    if (activeChild?.child_id) {
      apiClient.get(`/meals/who-targets/${activeChild.child_id}`)
        .then(res => {
          if (res.data) setWhoTargets(res.data);
        })
        .catch(e => console.log('Error fetching WHO targets', e));
    }
  }, [activeChild?.child_id]);

  // Re-fetch meals when screen comes into focus (e.g., returning from AddMealScreen or switching tabs)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchMeals(false);
    });

    fetchMeals(true);

    return unsubscribe;
  }, [navigation, fetchMeals]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMeals(false);
    setRefreshing(false);
  };

  const handleDeleteItem = async (itemId) => {
    setDeletingItemId(itemId);
    try {
      await apiClient.delete(`/meals/items/${itemId}`);
      await fetchMeals(false);
    } catch (e) {
      Alert.alert('Remove Failed', formatApiError(e, 'Failed to remove food item. Please try again.'));
    } finally {
      setDeletingItemId(null);
    }
  };

  if (childLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading child profile...</Text>
      </View>
    );
  }

  if (!activeChild) {
    return (
      <View style={styles.center}>
        <Icon name="account-child-outline" size={48} color="#81C784" />
        <Text style={styles.emptyTitle}>No Child Selected</Text>
        <Text style={styles.emptyText}>Please select or add a child from the Profile tab first.</Text>
        <Button mode="contained" buttonColor="#2E7D32" style={{ marginTop: 16 }} onPress={() => navigation.navigate('Profile')}>
          Go to Profile
        </Button>
      </View>
    );
  }

  const mealTypes = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
  const totalLoggedItems = meals.reduce((sum, m) => sum + (m.items?.length || 0), 0);

  const renderMealSection = (type) => {
    const matchingMeals = meals.filter(
      m => m.meal_type && m.meal_type.toLowerCase() === type.toLowerCase()
    );

    const allItems = matchingMeals.flatMap(m => m.items || []);
    const sectionCalories = Math.round(
      matchingMeals.reduce((sum, m) => sum + parseFloat(m.total_calories || 0), 0)
    );
    const sectionProtein = (
      matchingMeals.reduce((sum, m) => sum + parseFloat(m.total_protein || 0), 0)
    ).toFixed(1);

    const hasItems = allItems.length > 0;

    return (
      <Card style={styles.mealCard} key={type}>
        <Card.Title
          title={type}
          titleStyle={styles.mealTitle}
          subtitle={hasItems ? `${sectionCalories} kcal • ${sectionProtein}g Protein` : 'No items logged'}
          subtitleStyle={hasItems ? styles.mealSubtitleActive : styles.mealSubtitleEmpty}
          right={() => (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
              <Button
                compact
                mode="contained-tonal"
                icon="plus-circle-outline"
                buttonColor="#E8F5E9"
                textColor="#2E7D32"
                onPress={() => navigation.navigate('AddMeal', { mealType: type, mealDate: selectedDate })}
              >
                Add
              </Button>
            </View>
          )}
        />
        <Card.Content style={styles.itemsContent}>
          {hasItems ? (
            allItems.map((item, index) => {
              const itemCalories = item.food ? Math.round(parseFloat(item.food.calories) * parseFloat(item.quantity)) : 0;
              const itemProtein = item.food ? (parseFloat(item.food.protein || 0) * parseFloat(item.quantity)).toFixed(1) : '0.0';
              const isDeleting = deletingItemId === item.item_id;

              return (
                <View key={item.item_id || index} style={styles.foodRow}>
                  <View style={styles.foodInfo}>
                    <Text style={styles.foodName} numberOfLines={2}>{item.food?.food_name || 'Food item'}</Text>
                    <Text style={styles.foodDetails}>
                      {item.quantity} x {item.food?.serving_size || 'serving'}
                    </Text>
                  </View>
                  <View style={styles.foodActions}>
                    <View style={styles.kcalBadge}>
                      <Text style={styles.kcalBadgeText}>{item.food ? itemCalories : 0} kcal</Text>
                    </View>
                    <View style={styles.proteinBadge}>
                      <Text style={styles.proteinBadgeText}>{itemProtein}g P</Text>
                    </View>
                    {isDeleting ? (
                      <ActivityIndicator size="small" color="#D32F2F" style={styles.deleteButton} />
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleDeleteItem(item.item_id)}
                        style={styles.deleteButton}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Icon name="trash-can-outline" size={20} color="#D32F2F" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyMealSlotText}>
              No {type.toLowerCase()} items logged yet. Tap + Add to log food.
            </Text>
          )}
        </Card.Content>
      </Card>
    );
  };

  const totalCalories = Math.round(meals.reduce((sum, meal) => sum + parseFloat(meal.total_calories || 0), 0));
  const totalProtein = (meals.reduce((sum, meal) => sum + parseFloat(meal.total_protein || 0), 0)).toFixed(1);
  const totalCarbs = Math.round(meals.reduce((sum, meal) => sum + parseFloat(meal.total_carbohydrates || 0), 0));
  const totalFat = (meals.reduce((sum, meal) => sum + parseFloat(meal.total_fat || 0), 0)).toFixed(1);

  const goalCalories = whoTargets?.calories || 1350;
  const goalProtein = whoTargets?.protein || 19.0;

  const changeDate = (days) => {
    const parts = selectedDate.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day + days);
    setSelectedDate(getLocalDateString(d));
  };

  const isToday = selectedDate === getLocalDateString();

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2E7D32']} />}
    >
      <View style={styles.innerContainer}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowButton}>
            <Icon name="chevron-left" size={28} color="#2E7D32" />
          </TouchableOpacity>

          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>{selectedDate}</Text>
            {!isToday && (
              <TouchableOpacity onPress={() => setSelectedDate(getLocalDateString())} style={styles.todayBadge}>
                <Text style={styles.todayBadgeText}>Jump to Today</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowButton}>
            <Icon name="chevron-right" size={28} color="#2E7D32" />
          </TouchableOpacity>
        </View>

        <Card style={styles.summaryCard}>
          <Card.Content>
            <Text style={styles.summaryTitle}>Daily Summary for {activeChild.name}</Text>
            <Text style={styles.whoSubtitle}>
              🎯 WHO Daily Benchmark: {goalCalories} kcal • {goalProtein}g Protein ({whoTargets?.age_group})
            </Text>

            <Text style={styles.progressLabel}>Calories: {totalCalories} / {goalCalories} kcal</Text>
            <ProgressBar progress={Math.min(totalCalories / goalCalories, 1)} color="#E65100" style={styles.progressBar} />

            <Text style={styles.progressLabel}>Protein: {totalProtein} / {goalProtein} g</Text>
            <ProgressBar progress={Math.min(parseFloat(totalProtein) / goalProtein, 1)} color="#1565C0" style={styles.progressBar} />

            <View style={styles.macroSummaryRow}>
              <View style={styles.macroPill}>
                <Text style={styles.macroPillText}>Carbs: {totalCarbs}g</Text>
              </View>
              <View style={styles.macroPill}>
                <Text style={styles.macroPillText}>Fat: {totalFat}g</Text>
              </View>
              <View style={styles.macroPill}>
                <Text style={styles.macroPillText}>Items: {totalLoggedItems}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {error ? (
          <Card style={styles.errorCard}>
            <Card.Content style={styles.errorContent}>
              <Icon name="alert-circle-outline" size={22} color="#D32F2F" />
              <Text style={styles.errorText}>{error}</Text>
              <Button compact mode="outlined" textColor="#D32F2F" onPress={() => fetchMeals(true)}>
                Retry
              </Button>
            </Card.Content>
          </Card>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#2E7D32" />
            <Text style={styles.loadingText}>Loading {activeChild.name}'s meals...</Text>
          </View>
        ) : (
          <>
            {!error && totalLoggedItems === 0 ? (
              <Card style={styles.emptyPlateCard}>
                <Card.Content style={styles.emptyPlateContent}>
                  <Icon name="silverware-clean" size={34} color="#2E7D32" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.emptyPlateTitle}>Your meal plate is empty for {selectedDate}</Text>
                    <Text style={styles.emptyPlateSubtitle}>
                      Start logging {activeChild.name}'s daily nutrition by adding a meal or speaking to NutriVoice AI.
                    </Text>
                    <View style={styles.emptyPlateActions}>
                      <Button
                        compact
                        mode="contained"
                        buttonColor="#2E7D32"
                        icon="plus"
                        onPress={() => navigation.navigate('AddMeal', { mealType: 'Breakfast', mealDate: selectedDate })}
                      >
                        Log Breakfast
                      </Button>
                      <Button
                        compact
                        mode="outlined"
                        textColor="#2E7D32"
                        icon="microphone"
                        onPress={() => navigation.navigate('Voice AI')}
                      >
                        Ask NutriVoice
                      </Button>
                    </View>
                  </View>
                </Card.Content>
              </Card>
            ) : null}
            {mealTypes.map(type => renderMealSection(type))}
          </>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  innerContainer: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginTop: 12 },
  emptyText: { fontSize: 15, color: '#666', textAlign: 'center', marginTop: 6 },
  loadingBox: { padding: 30, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 10, fontSize: 14, color: '#666' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#FFF' },
  arrowButton: { padding: 4 },
  dateContainer: { alignItems: 'center' },
  dateText: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
  todayBadge: { marginTop: 3, backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  todayBadgeText: { fontSize: 11, color: '#2E7D32', fontWeight: '600' },
  summaryCard: { margin: 15, backgroundColor: '#FFF', borderRadius: 12, elevation: 2 },
  summaryTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4, color: '#333' },
  whoSubtitle: { fontSize: 12, color: '#2E7D32', fontWeight: '600', marginBottom: 14 },
  progressLabel: { fontSize: 14, marginBottom: 5, color: '#555' },
  progressBar: { height: 8, borderRadius: 4, marginBottom: 15 },
  macroSummaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  macroPill: { backgroundColor: '#F5F5F5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  macroPillText: { fontSize: 12, color: '#444', fontWeight: '600' },
  errorCard: { marginHorizontal: 15, marginBottom: 15, backgroundColor: '#FFEBEE', borderRadius: 10 },
  errorContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorText: { flex: 1, color: '#B71C1C', fontSize: 13 },
  emptyPlateCard: { marginHorizontal: 15, marginBottom: 15, backgroundColor: '#E8F5E9', borderRadius: 12, borderWidth: 1, borderColor: '#C8E6C9' },
  emptyPlateContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  emptyPlateTitle: { fontSize: 15, fontWeight: '700', color: '#1B5E20' },
  emptyPlateSubtitle: { fontSize: 13, color: '#2E7D32', marginTop: 2, lineHeight: 18 },
  emptyPlateActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  mealCard: { marginHorizontal: 15, marginBottom: 14, backgroundColor: '#FFF', borderRadius: 12, elevation: 1 },
  mealTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  mealSubtitleActive: { color: '#2E7D32', fontWeight: '600', fontSize: 13 },
  mealSubtitleEmpty: { color: '#888', fontSize: 13 },
  itemsContent: { paddingTop: 0, paddingBottom: 12 },
  emptyMealSlotText: { fontSize: 13, color: '#888', fontStyle: 'italic', paddingTop: 4 },
  foodRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  foodInfo: { flex: 1, minWidth: 0 },
  foodName: { fontSize: 14, fontWeight: '600', color: '#333' },
  foodDetails: { fontSize: 12, color: '#666', marginTop: 2 },
  foodActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kcalBadge: { backgroundColor: '#FFF3E0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  kcalBadgeText: { fontSize: 12, fontWeight: '600', color: '#E65100' },
  proteinBadge: { backgroundColor: '#E3F2FD', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  proteinBadgeText: { fontSize: 12, fontWeight: '600', color: '#1565C0' },
  deleteButton: { padding: 6 },
});
