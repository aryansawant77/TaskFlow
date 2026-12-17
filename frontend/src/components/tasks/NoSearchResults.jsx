import { SearchX } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState.jsx';
import { Button } from '../ui/Button.jsx';

/**
 * Empty state shown specifically when active search or filters match zero tasks,
 * keeping existing account tasks distinct from an empty task list.
 */
export const NoSearchResults = ({ onClearFilters }) => {
  return (
    <EmptyState
      icon={SearchX}
      title="No matching tasks found"
      description="Try a different search or adjust your filters."
      action={
        <Button variant="outline" onClick={onClearFilters}>
          Clear Filters
        </Button>
      }
    />
  );
};
