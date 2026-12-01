import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { View, StyleSheet, Text, FlatList, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Searchbar, Card, Button, Dialog, Portal, TextInput, HelperText, Chip } from 'react-native-paper';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { ChildContext } from '../context/ChildContext';
import apiClient, { formatApiError } from '../api/client';
import { parsePositiveNumber } from '../utils/validation';

export default function AddMealScreen({ route, navigation }) {
  const { mealType, mealDate } = route.params;
  const { activeChild } = useContext(ChildContext);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dialog state
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [quantityError, setQuantityError] = useState('');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const searchTimeoutRef = useRef(null);

  useEffect(() => {
    fetchFoods('');
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  const fetchFoods = async (query) => {
    setLoading(true);
    setError('');
    try {
      const trimmed = query.trim();
      const response = await apiClient.get('/meals/foods', {
        params: trimmed ? { query: trimmed } : {},
      });
      setFoods(Array.isArray(response.data) ? response.data : []);
    } catch (e) {
      setError(formatApiError(e, 'Unable to load food list. Please check your connection.'));
      setFoods([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      fetchFoods(query);
    }, 250);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    fetchFoods('');
  };

  const handleResetFilters = () => {
    setSelectedCategory('All');
    handleClearSearch();
  };

  const categories = useMemo(() => {
    const unique = Array.from(new Set(foods.map((f) => f.category).filter(Boolean)));
    return ['All', ...unique];
  }, [foods]);

  const filteredFoods = useMemo(() => {
    if (selectedCategory === 'All') return foods;
    return foods.filter((f) => f.category === selectedCategory);
  }, [foods, selectedCategory]);

  const openDialog = (food) => {
    setSelectedFood(food);
    setQuantity('1');
    setQuantityError('');
    setDialogVisible(true);
  };

  const handleAddToMeal = async () => {
    if (!selectedFood) return;

    const { value: parsedQty, error: qtyErr } = parsePositiveNumber(quantity, 'Quantity', {
      min: 0.25,
      max: 50,
    });
    if (qtyErr) {
      setQuantityError(qtyErr);
      return;
    }

    if (!activeChild?.child_id) {
      Alert.alert('No Child Selected', 'Please select a child profile first.');
      return;
    }

    setSaving(true);
    setQuantityError('');
    try {
      const mealRes = await apiClient.post('/meals/', {
        child_id: activeChild.child_id,
        meal_type: mealType,
        meal_date: mealDate,
      });

      const mealId = mealRes.data.meal_id;

      await apiClient.post(`/meals/${mealId}/items`, {
        food_id: selectedFood.food_id,
        quantity: parsedQty,
      });

      setDialogVisible(false);
      navigation.goBack();
    } catch (e) {
      setQuantityError(formatApiError(e, 'Failed to save food item. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const renderFood = ({ item }) => (
    <Card style={styles.foodCard} mode="elevated">
      <View style={styles.foodCardRow}>
        <View style={styles.foodInfoCol}>
          <View style={styles.foodTitleRow}>
            <Text style={styles.foodTitle} numberOfLines={2}>
              {item.food_name}
            </Text>
            {item.category ? (
              <Chip compact style={styles.categoryChip} textStyle={styles.categoryChipText}>
                {item.category}
              </Chip>
            ) : null}
          </View>
          <Text style={styles.servingText}>{item.serving_size}</Text>
          <View style={styles.macroRow}>
            <View style={[styles.macroBadge, { backgroundColor: '#FFF3E0' }]}>
              <Text style={[styles.macroText, { color: '#E65100' }]}>
                {Math.round(Number(item.calories || 0))} kcal
              </Text>
            </View>
            <View style={[styles.macroBadge, { backgroundColor: '#E3F2FD' }]}>
              <Text style={[styles.macroText, { color: '#1565C0' }]}>
                {Number(item.protein || 0)}g protein
              </Text>
            </View>
            <View style={[styles.macroBadge, { backgroundColor: '#F3E5F5' }]}>
              <Text style={[styles.macroText, { color: '#6A1B9A' }]}>
                {Number(item.carbohydrates || 0)}g carbs
              </Text>
            </View>
            <View style={[styles.macroBadge, { backgroundColor: '#E8F5E9' }]}>
              <Text style={[styles.macroText, { color: '#2E7D32' }]}>
                {Number(item.fat || 0)}g fat
              </Text>
            </View>
          </View>
        </View>
        <Button
          mode="contained-tonal"
          compact
          icon="plus"
          buttonColor="#E8F5E9"
          textColor="#2E7D32"
          style={styles.addBtn}
          onPress={() => openDialog(item)}
        >
          Add
        </Button>
      </View>
    </Card>
  );

  const renderEmptyState = () => {
    if (error) {
      return (
        <View style={styles.emptyState}>
          <Icon name="alert-circle-outline" size={44} color="#D32F2F" />
          <Text style={styles.emptyTitle}>Could Not Load Foods</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Button
            mode="contained"
            buttonColor="#2E7D32"
            icon="refresh"
            style={styles.emptyActionBtn}
            onPress={() => fetchFoods(searchQuery)}
          >
            Retry
          </Button>
        </View>
      );
    }

    const trimmed = searchQuery.trim();
    const hasCategoryFilter = selectedCategory !== 'All';
    const hasActiveFilter = Boolean(trimmed) || hasCategoryFilter;

    return (
      <View style={styles.emptyState}>
        <Icon name={hasActiveFilter ? 'food-off-outline' : 'silverware-fork-knife'} size={48} color="#81C784" />
        <Text style={styles.emptyTitle}>
          {trimmed && hasCategoryFilter
            ? `No "${trimmed}" foods in ${selectedCategory}`
            : trimmed
            ? `No foods matching "${trimmed}"`
            : hasCategoryFilter
            ? `No foods in ${selectedCategory}`
            : 'No Foods Available'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {hasActiveFilter
            ? 'Try another search keyword, switch back to All categories, or scan a packaged food barcode.'
            : 'The food list is currently empty. Pull or tap refresh to try again.'}
        </Text>
        {hasActiveFilter ? (
          <Button
            mode="outlined"
            textColor="#2E7D32"
            icon="filter-remove-outline"
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
          >
            Reset Filters
          </Button>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.header}>Add to {mealType}</Text>
          <Button
            mode="contained-tonal"
            icon="camera-outline"
            buttonColor="#E8F5E9"
            textColor="#2E7D32"
            style={styles.scanBtn}
            onPress={() =>
              navigation.navigate('ScannerScreen', {
                mealType,
                onSelectFood: (food) => openDialog(food),
              })
            }
          >
            Scan Food
          </Button>
        </View>

        <Searchbar
          placeholder="Search for food (e.g. Idli, Dal, Milk)..."
          onChangeText={handleSearch}
          value={searchQuery}
          onClearIconPress={handleClearSearch}
          style={styles.searchbar}
        />

        {categories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <Chip
                  key={cat}
                  selected={active}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  textStyle={[styles.filterChipText, active && styles.filterChipTextActive]}
                >
                  {cat}
                </Chip>
              );
            })}
          </ScrollView>
        ) : null}

        {!loading && !error && filteredFoods.length > 0 ? (
          <Text style={styles.resultCountText}>
            Showing {filteredFoods.length} {filteredFoods.length === 1 ? 'food' : 'foods'}
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </Text>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#2E7D32" />
            <Text style={styles.loadingText}>Searching nutrition database...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredFoods}
            keyExtractor={(item) => item.food_id.toString()}
            renderItem={renderFood}
            ListEmptyComponent={renderEmptyState}
            contentContainerStyle={filteredFoods.length === 0 ? styles.emptyListContainer : styles.listContent}
          />
        )}
      </View>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => !saving && setDialogVisible(false)}>
          <Dialog.Title>Add {selectedFood?.food_name}</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogLabel}>Enter quantity (in servings):</Text>
            <TextInput
              label="Quantity"
              value={quantity}
              onChangeText={(val) => {
                setQuantity(val);
                if (quantityError) setQuantityError('');
              }}
              keyboardType="numeric"
              mode="outlined"
              error={Boolean(quantityError)}
            />
            {quantityError ? (
              <HelperText type="error" visible={true}>
                {quantityError}
              </HelperText>
            ) : null}
            <Text style={styles.servingHint}>
              1 serving = {selectedFood?.serving_size} ({Math.round(Number(selectedFood?.calories || 0))} kcal)
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onPress={handleAddToMeal} loading={saving} disabled={saving}>
              Add to Meal
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  innerContainer: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center' },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },
  header: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32', flexShrink: 1 },
  scanBtn: { borderRadius: 20 },
  searchbar: { marginHorizontal: 16, marginBottom: 10, backgroundColor: '#FFFFFF', elevation: 1 },
  filterScroll: { maxHeight: 44, marginBottom: 8 },
  filterRow: { paddingHorizontal: 16, alignItems: 'center', gap: 8 },
  filterChip: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', height: 34 },
  filterChipActive: { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
  filterChipText: { fontSize: 12, color: '#444' },
  filterChipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  resultCountText: { marginHorizontal: 16, marginBottom: 8, fontSize: 12, color: '#666', fontWeight: '500' },
  listContent: { paddingHorizontal: 16, paddingBottom: 28 },
  emptyListContainer: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 },
  foodCard: {
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECEFF1',
    elevation: 2,
  },
  foodCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 12,
  },
  foodInfoCol: { flex: 1, minWidth: 0 },
  foodTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  foodTitle: { fontSize: 15, fontWeight: '700', color: '#222', flexShrink: 1 },
  categoryChip: { backgroundColor: '#F1F8E9', height: 24 },
  categoryChipText: { fontSize: 11, color: '#2E7D32', marginVertical: 0 },
  servingText: { fontSize: 13, color: '#666', marginBottom: 8 },
  macroRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  macroBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  macroText: { fontSize: 12, fontWeight: '600' },
  addBtn: { borderRadius: 20, alignSelf: 'center' },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#666' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#333', marginTop: 12, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, color: '#666', marginTop: 6, textAlign: 'center', lineHeight: 20 },
  emptyActionBtn: { marginTop: 16, borderRadius: 20 },
  dialogLabel: { marginBottom: 10, color: '#333' },
  servingHint: { marginTop: 10, color: '#666', fontSize: 13 },
});
