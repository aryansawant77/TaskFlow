import { TaskPageView } from '../components/tasks/TaskPageView.jsx';

export const Completed = () => (
  <TaskPageView
    category="completed"
    title="Completed"
    subtitle="Review completed tasks with timestamps or reopen them anytime."
    showCompletedTimestamp
  />
);
