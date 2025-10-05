import { useContext } from 'react';
import { RecordingsContext } from '../contexts/RecordingsContext';

export function useRecordings() {
  const context = useContext(RecordingsContext);
  if (!context) {
    throw new Error('useRecordings must be used within a RecordingsProvider');
  }
  return context;
}