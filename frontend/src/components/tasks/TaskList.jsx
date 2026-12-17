import { Card } from '../ui/Card.jsx';
import { TaskRow } from './TaskRow.jsx';

/**
 * List view container displaying desktop column headers and compact TaskRow items.
 */
export const TaskList = ({
  tasks = [],
  now = new Date(),
  showCompletedTimestamp = false,
  pendingTaskIds = [],
  onToggleComplete,
  onViewDetails,
  onEditTask,
  onDeleteTask,
}) => {
  return (
    <Card className="divide-y divide-border">
      {/* Desktop Column Header */}
      <div
        aria-hidden="true"
        className="hidden lg:grid lg:grid-cols-[28px_minmax(0,1fr)_100px_190px_115px_40px] lg:items-center lg:gap-4 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-text"
      >
        <span />
        <span>Task</span>
        <span>Priority</span>
        <span>Due Date</span>
        <span>Status</span>
        <span className="text-right">Actions</span>
      </div>

      {tasks.map((task) => (
        <TaskRow
          key={task._id}
          task={task}
          now={now}
          showCompletedTimestamp={showCompletedTimestamp}
          isPending={pendingTaskIds.includes(task._id)}
          onToggleComplete={onToggleComplete}
          onViewDetails={onViewDetails}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
        />
      ))}
    </Card>
  );
};
