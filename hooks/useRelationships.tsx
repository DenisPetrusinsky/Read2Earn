import { useContext } from 'react';
import { RelationshipsContext } from '../contexts/RelationshipsContext';

export function useRelationships() {
  const context = useContext(RelationshipsContext);
  if (!context) {
    throw new Error('useRelationships must be used within a RelationshipsProvider');
  }
  return context;
}