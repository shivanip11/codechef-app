import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const signUp = async (email, password, displayName) => {
  try {
    const userCredential = await auth().createUserWithEmailAndPassword(email, password);
    const userId = userCredential.user.uid;
    
    await userCredential.user.updateProfile({ displayName });
    
    // Create user in Realtime Database
    await database().ref(`users/${userId}`).set({
      email,
      displayName,
      createdAt: database.ServerValue.TIMESTAMP,
      lastSeen: database.ServerValue.TIMESTAMP
    });
    
    await AsyncStorage.setItem('isLoggedIn', 'true');
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const signIn = async (email, password) => {
  try {
    const userCredential = await auth().signInWithEmailAndPassword(email, password);
    await AsyncStorage.setItem('isLoggedIn', 'true');
    
    // Update last seen
    const userId = userCredential.user.uid;
    await database().ref(`users/${userId}/lastSeen`).set(database.ServerValue.TIMESTAMP);
    
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const signOut = async () => {
  try {
    const userId = auth().currentUser?.uid;
    if (userId) {
      await database().ref(`users/${userId}/lastSeen`).set(database.ServerValue.TIMESTAMP);
    }
    await auth().signOut();
    await AsyncStorage.removeItem('isLoggedIn');
  } catch (error) {
    throw error;
  }
};

export const checkAuthState = async () => {
  const isLoggedIn = await AsyncStorage.getItem('isLoggedIn');
  return isLoggedIn === 'true' && auth().currentUser !== null;
};