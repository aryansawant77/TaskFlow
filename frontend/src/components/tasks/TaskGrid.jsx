import { TaskCard } from './TaskCard.jsx';

/**
 * Responsive grid container rendering 1 column on mobile, 2 on tablet,
 * and 3-4 on desktop.
 */
export const TaskGrid = ({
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5">
      {tasks.map((task) => (
        <TaskCard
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
    </div>
  );
};
