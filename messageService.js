import database from '@react-native-firebase/database';
import auth from '@react-native-firebase/auth';

export const sendMessage = async (chatId, text) => {
  const currentUserId = auth().currentUser.uid;
  
  const messageRef = database().ref(`chats/${chatId}/messages`).push();
  
  await messageRef.set({
    text,
    senderId: currentUserId,
    timestamp: database.ServerValue.TIMESTAMP,
    read: false
  });
  
  return messageRef.key;
};

export const getMessagesListener = (chatId, callback) => {
  const messagesRef = database()
    .ref(`chats/${chatId}/messages`)
    .orderByChild('timestamp');
  
  const listener = messagesRef.on('value', (snapshot) => {
    const messagesData = snapshot.val();
    
    if (!messagesData) {
      callback([]);
      return;
    }
    
    const messages = Object.entries(messagesData).map(([id, data]) => ({
      id,
      ...data
    }));
    
    // Sort by timestamp
    messages.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    
    callback(messages);
  });
  
  // Return unsubscribe function
  return () => messagesRef.off('value', listener);
};

export const markAsRead = async (chatId, messageId) => {
  await database().ref(`chats/${chatId}/messages/${messageId}`).update({
    read: true
  });
};