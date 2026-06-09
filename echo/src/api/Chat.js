import { Platform } from 'react-native';
// import { PostToLambda, GetFromLambda } from './base';
// import { manipulate, SaveFormat, manipulateAsync } from 'expo-image-manipulator';

const formatToLocalTime = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(Number(timestamp));
  
  return date.toLocaleString();
};

export const ChatAPI = {
    
};