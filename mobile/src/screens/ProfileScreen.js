import React, { useEffect, useState, useContext } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { Button, Card, Avatar, Chip, Divider } from 'react-native-paper';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { ChildContext } from '../context/ChildContext';
import apiClient, { formatApiError } from '../api/client';

export default function ProfileScreen({ navigation }) {
  const { logout } = useContext(AuthContext);
  const { childrenList, activeChild, selectChild, fetchChildren, isLoading: childLoading } = useContext(ChildContext);
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchChildren();
    });
    return unsubscribe;
  }, [navigation]);

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.get('/auth/profile');
      setProfile(response.data);
    } catch (e) {
      setError(formatApiError(e, 'Unable to load parent profile. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!activeChild) {
      Alert.alert('No Child Selected', 'Please select a child to download their report.');
      return;
    }
    setDownloading(true);
    try {
      const response = await apiClient.get(`/reports/${activeChild.child_id}/export`, {
        responseType: 'text'
      });
      
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `health_report_${activeChild.name.replace(/\s+/g, '_')}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
      Alert.alert('Report Ready', `Report for ${activeChild.name} downloaded successfully!`);
    } catch (e) {
      Alert.alert('Download Failed', formatApiError(e, 'Failed to download health report.'));
    } finally {
      setDownloading(false);
    }
  };

  const renderChildItem = ({ item }) => {
    const isActive = activeChild && activeChild.child_id === item.child_id;
    return (
      <TouchableOpacity onPress={() => selectChild(item)}>
        <Card style={[styles.childCard, isActive && styles.activeChildCard]}>
          <Card.Title
            title={item.name}
            subtitle={`${item.gender} • DOB: ${item.dob}`}
            left={(props) => (
              <Avatar.Icon 
                {...props} 
                icon="account" 
                style={{ backgroundColor: isActive ? '#2E7D32' : '#E0E0E0' }} 
                color={isActive ? '#FFF' : '#666'}
              />
            )}
            right={() => isActive ? <Chip style={styles.activeBadge} textStyle={styles.activeBadgeText}>Active</Chip> : null}
          />
        </Card>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {error ? (
        <Card style={styles.errorCard}>
          <Card.Content style={styles.errorContent}>
            <Icon name="alert-circle-outline" size={22} color="#D32F2F" />
            <Text style={styles.errorText}>{error}</Text>
            <Button compact mode="outlined" textColor="#D32F2F" onPress={fetchProfile}>
              Retry
            </Button>
          </Card.Content>
        </Card>
      ) : null}

      {/* Parent Card */}
      <Card style={styles.card}>
        <Card.Title
          title="Parent Account"
          subtitle={profile?.email || ''}
          left={(props) => <Avatar.Icon {...props} icon="account-circle" style={{ backgroundColor: '#E8F5E9' }} color="#2E7D32" />}
        />
        <Card.Content>
          <Text style={styles.parentName}>{profile?.name}</Text>
        </Card.Content>
      </Card>

      {/* Children Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>My Children</Text>
        <Button mode="contained-tonal" compact onPress={() => navigation.navigate('AddChild')} icon="plus">
          Add Child
        </Button>
      </View>

      {childLoading ? (
        <ActivityIndicator size="small" color="#2E7D32" style={{ marginVertical: 15 }} />
      ) : childrenList.length === 0 ? (
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.emptyText}>No children added yet. Tap "+ Add Child" above to create a profile.</Text>
          </Card.Content>
        </Card>
      ) : (
        <View>
          {childrenList.map((item) => (
            <React.Fragment key={item.child_id}>
              {renderChildItem({ item })}
            </React.Fragment>
          ))}
        </View>
      )}

      {/* Active Child Detailed Card */}
      {activeChild && (
        <Card style={[styles.card, styles.detailCard]}>
          <Card.Title 
            title={`${activeChild.name}'s Profile Details`}
            left={(props) => <Avatar.Icon {...props} icon="badge-account-horizontal" style={{ backgroundColor: '#E3F2FD' }} color="#1565C0" />}
          />
          <Card.Content>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Gender:</Text>
              <Text style={styles.detailValue}>{activeChild.gender}</Text>
            </View>
            <Divider style={styles.divider} />
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date of Birth:</Text>
              <Text style={styles.detailValue}>{activeChild.dob}</Text>
            </View>
            <Divider style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Blood Group:</Text>
              <Text style={styles.detailValue}>{activeChild.blood_group || 'Not specified'}</Text>
            </View>
            <Divider style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Food Preference:</Text>
              <Text style={styles.detailValue}>{activeChild.food_preferences || 'Not specified'}</Text>
            </View>
            <Divider style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Food Allergies:</Text>
              <Text style={styles.detailValue}>{activeChild.food_allergies || 'None reported'}</Text>
            </View>
            <Divider style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Activity Level:</Text>
              <Text style={styles.detailValue}>{activeChild.activity_level || 'Moderate'}</Text>
            </View>
          </Card.Content>
          <Card.Actions style={styles.cardActions}>
            <Button mode="outlined" onPress={() => navigation.navigate('Growth')} icon="chart-line">
              Track Height & Weight
            </Button>
          </Card.Actions>
        </Card>
      )}

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <Button mode="contained" onPress={handleDownloadReport} loading={downloading} disabled={downloading} style={styles.actionButton} icon="download" buttonColor="#2E7D32">
          Download PDF/CSV Health Report
        </Button>

        <Button mode="outlined" onPress={logout} style={styles.actionButton} textColor="#D32F2F">
          Logout Account
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#F5F5F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#F5F5F5' },
  loadingText: { marginTop: 10, fontSize: 14, color: '#666' },
  errorCard: { marginBottom: 15, backgroundColor: '#FFEBEE', borderRadius: 10 },
  errorContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorText: { flex: 1, color: '#B71C1C', fontSize: 13 },
  scrollContent: { paddingBottom: 40, width: '100%', maxWidth: 820, alignSelf: 'center' },
  card: { marginBottom: 15, backgroundColor: '#FFFFFF' },
  parentName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 5 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
  emptyText: { color: '#666', fontStyle: 'italic', textAlign: 'center', marginVertical: 10 },
  childCard: { marginBottom: 10, backgroundColor: '#FAFAFA' },
  activeChildCard: { borderColor: '#2E7D32', borderWidth: 2, backgroundColor: '#E8F5E9' },
  activeBadge: { backgroundColor: '#2E7D32', marginRight: 10 },
  activeBadgeText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  detailCard: { borderColor: '#BBDEFB', borderWidth: 1 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 8 },
  detailLabel: { fontSize: 14, color: '#666', fontWeight: '500' },
  detailValue: { fontSize: 14, color: '#111', fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  divider: { marginVertical: 2 },
  cardActions: { justifyContent: 'flex-end', paddingTop: 10 },
  actionsContainer: { marginTop: 10 },
  actionButton: { marginBottom: 15, paddingVertical: 4 }
});
