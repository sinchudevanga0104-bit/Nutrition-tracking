import React, { useState, useEffect, useContext } from 'react';
import { View, StyleSheet, Text, ScrollView, ActivityIndicator } from 'react-native';
import { Card, Button, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { ChildContext } from '../context/ChildContext';
import apiClient, { formatApiError } from '../api/client';

export default function RecommendationsScreen() {
  const { activeChild, isLoading: childLoading } = useContext(ChildContext);
  
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeChild) {
      fetchRecommendations();
    }
  }, [activeChild]);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.get(`/recommendations/${activeChild.child_id}`);
      setRecommendations(response.data);
    } catch (e) {
      setError(formatApiError(e, 'Unable to load AI insights. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const generateNewInsights = async () => {
    setGenerating(true);
    setError('');
    try {
      await apiClient.post(`/recommendations/${activeChild.child_id}/generate`);
      await fetchRecommendations(); // Refresh list after generation
    } catch (e) {
      setError(formatApiError(e, 'Failed to generate new insights. Please try again.'));
    } finally {
      setGenerating(false);
    }
  };

  if (childLoading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2E7D32" /></View>;
  }

  if (!activeChild) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Please select or add a child from the Profile tab first.</Text>
      </View>
    );
  }

  const getIconForType = (type) => {
    switch (type) {
      case 'Food': return 'food-apple';
      case 'Activity': return 'run';
      default: return 'lightbulb-on';
    }
  };

  const getColorForType = (type) => {
    switch (type) {
      case 'Food': return '#E65100'; // Orange
      case 'Activity': return '#1565C0'; // Blue
      default: return '#2E7D32'; // Green
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>AI Insights for {activeChild.name}</Text>
        <Button 
          mode="contained" 
          onPress={generateNewInsights} 
          loading={generating} 
          disabled={generating}
          icon="auto-fix"
          style={styles.generateBtn}
        >
          Generate New
        </Button>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Card.Content style={styles.errorContent}>
            <Icon name="alert-circle-outline" size={22} color="#D32F2F" />
            <Text style={styles.errorText}>{error}</Text>
            <Button compact mode="outlined" textColor="#D32F2F" onPress={fetchRecommendations}>
              Retry
            </Button>
          </Card.Content>
        </Card>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Loading AI insights...</Text>
        </View>
      ) : recommendations.length > 0 ? (
        recommendations.map((rec) => (
          <Card key={rec.recommendation_id} style={styles.card}>
            <Card.Title
              title={rec.type + " Recommendation"}
              subtitle={new Date(rec.created_at).toLocaleDateString()}
              left={(props) => (
                <Avatar.Icon 
                  {...props} 
                  icon={getIconForType(rec.type)} 
                  style={{ backgroundColor: getColorForType(rec.type) }} 
                />
              )}
            />
            <Card.Content>
              <Text style={styles.content}>{rec.content}</Text>
            </Card.Content>
          </Card>
        ))
      ) : (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No insights available. Tap "Generate New" to run the AI engine!</Text>
        </View>
      )}
      
      <View style={{height: 40}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 10, fontSize: 14, color: '#666' },
  errorCard: { marginHorizontal: 15, marginBottom: 10, backgroundColor: '#FFEBEE', borderRadius: 10 },
  errorContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorText: { flex: 1, color: '#B71C1C', fontSize: 13 },
  emptyText: { fontSize: 16, color: '#666', textAlign: 'center', marginVertical: 20 },
  headerContainer: { padding: 15, backgroundColor: '#FFF', marginBottom: 10, alignItems: 'center' },
  header: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  generateBtn: { borderRadius: 20, width: '80%' },
  card: { marginHorizontal: 15, marginVertical: 8, backgroundColor: '#FFF' },
  content: { fontSize: 16, color: '#444', lineHeight: 24, marginTop: 10 }
});
