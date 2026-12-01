import React, { useState, useEffect, useContext } from 'react';
import { View, StyleSheet, Text, ScrollView, ActivityIndicator, RefreshControl, useWindowDimensions } from 'react-native';
import { Card, Button, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { ChildContext } from '../context/ChildContext';
import apiClient, { formatApiError } from '../api/client';

export default function DashboardScreen({ navigation }) {
  const { authState } = useContext(AuthContext);
  const { activeChild, isLoading: childLoading } = useContext(ChildContext);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Fetch dashboard summary when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (activeChild) fetchDashboardSummary();
    });

    if (activeChild) fetchDashboardSummary();

    return unsubscribe;
  }, [navigation, activeChild]);

  const fetchDashboardSummary = async (showSpinner = true) => {
    if (!activeChild?.child_id) return;
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const response = await apiClient.get(`/dashboard/${activeChild.child_id}`);
      setSummary(response.data);
    } catch (e) {
      setError(formatApiError(e, 'Unable to load dashboard summary. Please check your connection.'));
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardSummary(false);
    setRefreshing(false);
  };

  if (childLoading || (loading && !summary)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading nutrition dashboard...</Text>
      </View>
    );
  }

  if (!activeChild) {
    return (
      <View style={styles.center}>
        <Text style={styles.header}>Welcome to NutriTrack AI</Text>
        <Text style={styles.emptyText}>Please select or add a child from the Profile tab to begin tracking.</Text>
        <Button mode="contained" onPress={() => navigation.navigate('Profile')} style={{ marginTop: 20 }}>
          Go to Profile
        </Button>
      </View>
    );
  }

  const metricCardStyle = [styles.card, isCompact && styles.cardFullWidth];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2E7D32']} />}
    >
      <View style={styles.innerContainer}>
        <View style={styles.headerContainer}>
          <Avatar.Icon size={64} icon="face-man-profile" style={{ backgroundColor: '#E8F5E9' }} color="#2E7D32" />
          <View style={styles.headerTextContainer}>
            <Text style={styles.greeting}>Hello, {activeChild.name}!</Text>
            <Text style={styles.subGreeting}>Here is your health snapshot for today.</Text>
          </View>
        </View>

        {error ? (
          <Card style={styles.errorCard}>
            <Card.Content style={styles.errorContent}>
              <Icon name="alert-circle-outline" size={22} color="#D32F2F" />
              <Text style={styles.errorText}>{error}</Text>
              <Button compact mode="outlined" textColor="#D32F2F" onPress={() => fetchDashboardSummary(true)}>
                Retry
              </Button>
            </Card.Content>
          </Card>
        ) : null}

        <View style={styles.cardsContainer}>
          {/* NutriVoice AI Showcase Banner */}
          <Card style={[styles.card, styles.cardFullWidth, { backgroundColor: '#E8F5E9', borderColor: '#C8E6C9', borderWidth: 1 }]}>
            <Card.Title
              title="NutriVoice AI Assistant 🎙️"
              subtitle="Hands-free Voice Meal Logging & Health Advice"
              left={(props) => <Avatar.Icon {...props} icon="microphone-message" style={{ backgroundColor: '#2E7D32' }} color="#FFF" />}
            />
            <Card.Content>
              <Text style={styles.voiceBannerText}>
                Say <Text style={{ fontWeight: 'bold' }}>“I fed {activeChild.name} 2 idlis for breakfast”</Text> to log meals instantly with voice!
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button mode="contained" buttonColor="#2E7D32" icon="microphone" onPress={() => navigation.navigate('Voice AI')}>
                Talk to NutriVoice
              </Button>
            </Card.Actions>
          </Card>

          {/* Nutrition Card */}
          <Card style={metricCardStyle}>
            <View style={styles.cardInner}>
              <View>
                <Card.Title
                  title="Today's Nutrition"
                  titleNumberOfLines={2}
                  titleStyle={styles.metricTitle}
                  left={(props) => <Avatar.Icon {...props} icon="food-apple" size={40} style={{ backgroundColor: '#FFE0B2' }} color="#E65100" />}
                />
                <Card.Content>
                  <Text style={styles.statText}>{summary?.today_calories || 0} <Text style={styles.statUnit}>kcal</Text></Text>
                  <Text style={styles.statSubText}>WHO Target: {summary?.target_calories || 1500} kcal</Text>
                  <Text style={[styles.statSubText, { color: '#1565C0', marginTop: 2 }]}>
                    Protein: {summary?.today_protein || 0}/{summary?.target_protein || 25}g
                  </Text>
                </Card.Content>
              </View>
              <Card.Actions style={styles.cardActions}>
                <Button compact onPress={() => navigation.navigate('Nutrition')}>View Diet</Button>
              </Card.Actions>
            </View>
          </Card>

          {/* Water Intake Card */}
          <Card style={metricCardStyle}>
            <View style={styles.cardInner}>
              <View>
                <Card.Title
                  title="Water Tracker"
                  titleNumberOfLines={2}
                  titleStyle={styles.metricTitle}
                  left={(props) => <Avatar.Icon {...props} icon="water" size={40} style={{ backgroundColor: '#E1F5FE' }} color="#0288D1" />}
                />
                <Card.Content>
                  <Text style={styles.statText}>{summary?.today_water_ml || 0} <Text style={styles.statUnit}>ml</Text></Text>
                  <Text style={styles.statSubText}>Goal: {summary?.target_water_ml || 1500} ml</Text>
                </Card.Content>
              </View>
              <Card.Actions style={styles.cardActions}>
                <Button compact onPress={() => navigation.navigate('Water Tracker')}>Tracker</Button>
              </Card.Actions>
            </View>
          </Card>

          {/* Growth Card */}
          <Card style={metricCardStyle}>
            <View style={styles.cardInner}>
              <View>
                <Card.Title
                  title="WHO Growth Status"
                  titleNumberOfLines={2}
                  titleStyle={styles.metricTitle}
                  left={(props) => <Avatar.Icon {...props} icon="chart-line" size={40} style={{ backgroundColor: '#E3F2FD' }} color="#1565C0" />}
                />
                <Card.Content>
                  <Text style={styles.statText}>{summary?.latest_bmi || '--'} <Text style={styles.statUnit}>BMI</Text></Text>
                  {summary?.who_status ? (
                    <View style={[styles.whoStatusBadge, { backgroundColor: (summary.who_badge_color || '#2E7D32') + '15', borderColor: summary.who_badge_color || '#2E7D32' }]}>
                      <Text style={[styles.whoStatusText, { color: summary.who_badge_color || '#2E7D32' }]} numberOfLines={1}>
                        {summary.who_status}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.statSubText}>{summary?.latest_bmi ? 'WHO Standard Evaluated' : 'No records yet'}</Text>
                  )}
                </Card.Content>
              </View>
              <Card.Actions style={styles.cardActions}>
                <Button compact onPress={() => navigation.navigate('Growth')}>Growth Chart</Button>
              </Card.Actions>
            </View>
          </Card>

          {/* Insight Card */}
          <Card style={[styles.card, styles.cardFullWidth]}>
            <Card.Title
              title="Latest AI Insight"
              left={(props) => <Avatar.Icon {...props} icon="auto-fix" style={{ backgroundColor: '#F3E5F5' }} color="#8E24AA" />}
            />
            <Card.Content>
              {summary?.latest_recommendation ? (
                <Text style={styles.insightText}>{summary.latest_recommendation.content}</Text>
              ) : (
                <Text style={styles.insightText}>Generate insights to receive personalized advice!</Text>
              )}
            </Card.Content>
            <Card.Actions>
              <Button onPress={() => navigation.navigate('Recommendations')}>Go to Insights</Button>
            </Card.Actions>
          </Card>
        </View>

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  innerContainer: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#666' },
  headerContainer: { flexDirection: 'row', padding: 20, backgroundColor: '#FFF', alignItems: 'center', marginBottom: 12 },
  headerTextContainer: { marginLeft: 15, flex: 1, minWidth: 0 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#2E7D32' },
  subGreeting: { fontSize: 14, color: '#666', marginTop: 4 },
  header: { fontSize: 24, fontWeight: 'bold', color: '#2E7D32', marginBottom: 10 },
  emptyText: { fontSize: 16, color: '#666', textAlign: 'center' },
  errorCard: { marginHorizontal: 15, marginBottom: 12, backgroundColor: '#FFEBEE', borderRadius: 10 },
  errorContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorText: { flex: 1, color: '#B71C1C', fontSize: 13 },
  cardsContainer: { paddingHorizontal: 15, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  card: { width: '48%', marginBottom: 4, backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: '#ECEFF1', elevation: 2 },
  cardFullWidth: { width: '100%' },
  cardInner: { flex: 1, justifyContent: 'space-between' },
  metricTitle: { fontSize: 13, fontWeight: 'bold', lineHeight: 17 },
  cardActions: { justifyContent: 'flex-end', paddingTop: 4 },
  statText: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statUnit: { fontSize: 13, fontWeight: 'normal', color: '#666' },
  statSubText: { fontSize: 12, color: '#888', marginTop: 5 },
  insightText: { fontSize: 14, color: '#444', lineHeight: 20, fontStyle: 'italic' },
  voiceBannerText: { fontSize: 14, color: '#2E7D32', lineHeight: 20 },
  whoStatusBadge: { marginTop: 6, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, borderWidth: 1, alignSelf: 'flex-start' },
  whoStatusText: { fontSize: 10, fontWeight: '700' }
});
