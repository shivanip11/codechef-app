import database from '@react-native-firebase/database';
import auth from '@react-native-firebase/auth';

export const createOrGetChat = async (otherUserId) => {
  const currentUserId = auth().currentUser.uid;
  const participants = [currentUserId, otherUserId].sort();
  const chatId = participants.join('_');
  
  const chatRef = database().ref(`chats/${chatId}`);
  const snapshot = await chatRef.once('value');
  
  if (!snapshot.exists()) {
    // Store participants as object instead of array
    const participantsObj = {};
    participantsObj[participants[0]] = true;
    participantsObj[participants[1]] = true;
    
    await chatRef.set({
      participants: participantsObj,
      participantsList: participants, // Keep array for easy access
      createdAt: database.ServerValue.TIMESTAMP,
      lastMessage: '',
      lastMessageTime: database.ServerValue.TIMESTAMP
    });
  }
  
  return chatId;
};

export const getChatsListener = (callback) => {
  const currentUserId = auth().currentUser.uid;
  
  const chatsRef = database().ref('chats');
  
  const listener = chatsRef.on('value', async (snapshot) => {
    const chatsData = snapshot.val();
    
    if (!chatsData) {
      callback([]);
      return;
    }
    
    const chats = [];
    
    for (const [chatId, chatData] of Object.entries(chatsData)) {
      // Check if current user is a participant
      if (chatData.participants && chatData.participants[currentUserId]) {
        // Find other user ID
        const participantIds = Object.keys(chatData.participants);
        const otherUserId = participantIds.find(id => id !== currentUserId);
        
        if (otherUserId) {
          // Get other user's info
          const userSnapshot = await database().ref(`users/${otherUserId}`).once('value');
          const userData = userSnapshot.val();
          
          chats.push({
            id: chatId,
            ...chatData,
            otherUser: {
              id: otherUserId,
              displayName: userData?.displayName || 'Unknown User',
              email: userData?.email || '',
              lastSeen: userData?.lastSeen || 0
            }
          });
        }
      }
    }
    
    // Sort by last message time
    chats.sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
    
    callback(chats);
  });
  
  // Return unsubscribe function
  return () => chatsRef.off('value', listener);
};

export const updateLastMessage = async (chatId, messageText) => {
  await database().ref(`chats/${chatId}`).update({
    lastMessage: messageText,
    lastMessageTime: database.ServerValue.TIMESTAMP
  });
};